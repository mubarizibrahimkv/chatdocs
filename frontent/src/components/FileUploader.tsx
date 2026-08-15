import React, { useState, useRef } from "react";
import { uploadApi } from "../services/api";
import type { DocumentStatus } from "../services/api";

interface FileUploaderProps {
  onFileUploaded?: (fileName: string, status?: DocumentStatus) => void;
  onClearDocument?: () => void;
  currentDocument?: DocumentStatus | null;
}

const FileUploader: React.FC<FileUploaderProps> = ({
  onFileUploaded,
  onClearDocument,
  currentDocument,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const processSelectedFile = async (selectedFile: File) => {
    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF document.");
      return;
    }

    if (selectedFile.size > 15 * 1024 * 1024) {
      setError("File size exceeds the 15 MB limit.");
      return;
    }

    setError(null);
    setIsUploading(true);

    try {
      const response = await uploadApi.uploadFile(selectedFile);
      console.log("Upload result:", response);
      if (onFileUploaded) {
        onFileUploaded(response.fileName, response.status);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to upload file";
      setError(errorMessage);
      console.error("Error uploading PDF:", err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      processSelectedFile(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      processSelectedFile(droppedFile);
    }
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Upload Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300 ${
          isDragging
            ? "border-indigo-400 bg-indigo-500/10 scale-[1.02]"
            : "border-slate-700 hover:border-indigo-500/60 bg-slate-800/40 hover:bg-slate-800/80"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="application/pdf"
          onChange={handleFileChange}
        />

        <div className="w-12 h-12 mb-3 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
          {isUploading ? (
            <svg className="animate-spin w-6 h-6" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          )}
        </div>

        <p className="text-sm font-semibold text-slate-200 text-center">
          {isUploading ? "Processing PDF Document..." : "Click or drag PDF here to upload"}
        </p>
        <p className="text-xs text-slate-400 mt-1">Supports PDF up to 15MB</p>

        {isUploading && (
          <div className="w-full bg-slate-700 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-indigo-500 h-full animate-pulse w-full"></div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Active Document Info Badge */}
      {currentDocument && (
        <div className="p-4 rounded-xl glass-card flex flex-col gap-2 border border-slate-700/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400 shrink-0">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="truncate">
                <p className="text-xs font-semibold text-slate-200 truncate" title={currentDocument.fileName}>
                  {currentDocument.fileName}
                </p>
                <p className="text-[10px] text-slate-400">
                  {currentDocument.totalPages} {currentDocument.totalPages === 1 ? "page" : "pages"} • {currentDocument.totalChunks} chunks
                </p>
              </div>
            </div>

            {onClearDocument && (
              <button
                onClick={onClearDocument}
                title="Remove document"
                className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-700/50 rounded-lg transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-700/50 text-slate-400">
            <span>Vector Storage</span>
            <span className={`px-2 py-0.5 rounded-full font-medium ${
              currentDocument.vectorStoreMode === "qdrant"
                ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
            }`}>
              {currentDocument.vectorStoreMode === "qdrant" ? "Qdrant Vector DB" : "In-Memory Vector DB"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploader;
