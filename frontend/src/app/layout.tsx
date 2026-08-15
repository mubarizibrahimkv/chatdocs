import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ChatDocs AI - Instant PDF Document Chat & Analysis",
  description: "Upload any PDF document and chat with an AI assistant in real time. Ultra-fast Retrieval-Augmented Generation powered by Google Gemini and vector search.",
  keywords: [
    "ChatDocs",
    "PDF AI",
    "Chat with PDF",
    "Document Analysis",
    "RAG",
    "Retrieval-Augmented Generation",
    "Google Gemini",
    "Vector Search",
    "AI Assistant",
    "Next.js",
  ],
  authors: [{ name: "ChatDocs AI Team" }],
  creator: "ChatDocs AI",
  openGraph: {
    title: "ChatDocs AI - Chat with your PDF Documents using AI",
    description: "Analyze PDF files instantly with Google Gemini AI and vector retrieval.",
    url: "https://chatdocs-ai.vercel.app",
    siteName: "ChatDocs AI",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ChatDocs AI - PDF Chat Assistant",
    description: "Instant document Q&A powered by RAG and Google Gemini AI.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLdSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "ChatDocs AI",
    operatingSystem: "All",
    applicationCategory: "BusinessApplication",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description: "AI-powered PDF document search and chat application utilizing Retrieval-Augmented Generation and Google Gemini AI.",
  };

  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
        />
      </head>
      <body className={`${inter.className} bg-[#0b0f19] text-slate-100 antialiased`}>
        {children}
      </body>
    </html>
  );
}
