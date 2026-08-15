import { Worker } from "bullmq";
import dotenv from "dotenv";
import { processPDFDocument } from "./ragEngine";
import { isPortOpen } from "./utils/checkRedis";

dotenv.config();

interface PDFJobData {
  fileName: string;
  path: string;
  originalName?: string;
}

const redisHost = process.env.REDIS_HOST || "127.0.0.1";
const redisPort = parseInt(process.env.REDIS_PORT || "6379");

let worker: Worker | null = null;

async function startWorker() {
  const open = await isPortOpen(redisPort, redisHost, 800);
  if (!open) {
    console.log(`[Worker] Redis port ${redisPort} closed. Worker process will not start (in-process backend processing active).`);
    return;
  }

  try {
    worker = new Worker<PDFJobData>(
      "pdf-uploaded",
      async (job) => {
        const { fileName, path: filePath, originalName } = job.data;
        console.log(`[Worker] Starting PDF job ${job.id} for: ${originalName || fileName}`);
        const info = await processPDFDocument(filePath, originalName || fileName);
        console.log(`[Worker] Job ${job.id} completed. Processed ${info.totalPages} pages, ${info.totalChunks} chunks.`);
        return info;
      },
      {
        connection: {
          host: redisHost,
          port: redisPort,
          maxRetriesPerRequest: null,
          enableOfflineQueue: false,
        },
      }
    );

    worker.on("completed", (job) => {
      console.log(`[Worker] Job ${job?.id} finished successfully!`);
    });

    worker.on("failed", (job, err) => {
      console.error(`[Worker] Job ${job?.id} failed with error:`, err);
    });

    console.log(`[Worker] PDF processing worker listening on Redis ${redisHost}:${redisPort}`);
  } catch (err) {
    console.warn(`[Worker] Unable to connect BullMQ worker to Redis:`, err);
  }
}

startWorker();

export default worker;
