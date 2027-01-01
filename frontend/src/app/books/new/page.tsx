import type { Metadata } from "next";
import { BookForm } from "@/components/BookForm";

export const metadata: Metadata = {
  title: "本を追加 | よみどき",
};

export default function NewBookPage() {
  return (
    <main>
      <h1>本を追加</h1>
      <BookForm />
    </main>
  );
}
