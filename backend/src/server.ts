import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
import { Queue } from "bullmq";
import { ensureDirectoriesExist } from "./utils/setupDirectories";
import { isPortOpen } from "./utils/checkRedis";
import {
  processPDFDocument,
  queryDocument,
  getCurrentDocumentStatus,
  clearCurrentDocument,
  isQdrantAvailable,
} from "./ragEngine";

dotenv.config();
ensureDirectoriesExist();

const app = express();
app.use(cors());
app.use(express.json());

const redisHost = process.env.REDIS_HOST || "127.0.0.1";
const redisPort = parseInt(process.env.REDIS_PORT || "6379");

let pdfQueue: Queue | null = null;
let isRedisAvailable = false;

// Safely initialize Redis queue only if port is open
async function initializeRedisQueue() {
  const open = await isPortOpen(redisPort, redisHost, 800);
  if (open) {
    try {
      pdfQueue = new Queue("pdf-uploaded", {
        connection: {
          host: redisHost,
          port: redisPort,
          maxRetriesPerRequest: null,
          enableOfflineQueue: false,
        },
      });

      pdfQueue.on("error", () => {
        isRedisAvailable = false;
      });

      isRedisAvailable = true;
      console.log(`[Server] Redis queue active on ${redisHost}:${redisPort}`);
    } catch (err) {
      isRedisAvailable = false;
      pdfQueue = null;
      console.log(`[Server] Redis connection failed. Operating in standalone in-process mode.`);
    }
  } else {
    isRedisAvailable = false;
    pdfQueue = null;
    console.log(`[Server] Redis port ${redisPort} closed. Operating in standalone in-process mode.`);
  }
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || ".pdf";
    cb(null, `pdf-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  fileFilter: function (req, file, cb) {
    if (file.mimetype === "application/pdf" || file.originalname.endsWith(".pdf")) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed!"));
    }
  },
});

// Upload endpoint
app.post("/upload/pdf", upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No PDF file uploaded." });
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;

    console.log(`[Server] Received file upload: ${originalName} (${req.file.size} bytes)`);

    if (isRedisAvailable && pdfQueue) {
      try {
        await pdfQueue.add("pdf-uploaded", {
          fileName: req.file.filename,
          path: filePath,
          originalName,
        });
      } catch (err) {
        console.warn("[Server] Queue dispatch failed, falling back to in-process PDF indexing:", err);
        await processPDFDocument(filePath, originalName);
      }
    } else {
      console.log("[Server] Processing PDF in-process...");
      await processPDFDocument(filePath, originalName);
    }

    const status = getCurrentDocumentStatus();

    res.json({
      message: "PDF uploaded and processed successfully",
      fileName: originalName,
      status: status || {
        fileName: originalName,
        totalPages: 1,
        totalChunks: 1,
        vectorStoreMode: "memory",
      },
    });
  } catch (error) {
    console.error("[Server] Upload error:", error);
    res.status(500).json({
      error: "File upload failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Chat query endpoint
app.get("/chat", async (req, res) => {
  try {
    const userQuery = String(req.query.query || "").trim();
    if (!userQuery) {
      return res.status(400).json({ error: "Query parameter 'query' is required." });
    }

    const result = await queryDocument(userQuery);
    res.json({
      answer: result.answer,
      sources: result.sources,
      documentInfo: result.documentInfo,
    });
  } catch (error) {
    console.error("[Server] Chat error:", error);
    res.status(500).json({
      error: "Chat request failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get current document status
app.get("/document/status", (req, res) => {
  const info = getCurrentDocumentStatus();
  res.json({ document: info });
});

// Clear document
app.post("/document/clear", (req, res) => {
  clearCurrentDocument();
  res.json({ message: "Document cleared successfully." });
});

// Health check endpoint
app.get("/health", async (req, res) => {
  const qdrantActive = await isQdrantAvailable();
  res.json({
    status: "ok",
    geminiConfigured: !!process.env.GOOGLE_API_KEY,
    redisActive: isRedisAvailable,
    qdrantActive: qdrantActive,
    currentDocument: getCurrentDocumentStatus(),
  });
});

// Multer error handler middleware
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ error: `File upload error: ${error.message}` });
  }
  if (error && error.message) {
    return res.status(400).json({ error: error.message });
  }
  next(error);
});

const PORT = parseInt(process.env.PORT || "3000");

async function main() {
  await initializeRedisQueue();
  const server = app.listen(PORT, () => {
    console.log(`===========================================`);
    console.log(`🚀 ChatDocs Backend Server running on port ${PORT}`);
    console.log(`🔑 Gemini API Key configured: ${!!process.env.GOOGLE_API_KEY}`);
    console.log(`⚡ Optimized with Gemini 2.5 Flash Lite & Parallel Embeddings`);
    console.log(`===========================================`);
  });

  // Keep event loop active
  server.keepAliveTimeout = 65000;
}

main().catch((err) => {
  console.error("Server startup error:", err);
});
