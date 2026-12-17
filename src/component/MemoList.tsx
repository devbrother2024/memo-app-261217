"use client";

import { useState } from "react";
import { BackButton } from "./BackButton";
import { Chip } from "./Chip";
import { Icon } from "./Icon";
import { MemoItem } from "./MemoItem";
import { groupOf, groups, timeOf, type Group } from "@/data/memoDates";
import { LoadError } from "./LoadError";
import { categories, type Category, type Memo } from "@/data/memos";
import { useMemos } from "@/data/memoStore";

const PAGE_SIZE = 20;

const sorts = { newest: "최신순", oldest: "오래된순" };
type Sort = keyof typeof sorts;

function searchableText(memo: Memo): string {
  const body = memo.body.flatMap((block) => {
    if (block.type === "list") return block.items.map(inlineText);
    if (block.type === "p") return [inlineText(block.content)];
    return [block.text];
  });
  return [memo.title, memo.preview, ...body].join("\n").toLocaleLowerCase();
}

function inlineText(content: (string | { bold: string })[]): string {
  return content.map((part) => (typeof part === "string" ? part : part.bold)).join("");
}

export function MemoList() {
  const state = useMemos();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("전체");
  const [sort, setSort] = useState<Sort>("newest");
  const [limit, setLimit] = useState(PAGE_SIZE);

  if (state.status === "loading") return null;
  if (state.status === "error") return <LoadError />;

  const all = state.memos;
  const keyword = query.trim().toLocaleLowerCase();
  const matched = all
    .filter((m) => category === "전체" || m.category === category)
    .filter((m) => !keyword || searchableText(m).includes(keyword))
    .sort((a, b) => (sort === "newest" ? timeOf(b) - timeOf(a) : timeOf(a) - timeOf(b)));
  const shown = matched.slice(0, limit);
  const order: readonly Group[] = sort === "newest" ? groups : groups.toReversed();
  const remaining = matched.length - shown.length;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-space-16 px-space-16 pt-space-48 pb-space-34">
      <nav className="flex items-center text-text-primary">
        <BackButton />
        <div className="flex min-w-0 flex-1 items-baseline gap-space-8 px-space-4 whitespace-nowrap">
          <h1 className="text-title-lg">전체 메모</h1>
          <span className="text-caption-md text-text-muted">{all.length}</span>
        </div>
        <label className="relative flex shrink-0 items-center gap-space-4 rounded-sm text-caption-md text-text-muted has-focus-visible:outline-2">
          {sorts[sort]}
          <Icon name="chevron-down" />
          <select
            aria-label="정렬"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as Sort);
              setLimit(PAGE_SIZE);
            }}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {Object.entries(sorts).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </nav>
      <label className="flex h-12 items-center gap-space-8 rounded-md bg-surface-card px-space-16 text-text-muted ring-2 ring-transparent ring-inset focus-within:ring-color-primary">
        <Icon name="search" />
        <input
          type="search"
          aria-label="메모 검색"
          placeholder="제목이나 내용으로 찾기"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(PAGE_SIZE);
          }}
          className="min-w-0 flex-1 text-body-md text-text-primary outline-none placeholder:text-text-muted"
        />
      </label>
      <div role="group" aria-label="분류" className="flex gap-space-8 overflow-x-auto px-space-4">
        {categories.map((c) => (
          <Chip
            key={c}
            label={c}
            selected={c === category}
            onClick={() => {
              setCategory(c);
              setLimit(PAGE_SIZE);
            }}
          />
        ))}
      </div>
      {matched.length === 0 ? (
        <p role="status" className="py-space-48 text-center text-body-md text-text-muted">
          찾는 메모가 없어요
        </p>
      ) : (
        <main className="flex flex-col gap-space-20">
          {order.map((group) => {
            const items = shown.filter((m) => groupOf(m) === group);
            if (items.length === 0) return null;
            return (
              <section key={group} className="flex flex-col gap-space-8">
                <h2 className="sticky top-0 z-10 bg-surface-page px-space-8 text-caption-md text-text-muted">
                  {group}
                </h2>
                <ul className="rounded-xl bg-surface-card py-space-8">
                  {items.map((memo) => (
                    <MemoItem key={memo.id} memo={memo} />
                  ))}
                </ul>
              </section>
            );
          })}
        </main>
      )}
      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setLimit(limit + PAGE_SIZE)}
          className="flex h-13 w-full cursor-pointer items-center justify-center rounded-md bg-surface-card px-space-24 text-label-md text-color-primary"
        >
          메모 {Math.min(PAGE_SIZE, remaining)}개 더 보기
        </button>
      )}
    </div>
  );
}
