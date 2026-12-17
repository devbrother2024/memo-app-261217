"use client";

import { notFound } from "next/navigation";
import { useEffect } from "react";
import { LoadError } from "./LoadError";
import { MemoDetail } from "./MemoDetail";
import { useMemos } from "@/data/memoStore";

export function SavedMemoDetail({ id }: { id: string }) {
  const state = useMemos();
  const memo =
    state.status === "ready" ? state.memos.find((m) => m.id === id) : undefined;
  const title = memo?.title;
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  if (state.status === "loading") return null;
  if (state.status === "error") return <LoadError />;
  if (!memo) {
    // 다른 곳에서 방금 만든 메모일 수 있으므로, 다시 읽는 중에는 기다린다.
    if (state.fetching) return null;
    notFound();
  }
  return <MemoDetail memo={memo} />;
}
