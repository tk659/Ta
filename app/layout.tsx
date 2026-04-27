import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ta — ドライブの話し相手",
  description: "ハンドルを握りながら、声で壁打ちする相棒。",
};

export const viewport: Viewport = {
  themeColor: "#0a0a12",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="grain min-h-screen overflow-hidden antialiased">
        {children}
      </body>
    </html>
  );
}
