import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AuthProvider } from "@/lib/firebase/AuthContext";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LessonForge — Intelligent Teacher Productivity",
  description: "Generate lesson plans, assessments, and rubrics in seconds with the power of intelligent generation. Built for educators, by educators.",
  icons: {
    icon: '/logo.png',
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased font-sans`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full flex flex-col skeu-bg text-slate-800">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
