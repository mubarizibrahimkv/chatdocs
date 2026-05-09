
const Sender = {
  AI: "ai",
  USER: "user",
} as const;

type Sender = (typeof Sender)[keyof typeof Sender];

type Message = {
  sender: Sender;
  message: string;
};

interface ChatBoxProps {
  messages: Message[];
  isLoading?: boolean;
}

const ChatBox = ({ messages, isLoading = false }: ChatBoxProps) => {
  return (
    <>
      {messages.map((msg, index) => (
        <div
          key={index}
          className={`flex items-start gap-4 mb-4 ${
            msg.sender === Sender.AI ? "justify-start" : "justify-end"
          }`}
        >
          <div
            className={`p-4 rounded-lg max-w-[70%] ${
              msg.sender === Sender.AI
                ? "bg-gray-800 text-white"
                : "bg-blue-500 text-white"
            }`}
          >
            {msg.message}
          </div>
        </div>
      ))}
      {isLoading && (
        <div className="flex items-start gap-4 mb-4 justify-start">
          <div className="p-4 rounded-lg max-w-[70%] bg-gray-800 text-white">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-white rounded-full animate-pulse delay-75"></div>
              <div className="w-2 h-2 bg-white rounded-full animate-pulse delay-150"></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBox;
