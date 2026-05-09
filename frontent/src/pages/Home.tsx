import { useState } from "react";
import ChatBox from "../components/ChatBox"
import ChatInput from "../components/ChatInput"
import FileUploader from "../components/FileUploader"

const Sender = {
  AI: "ai",
  USER: "user",
} as const;

type Sender = (typeof Sender)[keyof typeof Sender];

type Message = {
  sender: Sender;
  message: string;
};

const Home = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: Sender.AI,
      message: "Welcome to ChatDocs! Please upload a PDF document to get started.",
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);

  const handleMessageSent = (userMessage: string, aiResponse: string) => {
    setMessages(prev => [
      ...prev,
      { sender: Sender.USER, message: userMessage },
      { sender: Sender.AI, message: aiResponse },
    ]);
  };

  const handleFileUploaded = (fileName: string) => {
    setUploadedFile(fileName);
    setMessages(prev => [
      ...prev,
      { 
        sender: Sender.AI, 
        message: `PDF "${fileName}" uploaded successfully! You can now ask questions about its content.` 
      },
    ]);
  };

  return (
      <div className="h-screen">
      <section className="flex h-full">
        <div className="w-[30vw] p-4 flex justify-center items-center bg-chat-primary">
          <FileUploader onFileUploaded={handleFileUploaded} />
          {uploadedFile && (
            <div className="mt-4 text-white text-sm">
              <p>Current file:</p>
              <p className="font-semibold">{uploadedFile}</p>
            </div>
          )}
        </div>
        <div className="w-[70vw] border-l-2 bg-chat-secondary flex flex-col p-3">
          <div className="p-4 pb-0 text-white">
            <div className="flex flex-col gap-2 border-b-2 pb-3 border-b-chat-accent">
              <h1 className="text-2xl font-bold">Chat with your PDF</h1>
              <p className="text-sm">
                You can ask questions about the content of the PDF, and the AI
                will respond based on the text in the document.
              </p>
              {uploadedFile && (
                <p className="text-xs text-green-400">
                  ✓ PDF loaded: {uploadedFile}
                </p>
              )}
            </div>
          </div>

          <div className="chat-box flex-1 px-10 py-8 overflow-y-auto">
            <ChatBox messages={messages} isLoading={isLoading} />
          </div>

          <div>
            <ChatInput 
              onMessageSent={handleMessageSent}
              setIsLoading={setIsLoading}
            />
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home