import express from 'express';
import cors from "cors";
import dotenv from "dotenv";
import { Queue } from "bullmq";
import multer from "multer";
import { FakeEmbeddings } from "@langchain/core/utils/testing";
import { QdrantVectorStore } from "@langchain/qdrant";
import { ensureDirectoriesExist } from "./utils/setupDirectories";



dotenv.config();

ensureDirectoriesExist();

interface PDF {
    fileName: string;
    path: string;
}


const queue = new Queue("pdf-uploaded", {
    connection: {
        host: "localhost",
        port: 6379
    }
});


const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "./uploads/");
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, file.fieldname + "-" + uniqueSuffix + ".pdf");
    },
});

const upload = multer({ 
    storage: storage,
    fileFilter: function (req, file, cb) {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed!'));
        }
    }
});

const app = express();
app.use(cors());
app.use(express.json());






app.post("/upload/pdf", upload.single("pdf"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).send("No file uploaded.");
        }

        console.log(req.file,"file ")
        
        await queue.add("pdf-uploaded", {
            fileName: req.file.filename || "unknown",
            path: req.file.path,
        } as PDF);
        
        res.json({ 
            message: "File uploaded successfully", 
            fileName: req.file.filename,
            path: req.file.path 
        });
    } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ 
            error: "File upload failed", 
            message: error instanceof Error ? error.message : "Unknown error"
        });
    }
});

// Global error handler for multer
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File size too large' });
        }
        if (error.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ error: 'Too many files' });
        }
        return res.status(400).json({ error: 'File upload error: ' + error.message });
    }
    
    if (error.message === 'Only PDF files are allowed!') {
        return res.status(400).json({ error: error.message });
    }
    
    next(error);
});

app.get("/chat", async (req, res) => {
    try {
        const userQry = String(req.query.query) || "";
        if (!userQry) {
            return res.status(400).json({ error: "Query parameter 'query' is required." });
        }
        console.log(userQry, "user query");

        // Check environment variables
        if (!process.env.QDRANT_URL) {
            throw new Error("Qdrant URL not configured");
        }
        if (!process.env.QDRANT_COLLECTION_NAME) {
            throw new Error("Qdrant collection name not configured");
        }

        let relevantDocs = []; 
        
        try {
            const embeddings = new FakeEmbeddings();

            const vectorStore = new QdrantVectorStore(embeddings, {
                url: process.env.QDRANT_URL,
                collectionName: process.env.QDRANT_COLLECTION_NAME,
            });

            // Search for relevant documents
            relevantDocs = await vectorStore.similaritySearch(userQry, 3);
        } catch (embeddingError) {
            console.error("Embedding/Vector search failed:", embeddingError);
            return res.status(500).json({ 
                error: "Vector search failed", 
                message: "Unable to search documents. Please check Qdrant configuration."
            });
        }
        
        if (relevantDocs.length === 0) {
            return res.json({ 
                answer: "I don't have any documents to search through. Please upload a PDF file first." 
            });
        }

        // Create context from relevant documents
        const context = relevantDocs.map(doc => doc.pageContent).join("\n\n");

        // Generate answer using simple text matching (due to network restrictions)
        let answer = "";
        
        // Simple keyword-based answer generation
        const lowerQuery = userQry.toLowerCase();
        const lowerContext = context.toLowerCase();
        
        if (lowerContext.includes(lowerQuery) || lowerQuery.split(' ').some(word => lowerContext.includes(word))) {
            // Find relevant sentences
            const sentences = context.split(/[.!?]+/).filter(s => s.trim().length > 0);
            const relevantSentences = sentences.filter(sentence => 
                sentence.toLowerCase().includes(lowerQuery) || 
                lowerQuery.split(' ').some(word => sentence.toLowerCase().includes(word))
            );
            
            if (relevantSentences.length > 0) {
                answer = "Based on the document: " + relevantSentences.slice(0, 3).join(". ") + ".";
            } else {
                answer = "I found relevant information in the document, but couldn't extract a specific answer. The document contains information related to your query.";
            }
        } else {
            answer = "I couldn't find specific information matching your question in the uploaded document. The document may not contain this information, or you might want to try different keywords.";
        }

        res.json({ answer });

    } catch (error) {
        console.error("Chat error:", error);
        res.status(500).json({ 
            error: "Chat failed", 
            message: error instanceof Error ? error.message : "Unknown error"
        });
    }
});



const PORT = process.env.PORT || 8080

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});


