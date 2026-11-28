import type { Metadata, Viewport } from "next";
import { Inter, Kalam } from "next/font/google";
import "./globals.css";

const ui = Inter({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const hand = Kalam({
  variable: "--font-hand-face",
  subsets: ["latin", "devanagari"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Office Hours",
  description: "A one-on-one lesson from your own notes, with a teacher who draws it out for you.",
};

export const viewport: Viewport = {
  themeColor: "#0e0d0c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${ui.variable} ${hand.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
