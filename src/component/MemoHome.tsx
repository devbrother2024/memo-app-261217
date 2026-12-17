"use client";

import Link from "next/link";
import { useState } from "react";
import { CardHeader } from "./CardHeader";
import { Chip } from "./Chip";
import { Icon } from "./Icon";
import { MemoItem } from "./MemoItem";
import { LoadError } from "./LoadError";
import { useMemos } from "@/data/memoStore";
import { categories, type Category } from "@/data/memos";

function todayLabel(): string {
  return new Date().toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

export function MemoHome() {
  const [category, setCategory] = useState<Category>("전체");
  const state = useMemos();
  const memos = state.status === "ready" ? state.memos : [];
  const visible = memos.filter(
    (memo) => category === "전체" || memo.category === category,
  );
  const sections = [
    { title: "고정한 메모", pin: true, items: visible.filter((m) => m.pinned) },
    // 홈에는 최근 3개만 보이고, 나머지는 전체 보기에서 본다.
    { title: "최근 메모", action: true, items: visible.filter((m) => !m.pinned).slice(0, 3) },
  ];

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-space-16 px-space-16 pt-space-64">
      <main className="flex flex-1 flex-col gap-space-16">
        {state.status === "error" && <LoadError />}
        {/* 오늘 날짜와 개수는 브라우저에서 메모를 읽은 뒤에 보여 준다. */}
        {state.status === "ready" && (
        <header className="flex flex-col gap-space-8 px-space-8">
          <p className="text-caption-md text-text-muted">{todayLabel()}</p>
          <h1 className="text-heading-xl text-text-primary">
            You&apos;ve written
            <br />
            <span className="text-color-primary">
              {memos.length} {memos.length === 1 ? "memo" : "memos"}
            </span>{" "}
            so far
          </h1>
        </header>
        )}
        <div
          role="group"
          aria-label="분류"
          className="flex gap-space-8 overflow-x-auto px-space-4"
        >
          {categories.map((c) => (
            <Chip
              key={c}
              label={c}
              selected={c === category}
              onClick={() => setCategory(c)}
            />
          ))}
        </div>
        {sections
          .filter((section) => section.items.length > 0)
          .map(({ title, pin, action, items }) => (
            <section
              key={title}
              className="overflow-hidden rounded-xl bg-surface-card py-space-8"
            >
              <CardHeader title={title} pin={pin} action={action} />
              <ul>
                {items.map((memo) => (
                  <MemoItem key={memo.id} memo={memo} />
                ))}
              </ul>
            </section>
          ))}
      </main>
      <div className="sticky bottom-0 bg-surface-page pb-space-34">
        <Link
          href="/memos/new"
          className="flex h-14 w-full items-center justify-center gap-space-8 rounded-md bg-color-primary px-space-24 text-button-md text-text-on-primary"
        >
          <Icon name="plus" />
          새 메모 쓰기
        </Link>
      </div>
    </div>
  );
}
