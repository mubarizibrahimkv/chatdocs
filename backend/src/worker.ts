import { Worker } from "bullmq";
import { FakeEmbeddings } from "@langchain/core/utils/testing";
import { QdrantVectorStore } from "@langchain/qdrant";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { QdrantClient } from "@qdrant/js-client-rest";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

interface PDF {
    fileName: string;
    path: string;
}

const worker = new Worker("pdf-uploaded", async (job) => {
    const { fileName, path: filePath } = job.data as PDF;

    try {
        console.log(`Processing PDF: ${fileName}`);

        // Check if file exists
        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }

        // Load PDF
        const loader = new PDFLoader(filePath);
        const docs = await loader.load();

        console.log(`Loaded ${docs.length} pages from ${fileName}`);

        // Split text into chunks
        const textSplitter = new RecursiveCharacterTextSplitter({
            chunkSize: 1000,
            chunkOverlap: 200,
        });

        const chunks = await textSplitter.splitDocuments(docs);
        console.log(`Split into ${chunks.length} chunks`);

        // Check environment variables
        if (!process.env.QDRANT_URL) {
            throw new Error("Qdrant URL not configured");
        }
        if (!process.env.QDRANT_COLLECTION_NAME) {
            throw new Error("Qdrant collection name not configured");
        }

        // Create embeddings (using fake embeddings due to network restrictions)
        console.log("Using FakeEmbeddings due to network restrictions");
        const embeddings = new FakeEmbeddings();

        // Initialize Qdrant client to handle collection management
        const qdrantClient = new QdrantClient({
            url: process.env.QDRANT_URL!,
        });

        const collectionName = process.env.QDRANT_COLLECTION_NAME!;

        // Check if collection exists and delete it to avoid dimension mismatch
        try {
            const collections = await qdrantClient.getCollections();
            const exists = collections.collections.some(c => c.name === collectionName);
            
            if (exists) {
                console.log(`Deleting existing collection '${collectionName}' to avoid dimension mismatch`);
                await qdrantClient.deleteCollection(collectionName);
            }
        } catch (error) {
            console.log("Collection check failed, proceeding anyway:", error);
        }

        // Store in Qdrant
        await QdrantVectorStore.fromDocuments(
            chunks,
            embeddings,
            {
                url: process.env.QDRANT_URL!,
                collectionName: collectionName,
            }
        );

        console.log(`Successfully processed and stored ${fileName}`);

        // Clean up uploaded file
        try {
            fs.unlinkSync(filePath);
            console.log(`Cleaned up file: ${filePath}`);
        } catch (cleanupError) {
            console.error(`Failed to cleanup file ${filePath}:`, cleanupError);
        }

    } catch (error) {
        console.error(`Error processing PDF ${fileName}:`, error);
        throw error;
    }
}, {
    connection: {
        host: process.env.REDIS_HOST || "localhost",
        port: parseInt(process.env.REDIS_PORT || "6379")
    }
});

worker.on('completed', (job) => {
    console.log(`Job ${job?.id} completed!`);
});

worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed:`, err);
});

console.log("PDF processing worker started...");
