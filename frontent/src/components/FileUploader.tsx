import React from "react";
import { uploadApi } from "../services/api";

interface FileUploaderProps {
  onFileUploaded?: (fileName: string) => void;
}

const FileUploader = ({ onFileUploaded }: FileUploaderProps) => {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError("File size exceeds 10 MB");
        setFile(null);
      } else {
        setError(null);
        setIsUploading(true);
        
        try {
          const response = await uploadApi.uploadFile(selectedFile);
          setFile(selectedFile);
          console.log("File uploaded successfully:", response);
          if (onFileUploaded) {
            onFileUploaded(response.fileName);
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Failed to upload file";
          setError(errorMessage);
          console.error("Error uploading file:", error);
        } finally {
          setIsUploading(false);
        }
      }
    }
  };
  return (
    <div className="flex flex-col items-center justify-center gap-2 w-full">
      <div
        className="p-6 bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer transition-colors duration-200"
        onClick={() => {
          inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="application/pdf"
          onChange={handleFileChange}
        />
        <span>{isUploading ? "Uploading..." : "Upload your PDF"}</span>
      </div>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {file && <p>Selected file: {file.name}</p>}
    </div>
  );
};

export default FileUploader;
