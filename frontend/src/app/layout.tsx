import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "よみどき",
  description: "手元の本と書籍代を管理する読書アプリ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
