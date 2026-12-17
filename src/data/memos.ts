export const categories = ["전체", "업무", "개인", "아이디어"] as const;

export type Category = (typeof categories)[number];
export type MemoLabel = "blue" | "green" | "orange" | "pink";

export type Inline = string | { bold: string };

export type MemoBlock =
  | { type: "h2" | "h3"; text: string }
  | { type: "p"; content: Inline[] }
  | { type: "list"; items: Inline[][] };

export type Memo = {
  id: string;
  title: string;
  preview: string;
  /** 목록에 보일 날짜 (오늘, 어제, 10월 28일). */
  date: string;
  label: MemoLabel;
  category: Exclude<Category, "전체">;
  pinned: boolean;
  /** 상세 화면에 보일 작성 시각. */
  createdAt: string;
  /** 작성 시각 (ms). 정렬과 날짜 묶음에 쓴다. */
  savedAt: number;
  body: MemoBlock[];
};
