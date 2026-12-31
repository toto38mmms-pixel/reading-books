"use client";

import { useEffect, useState } from "react";

type Status = "checking" | "ok" | "error";

const messages: Record<Status, string> = {
  checking: "接続を確認しています…",
  ok: "API とデータベースに接続できました",
  error: "サーバーに接続できません",
};

export function ApiStatus() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => setStatus(response.ok ? "ok" : "error"))
      .catch(() => setStatus("error"));
  }, []);

  return <p role="status">{messages[status]}</p>;
}
