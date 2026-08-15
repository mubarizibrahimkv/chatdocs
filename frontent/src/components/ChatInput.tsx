import React, { useState, useRef, useEffect } from "react";
import { chatApi } from "../services/api";

interface ChatInputProps {
  className?: string;
  onMessageSent: (userMessage: string, aiResponse: string, sources?: string[]) => void;
  setIsLoading: (loading: boolean) => void;
  disabled?: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({
  className = "",
  onMessageSent,
  setIsLoading,
  disabled = false,
}) => {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const handleCustomPrompt = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        setMessage(customEvent.detail);
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      }
    };

    window.addEventListener("sample-prompt", handleCustomPrompt);
    return () => window.removeEventListener("sample-prompt", handleCustomPrompt);
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [message]);

  const handleSend = async () => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage || disabled) return;

    setMessage("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    setIsLoading(true);

    try {
      const response = await chatApi.sendMessage(trimmedMessage);
      onMessageSent(trimmedMessage, response.answer, response.sources);
    } catch (error) {
      console.error("Error sending chat message:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to send message";
      onMessageSent(trimmedMessage, `⚠️ Error: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={`relative max-w-4xl mx-auto w-full ${className}`}>
      <div className="relative flex items-center bg-slate-800/80 hover:bg-slate-800 backdrop-blur-md rounded-2xl border border-slate-700/80 shadow-2xl focus-within:border-indigo-500/80 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all duration-200">
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={disabled ? "Please upload a PDF document to start chatting..." : "Ask a question about the uploaded document (Enter to send, Shift+Enter for new line)..."}
          rows={1}
          className="w-full py-3.5 pl-5 pr-14 bg-transparent text-slate-100 placeholder-slate-400 text-sm outline-none resize-none max-h-32 min-h-[48px]"
        />

        <button
          type="button"
          disabled={!message.trim() || disabled}
          onClick={handleSend}
          className={`absolute right-2 p-2.5 rounded-xl transition-all duration-200 ${
            message.trim() && !disabled
              ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 scale-100 hover:scale-105 active:scale-95"
              : "bg-slate-700/50 text-slate-500 cursor-not-allowed"
          }`}
          title="Send message"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default ChatInput;
