"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { type Book, type Status, statusLabels, statuses } from "@/lib/books";

type Filter = Status | "all";

const filters: Filter[] = ["all", ...statuses];

function countBooks(books: Book[], filter: Filter) {
  if (filter === "all") return books.length;
  // 手放した本は積読の冊数に数えない(docs/data-design.md)
  return books.filter((book) => book.status === filter && !(filter === "tsundoku" && book.disposed)).length;
}

function BookCard({ book }: { book: Book }) {
  return (
    <li className="book">
      <div className={`cover c${(book.id % 5) + 1}`}>
        {book.cover_url ? (
          // 検索で取得する外部の画像なので、そのまま表示する
          // eslint-disable-next-line @next/next/no-img-element
          <img src={book.cover_url} alt="" />
        ) : (
          <span aria-hidden="true">{book.title}</span>
        )}
        {book.disposed && <span className="badge">手放した</span>}
      </div>
      <p>
        {book.title}
        <br />
        <span className="sub">{book.authors}</span>
      </p>
    </li>
  );
}

export function Bookshelf() {
  const [books, setBooks] = useState<Book[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(() => {
    fetch("/api/books")
      .then(async (response) => {
        if (!response.ok) throw new Error(`status ${response.status}`);
        setBooks(await response.json());
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  if (failed) {
    return (
      <div className="sheet">
        <p role="alert">本棚を読み込めませんでした。サーバーが動いているか確認してください。</p>
        <button type="button" className="btn" onClick={load}>
          再読み込み
        </button>
      </div>
    );
  }
  if (books === null) return <p role="status">読み込み中…</p>;
  if (books.length === 0) {
    return (
      <div className="sheet">
        <p>本棚はまだ空です。</p>
        <Link href="/books/new" className="btn">
          本を追加する
        </Link>
      </div>
    );
  }

  const shown = filter === "all" ? books : books.filter((book) => book.status === filter);

  return (
    <>
      <div className="tabs">
        {filters.map((value) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
            {value === "all" ? "すべて" : statusLabels[value]} {countBooks(books, value)}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p>この状態の本はありません。</p>
      ) : (
        <ul className="shelf">
          {shown.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </ul>
      )}
    </>
  );
}
