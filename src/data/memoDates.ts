// 전체 메모 화면의 정렬과 날짜 묶음.
import type { Memo } from "./memos";

export const groups = ["오늘", "어제", "이번 주", "이전"] as const;
export type Group = (typeof groups)[number];

/** 정렬에 쓰는 시각. */
export function timeOf(memo: Memo): number {
  return memo.savedAt;
}

export function groupOf(memo: Memo): Group {
  const now = new Date();
  const date = new Date(memo.savedAt);
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days <= 0) return "오늘";
  if (days === 1) return "어제";
  const daysSinceMonday = (now.getDay() + 6) % 7;
  return days <= daysSinceMonday ? "이번 주" : "이전";
}
