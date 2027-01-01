import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Bookshelf } from "./Bookshelf";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const book = (id: number, title: string, status: string, disposed = false) => ({
  id,
  title,
  status,
  disposed,
  authors: null,
  cover_url: null,
});

const respond = (books: unknown[]) => ({ ok: true, json: async () => books });

describe("Bookshelf", () => {
  it("本を並べ、状態のタブで切り替える", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respond([book(1, "積んだ本", "tsundoku"), book(2, "読んだ本", "finished"), book(3, "譲った本", "tsundoku", true)]),
      ),
    );

    render(<Bookshelf />);
    fireEvent.click(await screen.findByRole("button", { name: "読了 1" }));

    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    // 手放した本は積読の冊数に数えない
    expect(screen.getByRole("button", { name: "積読 1" })).toBeDefined();
  });

  it("本がなければ追加を案内する", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond([])));

    render(<Bookshelf />);

    const link = await screen.findByRole("link", { name: "本を追加する" });
    expect(link.getAttribute("href")).toBe("/books/new");
  });

  it("読み込みに失敗したら、再読み込みできる", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("network")).mockResolvedValue(respond([])));

    render(<Bookshelf />);
    fireEvent.click(await screen.findByRole("button", { name: "再読み込み" }));

    expect(await screen.findByText("本棚はまだ空です。")).toBeDefined();
  });
});
