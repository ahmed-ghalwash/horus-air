import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ChatWidget from "@/components/ChatWidget";

export const metadata: Metadata = {
  title: "Horus Air - Book flights across Egypt and beyond",
  description:
    "Horus Air is a full-stack airline booking platform: live schedules, real seat maps, fare calendar, loyalty miles, online check-in and a bilingual booking assistant.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-6 sm:px-6">{children}</main>
        <Footer />
        <ChatWidget />
      </body>
    </html>
  );
}
