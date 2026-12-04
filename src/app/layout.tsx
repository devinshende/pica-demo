import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PICA // Prompt Hijack Demo",
  description:
    "Interactive research demo showing how prompt ambiguity and conversational steering can hijack an AI agent.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#060a08] text-[18px] text-[#e2f5e7] antialiased selection:bg-[#39ff14]/25 selection:text-[#39ff14]">
        {children}
      </body>
    </html>
  );
}
