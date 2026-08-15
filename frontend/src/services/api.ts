const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export interface DocumentStatus {
  fileName: string;
  originalName?: string;
  totalPages: number;
  totalChunks: number;
  uploadedAt: string;
  vectorStoreMode: 'qdrant' | 'memory';
}

export interface ChatResponse {
  answer: string;
  sources?: string[];
  documentInfo?: DocumentStatus | null;
}

export interface UploadResponse {
  message: string;
  fileName: string;
  status?: DocumentStatus;
}

export const chatApi = {
  sendMessage: async (query: string): Promise<ChatResponse> => {
    const response = await fetch(`${API_BASE_URL}/chat?query=${encodeURIComponent(query)}`);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  },

  getDocumentStatus: async (): Promise<{ document: DocumentStatus | null }> => {
    const response = await fetch(`${API_BASE_URL}/document/status`);
    if (!response.ok) return { document: null };
    return response.json();
  },

  clearDocument: async (): Promise<{ message: string }> => {
    const response = await fetch(`${API_BASE_URL}/document/clear`, { method: 'POST' });
    return response.json();
  },

  getHealth: async (): Promise<{ status: string; geminiConfigured: boolean; redisActive: boolean; qdrantActive: boolean }> => {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) throw new Error("Backend server unreachable");
    return response.json();
  }
};

export const uploadApi = {
  uploadFile: async (file: File): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('pdf', file);
    
    const response = await fetch(`${API_BASE_URL}/upload/pdf`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }
};
