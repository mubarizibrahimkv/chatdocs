import React, { useEffect, useRef, useState } from "react";

const Sender = {
  AI: "ai",
  USER: "user",
} as const;

type Sender = (typeof Sender)[keyof typeof Sender];

export interface Message {
  id?: string;
  sender: Sender;
  message: string;
  sources?: string[];
  timestamp?: string;
}

interface ChatBoxProps {
  messages: Message[];
  isLoading?: boolean;
}

const ChatBox: React.FC<ChatBoxProps> = ({ messages, isLoading = false }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Basic formatting helper for AI markdown responses
  const renderFormattedText = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, lIdx) => {
      // Bold text formatting
      let formattedLine: (string | React.ReactNode)[] = [line];
      const boldRegex = /\*\*(.*?)\*\*/g;
      
      if (line.includes("**")) {
        const parts = [];
        let lastIdx = 0;
        let match;
        while ((match = boldRegex.exec(line)) !== null) {
          if (match.index > lastIdx) {
            parts.push(line.substring(lastIdx, match.index));
          }
          parts.push(
            <strong key={match.index} className="font-semibold text-indigo-200">
              {match[1]}
            </strong>
          );
          lastIdx = boldRegex.lastIndex;
        }
        if (lastIdx < line.length) {
          parts.push(line.substring(lastIdx));
        }
        formattedLine = parts;
      }

      // Bullet points
      if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
        return (
          <div key={lIdx} className="flex items-start gap-2 my-1 pl-2">
            <span className="text-indigo-400 mt-1">•</span>
            <span>{formattedLine}</span>
          </div>
        );
      }

      // Headers
      if (line.startsWith("### ")) {
        return <h4 key={lIdx} className="text-base font-bold text-slate-100 mt-3 mb-1">{line.replace("### ", "")}</h4>;
      }
      if (line.startsWith("## ")) {
        return <h3 key={lIdx} className="text-lg font-bold text-slate-100 mt-4 mb-2">{line.replace("## ", "")}</h3>;
      }

      return line.trim() === "" ? <div key={lIdx} className="h-2"></div> : <p key={lIdx} className="my-1 leading-relaxed">{formattedLine}</p>;
    });
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto pb-4">
      {messages.map((msg, index) => {
        const isAI = msg.sender === Sender.AI;
        return (
          <div
            key={msg.id || index}
            className={`flex items-start gap-3 ${isAI ? "justify-start" : "justify-end"}`}
          >
            {isAI && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-lg shadow-indigo-500/20">
                AI
              </div>
            )}

            <div
              className={`group relative p-4 rounded-2xl max-w-[85%] text-sm transition-all duration-200 ${
                isAI
                  ? "bg-slate-800/90 text-slate-200 border border-slate-700/60 shadow-xl rounded-tl-sm"
                  : "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 rounded-tr-sm"
              }`}
            >
              {isAI ? renderFormattedText(msg.message) : <p className="leading-relaxed whitespace-pre-wrap">{msg.message}</p>}

              {/* AI response toolbar */}
              {isAI && msg.message && (
                <div className="mt-2 pt-2 border-t border-slate-700/50 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{msg.timestamp || "Gemini AI"}</span>
                  <button
                    onClick={() => handleCopy(msg.message, index)}
                    className="flex items-center gap-1 hover:text-slate-200 transition-colors px-2 py-0.5 rounded hover:bg-slate-700/50"
                  >
                    {copiedIndex === index ? (
                      <>
                        <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {!isAI && (
              <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 text-xs font-semibold shrink-0">
                You
              </div>
            )}
          </div>
        );
      })}

      {/* Loading Skeleton Indicator */}
      {isLoading && (
        <div className="flex items-start gap-3 justify-start">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white text-xs font-bold shrink-0 animate-pulse">
            AI
          </div>
          <div className="p-4 rounded-2xl bg-slate-800/90 border border-slate-700/60 rounded-tl-sm">
            <div className="flex items-center gap-2 dot-pulse py-1">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>
      )}

      <div ref={scrollRef} />
    </div>
  );
};

export default ChatBox;
