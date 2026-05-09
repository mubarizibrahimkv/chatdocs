# ChatDocs Backend

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- Redis server running on localhost:6379
- Qdrant vector database running on localhost:6333
- Google Gemini API key

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create environment file:
```bash
cp .env.example .env
```

3. Update `.env` with your actual values:
```
GOOGLE_API_KEY=your_google_gemini_api_key_here
QDRANT_URL=http://localhost:6333
QDRANT_COLLECTION_NAME=chatdocs
PORT=8080
REDIS_HOST=localhost
REDIS_PORT=6379
```

### Running the Application

1. Start the backend server:
```bash
npm run dev
```

2. In a separate terminal, start the PDF processing worker:
```bash
npx ts-node src/worker.ts
```

### Services Required

Make sure these services are running:
- **Redis**: `redis-server`
- **Qdrant**: `docker run -p 6333:6333 qdrant/qdrant`

### API Endpoints

- `POST /upload/pdf` - Upload PDF files
- `GET /chat?query=<question>` - Chat with uploaded documents
