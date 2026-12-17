"use client";

import Link from "next/link";
import { BackButton } from "./BackButton";
import { Icon } from "./Icon";
import {
  type Inline,
  type Memo,
  type MemoBlock,
  type MemoLabel,
} from "@/data/memos";

const badgeColors: Record<MemoLabel, string> = {
  blue: "bg-label-blue-soft text-label-blue",
  green: "bg-label-green-soft text-label-green",
  orange: "bg-label-orange-soft text-label-orange",
  pink: "bg-label-pink-soft text-label-pink",
};

const actions = [
  { icon: "pin-24", label: "고정" },
  { icon: "share", label: "공유" },
  { icon: "more", label: "더보기" },
] as const;

function InlineText({ content }: { content: Inline[] }) {
  return content.map((part, i) =>
    typeof part === "string" ? (
      part
    ) : (
      <strong key={i} className="font-bold text-text-primary">
        {part.bold}
      </strong>
    ),
  );
}

function Block({ block }: { block: MemoBlock }) {
  switch (block.type) {
    case "h2":
      return <h2 className="text-title-lg text-text-primary">{block.text}</h2>;
    case "h3":
      return <h3 className="text-title-md text-text-primary">{block.text}</h3>;
    case "p":
      return (
        <p className="whitespace-pre-wrap text-body-md text-text-secondary">
          <InlineText content={block.content} />
        </p>
      );
    case "list":
      return (
        <ul className="flex flex-col gap-space-4 text-body-md text-text-secondary">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-space-8">
              <span aria-hidden>•</span>
              <span className="min-w-0 flex-1 whitespace-pre-wrap">
                <InlineText content={item} />
              </span>
            </li>
          ))}
        </ul>
      );
  }
}

export function MemoDetail({ memo }: { memo: Memo }) {
  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col gap-space-16 px-space-16 pt-space-48 pb-space-34">
      <nav className="flex items-center justify-between text-text-primary">
        <BackButton />
        <div className="flex">
          {actions.map(({ icon, label }) => (
            <button
              key={icon}
              type="button"
              aria-label={label}
              className="flex size-10 cursor-pointer items-center justify-center rounded-sm"
            >
              <Icon name={icon} />
            </button>
          ))}
        </div>
      </nav>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <article className="flex flex-col gap-space-12 rounded-xl bg-surface-card px-space-20 py-space-24">
          <div className="flex items-center gap-space-8">
            <span
              className={`flex h-6.5 items-center rounded-full px-space-8 text-caption-sm ${badgeColors[memo.label]}`}
            >
              {memo.category}
            </span>
            <span className="text-caption-sm text-text-muted">
              {memo.createdAt}
            </span>
          </div>
          <h1 className="text-heading-lg text-text-primary">{memo.title}</h1>
          <hr className="border-border-default" />
          {memo.body.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </article>
      </main>
      <Link
        href={`/memos/${memo.id}/edit`}
        className="flex h-14 w-full shrink-0 items-center justify-center rounded-md bg-color-primary px-space-24 text-button-md text-text-on-primary"
      >
        수정하기
      </Link>
    </div>
  );
}
