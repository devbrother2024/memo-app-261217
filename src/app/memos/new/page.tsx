import type { Metadata } from "next";
import { MemoWrite } from "@/component/MemoWrite";

export const metadata: Metadata = { title: "새 메모" };

export default function NewMemoPage() {
  return <MemoWrite />;
}
