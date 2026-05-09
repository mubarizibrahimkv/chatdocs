# ChatDocs

A full-stack application that allows you to upload PDF documents and chat with an AI about their content using RAG (Retrieval-Augmented Generation).

## Architecture

- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Vector Database**: Qdrant
- **AI**: Google Gemini
- **Queue**: BullMQ with Redis
- **File Processing**: PDF parsing and chunking

## Setup Instructions

### Prerequisites

1. **Node.js** (v18 or higher)
2. **Redis** server running on localhost:6379
3. **Qdrant** vector database running on localhost:6333
4. **Google Gemini API key**

### Quick Start

1. **Install Redis**:
   ```bash
   # On Windows (using WSL or Windows Subsystem for Linux)
   sudo apt-get install redis-server
   redis-server
   
   # On macOS
   brew install redis
   brew services start redis
   
   # On Linux
   sudo apt-get install redis-server
   redis-server
   ```

2. **Install Qdrant**:
   ```bash
   docker run -p 6333:6333 qdrant/qdrant
   ```

3. **Setup Backend**:
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your Google API key
   npm run dev
   ```

4. **Setup Worker** (in separate terminal):
   ```bash
   cd backend
   npx ts-node src/worker.ts
   ```

5. **Setup Frontend**:
   ```bash
   cd frontent
   npm install
   npm run dev
   ```

### Environment Configuration

Create `.env` file in `backend/` directory:

```env
GOOGLE_API_KEY=your_google_gemini_api_key_here
QDRANT_URL=http://localhost:6333
QDRANT_COLLECTION_NAME=chatdocs
PORT=8080
REDIS_HOST=localhost
REDIS_PORT=6379
```

## Usage

1. Start all services (Redis, Qdrant, Backend, Worker, Frontend)
2. Open http://localhost:5173 in your browser
3. Upload a PDF document using the uploader on the left side
4. Wait for the document to be processed (check console logs)
5. Start asking questions about the document content

## Features

- ✅ PDF document upload and processing
- ✅ Real-time chat with AI about document content
- ✅ Vector-based document retrieval
- ✅ Modern responsive UI
- ✅ Error handling and loading states
- ✅ File size validation (10MB limit)

## API Endpoints

- `POST /upload/pdf` - Upload PDF files
- `GET /chat?query=<question>` - Chat with uploaded documents

## Project Structure

```
chatdocs/
├── backend/
│   ├── src/
│   │   ├── server.ts          # Main Express server
│   │   ├── worker.ts          # PDF processing worker
│   │   └── utils/
│   │       └── setupDirectories.ts
│   ├── uploads/               # Temporary file storage
│   └── package.json
├── frontent/
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── pages/            # Page components
│   │   ├── services/         # API services
│   │   └── routes/           # React Router
│   └── package.json
└── README.md
```

## Troubleshooting

### Common Issues

1. **"Cannot connect to Redis"**: Make sure Redis is running on localhost:6379
2. **"Cannot connect to Qdrant"**: Make sure Qdrant is running on localhost:6333
3. **"Google API key not configured"**: Add your API key to the .env file
4. **PDF processing fails**: Check worker console logs for errors

### Getting Help

- Check browser console for frontend errors
- Check backend terminal for API errors
- Check worker terminal for processing errors
- Ensure all required services are running
