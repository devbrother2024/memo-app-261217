"use client";

import { notFound } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { LoadError } from "./LoadError";
import { MemoWrite } from "./MemoWrite";
import { useMemos } from "@/data/memoStore";

export function MemoEdit({ id }: { id: string }) {
  const state = useMemos();
  // Next.js는 떠난 화면의 상태를 남겨 둔다. 화면을 떠날 때 key를 바꿔서,
  // 저장하지 않고 나간 내용이 다음에 들어왔을 때 보이지 않게 한다.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);

  if (state.status === "loading") return null;
  if (state.status === "error") return <LoadError />;
  const memo = state.memos.find((m) => m.id === id);
  if (!memo) {
    if (state.fetching) return null;
    notFound();
  }
  return <MemoWrite key={`${id}-${visit}`} memo={memo} />;
}
