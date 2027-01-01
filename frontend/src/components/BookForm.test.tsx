import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BookForm } from "./BookForm";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const titleInput = () => screen.getByLabelText("タイトル(必須)") as HTMLInputElement;

describe("BookForm", () => {
  it("押した状態で登録し、本棚に移って入力欄を空にする", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    render(<BookForm />);
    fireEvent.change(titleInput(), { target: { value: "海辺の観測所" } });
    fireEvent.click(screen.getByRole("button", { name: "読書中" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
    const { book } = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(book).toMatchObject({ title: "海辺の観測所", status: "reading" });
    expect(book.purchased_on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(titleInput().value).toBe("");
  });

  it("入力エラーを表示し、入力内容を残す", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: async () => ({
          errors: { isbn13: ["の本はすでに登録されています"] },
          existing_book: { id: 1, title: "登録済みの本" },
        }),
      }),
    );

    render(<BookForm />);
    fireEvent.change(titleInput(), { target: { value: "もう一度" } });
    fireEvent.click(screen.getByRole("button", { name: "積読" }));

    expect(await screen.findByText("ISBNの本はすでに登録されています(『登録済みの本』)")).toBeDefined();
    expect(titleInput().value).toBe("もう一度");
    expect(push).not.toHaveBeenCalled();
  });

  it("通信に失敗したら知らせる", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));

    render(<BookForm />);
    fireEvent.click(screen.getByRole("button", { name: "積読" }));

    expect((await screen.findByRole("alert")).textContent).toContain("登録できませんでした");
  });
});
