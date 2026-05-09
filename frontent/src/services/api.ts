const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const chatApi = {
  sendMessage: async (query: string): Promise<{ answer: string; context?: string }> => {
    const response = await fetch(`${API_BASE_URL}/chat?query=${encodeURIComponent(query)}`);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }
};

export const uploadApi = {
  uploadFile: async (file: File): Promise<{ message: string; fileName: string; path: string }> => {
    const formData = new FormData();
    formData.append('pdf', file);
    
    const response = await fetch(`${API_BASE_URL}/upload/pdf`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }
};
