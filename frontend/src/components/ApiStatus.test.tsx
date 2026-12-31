import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiStatus } from "./ApiStatus";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ApiStatus", () => {
  it("API が正常なら接続できたと表示する", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    render(<ApiStatus />);

    expect(await screen.findByText("API とデータベースに接続できました")).toBeDefined();
    expect(fetchMock).toHaveBeenCalledWith("/api/health");
  });

  it("API がエラーを返したら接続できないと表示する", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

    render(<ApiStatus />);

    expect(await screen.findByText("サーバーに接続できません")).toBeDefined();
  });

  it("通信に失敗したら接続できないと表示する", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));

    render(<ApiStatus />);

    expect(await screen.findByText("サーバーに接続できません")).toBeDefined();
  });
});
