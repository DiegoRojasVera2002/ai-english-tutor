import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI English Tutor",
  description: "Practice English speaking with a local AI tutor powered by nvidia/canary-qwen-2.5b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full antialiased">{children}</body>
    </html>
  );
}
