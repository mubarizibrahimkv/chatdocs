import { GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { QdrantVectorStore } from "@langchain/qdrant";
import { QdrantClient } from "@qdrant/js-client-rest";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

export interface DocumentInfo {
  fileName: string;
  originalName?: string | undefined;
  totalPages: number;
  totalChunks: number;
  uploadedAt: string;
  vectorStoreMode: "qdrant" | "memory";
}

let memoryVectorStore: MemoryVectorStore | null = null;
let currentDocumentInfo: DocumentInfo | null = null;
let activeVectorMode: "qdrant" | "memory" = "memory";

// In-memory response cache for instant repeated query answers
const queryCache = new Map<string, { answer: string; sources: string[] }>();

function getEmbeddings() {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_API_KEY is not configured in backend/.env file.");
  }
  return new GoogleGenerativeAIEmbeddings({
    apiKey: apiKey,
    model: "gemini-embedding-001",
    maxConcurrency: 5, // Concurrent parallel embeddings for 3-5x faster indexing
  });
}

function getLLM() {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_API_KEY is not configured in backend/.env file.");
  }
  return new ChatGoogleGenerativeAI({
    apiKey: apiKey,
    model: "gemini-3.5-flash-lite",
    temperature: 0.1,
    maxOutputTokens: 600,
  });
}

export async function isQdrantAvailable(): Promise<boolean> {
  const qdrantUrl = process.env.QDRANT_URL || "http://localhost:6333";
  try {
    const res = await fetch(`${qdrantUrl}/healthz`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function processPDFDocument(filePath: string, originalFileName?: string): Promise<DocumentInfo> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found at path: ${filePath}`);
  }

  console.log(`[RAG] Fast loading PDF: ${filePath}`);
  const loader = new PDFLoader(filePath);
  const docs = await loader.load();

  if (!docs || docs.length === 0) {
    throw new Error("PDF contains no readable text pages.");
  }

  // Optimized chunking: 1500 chars chunk size reduces total API calls by ~50%
  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1500,
    chunkOverlap: 100,
  });

  const chunks = await textSplitter.splitDocuments(docs);
  console.log(`[RAG] Split ${docs.length} pages into ${chunks.length} optimized chunks.`);

  // Clear query cache on new document upload
  queryCache.clear();

  const embeddings = getEmbeddings();
  const collectionName = process.env.QDRANT_COLLECTION_NAME || "chatdocs";
  const qdrantUrl = process.env.QDRANT_URL || "http://localhost:6333";

  const qdrantHealthy = await isQdrantAvailable();

  if (qdrantHealthy) {
    console.log(`[RAG] Indexing in Qdrant database at ${qdrantUrl}...`);
    try {
      const qdrantClient = new QdrantClient({ url: qdrantUrl });
      const collections = await qdrantClient.getCollections();
      const exists = collections.collections.some((c) => c.name === collectionName);
      if (exists) {
        await qdrantClient.deleteCollection(collectionName);
      }
    } catch (err) {
      console.warn("[RAG] Qdrant collection cleanup warning:", err);
    }

    await QdrantVectorStore.fromDocuments(chunks, embeddings, {
      url: qdrantUrl,
      collectionName: collectionName,
    });
    activeVectorMode = "qdrant";
  } else {
    console.log("[RAG] Storing chunks in high-speed in-memory vector store...");
    memoryVectorStore = await MemoryVectorStore.fromDocuments(chunks, embeddings);
    activeVectorMode = "memory";
  }

  const fileName = originalFileName || filePath.split(/[\/\\]/).pop() || "uploaded.pdf";

  currentDocumentInfo = {
    fileName,
    originalName: originalFileName,
    totalPages: docs.length,
    totalChunks: chunks.length,
    uploadedAt: new Date().toISOString(),
    vectorStoreMode: activeVectorMode,
  };

  // Clean up disk upload file
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.warn("[RAG] Disk cleanup failed:", err);
  }

  return currentDocumentInfo;
}

export async function queryDocument(userQuery: string): Promise<{ answer: string; sources: string[]; documentInfo: DocumentInfo | null }> {
  if (!currentDocumentInfo && !memoryVectorStore) {
    return {
      answer: "No document is currently uploaded. Please upload a PDF document first.",
      sources: [],
      documentInfo: null,
    };
  }

  const normalizedQuery = userQuery.trim().toLowerCase();

  // Check cache for instant response
  if (queryCache.has(normalizedQuery)) {
    console.log(`[RAG] Cache hit for query: "${userQuery}"`);
    const cached = queryCache.get(normalizedQuery)!;
    return {
      answer: cached.answer,
      sources: cached.sources,
      documentInfo: currentDocumentInfo,
    };
  }

  const embeddings = getEmbeddings();
  let relevantDocs: Document[] = [];

  const collectionName = process.env.QDRANT_COLLECTION_NAME || "chatdocs";
  const qdrantUrl = process.env.QDRANT_URL || "http://localhost:6333";

  // Fast retrieval with k=3 top chunks
  if (activeVectorMode === "qdrant" && (await isQdrantAvailable())) {
    try {
      const qdrantStore = new QdrantVectorStore(embeddings, {
        url: qdrantUrl,
        collectionName,
      });
      relevantDocs = await qdrantStore.similaritySearch(userQuery, 3);
    } catch (err) {
      console.error("[RAG] Qdrant search failed, falling back to memory store:", err);
      if (memoryVectorStore) {
        relevantDocs = await memoryVectorStore.similaritySearch(userQuery, 3);
      }
    }
  } else if (memoryVectorStore) {
    relevantDocs = await memoryVectorStore.similaritySearch(userQuery, 3);
  }

  if (!relevantDocs || relevantDocs.length === 0) {
    return {
      answer: "I couldn't find any relevant content matching your question in the uploaded document.",
      sources: [],
      documentInfo: currentDocumentInfo,
    };
  }

  const contextText = relevantDocs.map((doc, idx) => `[Snippet ${idx + 1}]:\n${doc.pageContent}`).join("\n\n");

  const prompt = `Based ONLY on the document context below, answer the user question concisely. If not in context, state it is not in the document.

Context:
${contextText}

Question: ${userQuery}

Answer:`;

  console.log(`[RAG] Generating fast response with Gemini LLM...`);
  const llm = getLLM();
  const response = await llm.invoke(prompt);

  const answer = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
  const sources = relevantDocs.map((doc) => doc.pageContent.slice(0, 120) + "...");

  // Cache response for future instant retrieval
  queryCache.set(normalizedQuery, { answer, sources });

  return {
    answer,
    sources,
    documentInfo: currentDocumentInfo,
  };
}

export function getCurrentDocumentStatus(): DocumentInfo | null {
  return currentDocumentInfo;
}

export function clearCurrentDocument() {
  memoryVectorStore = null;
  currentDocumentInfo = null;
  queryCache.clear();
}
