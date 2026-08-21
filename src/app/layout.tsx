import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { AuthProvider } from "@/lib/firebase/AuthContext";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["600", "700"],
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
      className={`${inter.variable} ${playfair.variable} h-full antialiased font-sans`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full flex flex-col bg-[var(--lf-bg)] text-slate-800 dark:text-slate-200">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
