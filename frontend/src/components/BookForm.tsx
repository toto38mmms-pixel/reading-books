"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useSyncExternalStore } from "react";
import { type Status, statusLabels, statuses } from "@/lib/books";

const fields = [
  { name: "title", label: "タイトル(必須)" },
  { name: "authors", label: "著者", placeholder: "複数はカンマで区切る" },
  { name: "publisher", label: "出版社" },
  { name: "published_on", label: "出版日", placeholder: "例: 2026-04" },
  { name: "isbn13", label: "ISBN", placeholder: "978で始まる13桁", inputMode: "numeric" },
  { name: "page_count", label: "ページ数", inputMode: "numeric" },
  { name: "purchase_price", label: "購入金額(円)", placeholder: "なくてもOK", inputMode: "numeric" },
  { name: "purchased_on", label: "購入日", type: "date" },
] as const;

type Name = (typeof fields)[number]["name"];
type Values = Partial<Record<Name, string>>;
type Errors = Partial<Record<Name | "status", string[]>>;

// 今日の日付(ブラウザの時間)。サーバーで画面を組み立てる時は空にする
function today() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
const subscribe = () => () => {};

export function BookForm() {
  const router = useRouter();
  const defaultDate = useSyncExternalStore(subscribe, today, () => "");
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Errors>({});
  const [existingTitle, setExistingTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const valueOf = (name: Name) => values[name] ?? (name === "purchased_on" ? defaultDate : "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status = (button?.value || "tsundoku") as Status;
    const book = Object.fromEntries(fields.map(({ name }) => [name, valueOf(name)]));

    setSending(true);
    setErrors({});
    setExistingTitle("");
    setMessage("");
    try {
      const response = await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ book: { ...book, status } }),
      });
      if (response.ok) {
        // 画面の状態は残るので、次の登録のために空に戻す
        setValues({});
        router.push("/");
      } else if (response.status === 422) {
        const body = await response.json();
        setErrors(body.errors);
        setExistingTitle(body.existing_book?.title ?? "");
        setMessage("入力内容を確認してください。");
      } else {
        throw new Error(`status ${response.status}`);
      }
    } catch {
      setMessage("登録できませんでした。サーバーが動いているか確認して、もう一度押してください。");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="sheet" onSubmit={submit} noValidate>
      <div className="form">
        {fields.map((field) => {
          const error = errors[field.name];
          const label = field.label.replace(/\(.*\)/, "");
          return (
            <div className="form-row" key={field.name}>
              <label htmlFor={field.name}>{field.label}</label>
              <div>
                <input
                  id={field.name}
                  className="field"
                  type={"type" in field ? field.type : "text"}
                  inputMode={"inputMode" in field ? field.inputMode : undefined}
                  placeholder={"placeholder" in field ? field.placeholder : undefined}
                  value={valueOf(field.name)}
                  onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${field.name}-error` : undefined}
                />
                {error && (
                  <p className="error" id={`${field.name}-error`}>
                    {label}
                    {error.join("、")}
                    {field.name === "isbn13" && existingTitle && `(『${existingTitle}』)`}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {message && (
        <p className="error" role="alert">
          {message}
        </p>
      )}
      <p className="sub">状態を選ぶと登録します。</p>
      <div className="three">
        {statuses.map((status) => (
          <button key={status} type="submit" value={status} className="btn" disabled={sending}>
            {statusLabels[status]}
          </button>
        ))}
      </div>
    </form>
  );
}
