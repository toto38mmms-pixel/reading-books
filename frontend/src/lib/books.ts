export type Status = "tsundoku" | "reading" | "finished";

export const statusLabels: Record<Status, string> = {
  tsundoku: "積読",
  reading: "読書中",
  finished: "読了",
};

export const statuses = Object.keys(statusLabels) as Status[];

export type Book = {
  id: number;
  title: string;
  authors: string | null;
  status: Status;
  disposed: boolean;
  cover_url: string | null;
};
