# ChatDocs Frontend

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- Backend server running on port 8080

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

### Environment Variables

Create a `.env` file in the root directory (optional):

```
VITE_API_URL=http://localhost:8080
```

### Features

- Upload PDF documents
- Chat with AI about document content
- Real-time responses with loading states
- Modern UI with Tailwind CSS

### Usage

1. Make sure the backend server is running
2. Upload a PDF document using the uploader on the left
3. Wait for processing to complete
4. Start asking questions about the document content
