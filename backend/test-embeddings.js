const { OpenAIEmbeddings } = require("@langchain/openai");
require("dotenv").config();

async function testEmbeddings() {
  console.log("Testing OpenAI Embeddings...");
  console.log("API Key:", process.env.OPENAI_API_KEY ? "Present" : "Missing");
  
  try {
    const embeddings = new OpenAIEmbeddings({
      apiKey: process.env.OPENAI_API_KEY,
      modelName: "text-embedding-3-small",
    });
    
    console.log("Embeddings object created successfully");
    
    const result = await embeddings.embedQuery("Hello world");
    console.log("Embedding generated successfully!");
    console.log("Embedding dimension:", result.length);
    
  } catch (error) {
    console.error("Error:", error.message);
    console.error("Full error:", error);
  }
}

testEmbeddings();
