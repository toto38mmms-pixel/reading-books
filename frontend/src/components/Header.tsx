import Link from "next/link";

export function Header() {
  return (
    <header className="header">
      <Link href="/" className="logo">
        よみどき
      </Link>
      <nav>
        <Link href="/">本棚</Link>
      </nav>
      <Link href="/books/new" className="btn fill">
        + 本を追加
      </Link>
    </header>
  );
}
