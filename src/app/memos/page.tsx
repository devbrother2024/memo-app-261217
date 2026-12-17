import type { Metadata } from "next";
import { MemoList } from "@/component/MemoList";

export const metadata: Metadata = { title: "전체 메모" };

export default function MemosPage() {
  return <MemoList />;
}
