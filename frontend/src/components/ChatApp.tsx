"use client";

import { useState, useEffect } from "react";
import { ChatBox } from "@/components/ChatBox";
import type { Message } from "@/components/ChatBox";
import { ChatInput } from "@/components/ChatInput";
import { FileUploader } from "@/components/FileUploader";
import { chatApi } from "@/services/api";
import type { DocumentStatus } from "@/services/api";

const Sender = {
  AI: "ai",
  USER: "user",
} as const;

export const ChatApp = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome-1",
      sender: Sender.AI,
      message: "👋 Welcome to **ChatDocs AI**!\n\nUpload any PDF document on the left sidebar to analyze its content and start asking questions instantly using Google Gemini RAG.",
      timestamp: "System",
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentDocument, setCurrentDocument] = useState<DocumentStatus | null>(null);
  const [backendStatus, setBackendStatus] = useState<{
    connected: boolean;
    geminiConfigured: boolean;
    qdrantActive: boolean;
  }>({
    connected: false,
    geminiConfigured: false,
    qdrantActive: false,
  });

  useEffect(() => {
    checkHealthAndDocumentStatus();
  }, []);

  const checkHealthAndDocumentStatus = async () => {
    try {
      const health = await chatApi.getHealth();
      setBackendStatus({
        connected: true,
        geminiConfigured: health.geminiConfigured,
        qdrantActive: health.qdrantActive,
      });

      const docRes = await chatApi.getDocumentStatus();
      if (docRes.document) {
        setCurrentDocument(docRes.document);
      }
    } catch {
      setBackendStatus({
        connected: false,
        geminiConfigured: false,
        qdrantActive: false,
      });
    }
  };

  const handleMessageSent = (userMessage: string, aiResponse: string, sources?: string[]) => {
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: Sender.USER,
      message: userMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const aiMsg: Message = {
      id: `ai-${Date.now()}`,
      sender: Sender.AI,
      message: aiResponse,
      sources,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
  };

  const handleFileUploaded = (fileName: string, status?: DocumentStatus) => {
    const docInfo: DocumentStatus = status || {
      fileName,
      totalPages: 1,
      totalChunks: 1,
      uploadedAt: new Date().toISOString(),
      vectorStoreMode: backendStatus.qdrantActive ? "qdrant" : "memory",
    };

    setCurrentDocument(docInfo);

    setMessages((prev) => [
      ...prev,
      {
        id: `upload-${Date.now()}`,
        sender: Sender.AI,
        message: `✅ PDF **"${fileName}"** has been parsed and indexed (${docInfo.totalPages} pages, ${docInfo.totalChunks} text chunks).\n\nYou can now ask any question about this document below!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleClearDocument = async () => {
    try {
      await chatApi.clearDocument();
      setCurrentDocument(null);
      setMessages([
        {
          id: `clear-${Date.now()}`,
          sender: Sender.AI,
          message: "Document cleared. Upload a new PDF to get started.",
          timestamp: "System",
        },
      ]);
    } catch (err) {
      console.error("Failed to clear document:", err);
    }
  };

  const handleSamplePrompt = (promptText: string) => {
    if (!currentDocument || isLoading) return;
    const fakeInputEvent = new CustomEvent("sample-prompt", { detail: promptText });
    window.dispatchEvent(fakeInputEvent);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b0f19] text-slate-100 overflow-hidden">
      {/* Top Navbar */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-500/20">
            📄
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent">
              ChatDocs AI
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Retrieval-Augmented Generation powered by Next.js & Google Gemini
            </p>
          </div>
        </div>

        {/* Backend status indicators */}
        <div className="flex items-center gap-3 text-xs">
          <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/60">
            <span className={`w-2 h-2 rounded-full ${backendStatus.connected ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`}></span>
            <span className="text-slate-300">
              {backendStatus.connected ? "API Server Online" : "Connecting to API..."}
            </span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
            <span>✨ Google Gemini</span>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Upload & Controls */}
        <aside className="w-80 md:w-96 border-r border-slate-800 bg-slate-900/40 p-5 flex flex-col gap-6 overflow-y-auto shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-1">
              Document Upload
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Upload a PDF to extract text and generate vector embeddings.
            </p>
            <FileUploader
              onFileUploaded={handleFileUploaded}
              onClearDocument={handleClearDocument}
              currentDocument={currentDocument}
            />
          </div>

          {/* Quick Prompts */}
          {currentDocument && (
            <div className="mt-2 pt-4 border-t border-slate-800">
              <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Suggested Questions
              </h3>
              <div className="flex flex-col gap-2">
                {[
                  "Summarize the main points of this document.",
                  "What are the key takeaways and conclusions?",
                  "List any important dates, numbers, or metrics mentioned.",
                ].map((prompt, pIdx) => (
                  <button
                    key={pIdx}
                    onClick={() => handleSamplePrompt(prompt)}
                    className="text-left text-xs p-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-800 text-slate-300 hover:text-indigo-300 border border-slate-700/50 transition-colors"
                  >
                    "{prompt}"
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto pt-4 border-t border-slate-800 text-[11px] text-slate-500 flex flex-col gap-1">
            <p>• Framework: Next.js App Router (SEO Optimized)</p>
            <p>• Vector Mode: {currentDocument?.vectorStoreMode === "qdrant" ? "Qdrant DB" : "In-Memory Vector Index"}</p>
            <p>• LLM: Gemini 3.5 Flash Lite</p>
          </div>
        </aside>

        {/* Right Main Chat Area */}
        <main className="flex-1 flex flex-col bg-[#0b0f19] overflow-hidden">
          {/* Active document banner */}
          <div className="px-6 py-2.5 border-b border-slate-800/80 bg-slate-900/20 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>
                {currentDocument
                  ? `Active Document: ${currentDocument.fileName} (${currentDocument.totalPages} pages)`
                  : "No document loaded — Upload a PDF on the left to start"}
              </span>
            </div>
            {messages.length > 1 && (
              <button
                onClick={() =>
                  setMessages([
                    {
                      id: "welcome-reset",
                      sender: Sender.AI,
                      message: "Chat history cleared. What would you like to ask next?",
                      timestamp: "System",
                    },
                  ])
                }
                className="hover:text-slate-200 transition-colors"
              >
                Clear Chat
              </button>
            )}
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
            <ChatBox messages={messages} isLoading={isLoading} />
          </div>

          {/* Chat Input */}
          <div className="p-4 md:px-8 bg-slate-900/40 border-t border-slate-800/80">
            <ChatInput
              onMessageSent={handleMessageSent}
              setIsLoading={setIsLoading}
              disabled={!currentDocument}
            />
          </div>
        </main>
      </div>
    </div>
  );
};
