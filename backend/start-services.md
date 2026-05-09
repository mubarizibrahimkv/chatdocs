# How to Start ChatDocs Services

## Required Services

1. **Redis** (for queue management)
2. **Qdrant** (for vector storage)
3. **Backend Server** (Express API)
4. **Worker Process** (PDF processing)

## Start Commands

### 1. Start Redis
```bash
redis-server
```

### 2. Start Qdrant
```bash
docker run -p 6333:6333 qdrant/qdrant
```

### 3. Start Backend Server
```bash
cd backend
npm run dev
```

### 4. Start Worker Process (in separate terminal)
```bash
cd backend
npx ts-node src/worker.ts
```

### 5. Start Frontend
```bash
cd frontent
npm run dev
```

## Important Notes

- The worker process MUST be running for PDF processing to work
- Redis and Qdrant must be running before starting the backend
- Frontend connects to backend on port 3000

## Troubleshooting

- If chat gives generic responses, the worker is not processing PDFs
- If upload fails, check Redis connection
- If chat fails, check Qdrant connection and Google API key
