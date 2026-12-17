"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { BackButton } from "./BackButton";
import { Chip } from "./Chip";
import { categories, type Memo, type MemoLabel } from "@/data/memos";
import { bodyToNodes, serializeBody } from "@/data/memoBody";
import { saveMemo, updateMemo } from "@/data/memoStore";

const colors: { label: MemoLabel; name: string; className: string }[] = [
  { label: "blue", name: "파랑", className: "bg-label-blue" },
  { label: "green", name: "초록", className: "bg-label-green" },
  { label: "orange", name: "주황", className: "bg-label-orange" },
  { label: "pink", name: "분홍", className: "bg-label-pink" },
];

const writableCategories = categories.filter(
  (c): c is Memo["category"] => c !== "전체",
);

type Format = "bold" | "h2" | "h3" | "list";

const formats: { format: Format; label: string }[] = [
  { format: "bold", label: "B" },
  { format: "h2", label: "제목" },
  { format: "h3", label: "소제목" },
  { format: "list", label: "목록" },
];

const bodyStyles = [
  "min-h-40 px-space-20 py-space-16 text-body-md text-text-secondary outline-none",
  // 브라우저가 목록을 <p> 안에 감싸기도 해서, 직계 자식이 아니어도 간격을 준다.
  "[&_:is(h2,h3,p,ul)+:is(h2,h3,p,ul)]:mt-space-8",
  "[&_h2]:text-title-lg [&_h2]:text-text-primary",
  "[&_h3]:text-title-md [&_h3]:text-text-primary",
  "[&_b]:font-bold [&_b]:text-text-primary [&_strong]:font-bold [&_strong]:text-text-primary",
  "[&_li]:relative [&_li]:pl-3.5 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:content-['•']",
  "[&_li+li]:mt-space-4",
  // 브라우저가 서식을 바꾸며 끼워 넣는 글자색, 굵기가 토큰 스타일을 덮지 않게 한다.
  "[&_font]:text-inherit [&_:is(h2,h3)_*]:font-bold!",
].join(" ");

/** memo를 주면 그 메모를 수정하고, 없으면 새 메모를 쓴다. */
export function MemoWrite({ memo }: { memo?: Memo }) {
  const router = useRouter();
  const [initial] = useState(memo);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const titleInput = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<Memo["category"]>(
    initial?.category ?? "업무",
  );
  const [color, setColor] = useState<MemoLabel>(
    initial?.label ?? "blue",
  );
  const [active, setActive] = useState<Format[]>([]);
  const [empty, setEmpty] = useState(!initial);
  const editor = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (initial) editor.current?.replaceChildren(...bodyToNodes(initial.body));
  }, [initial]);

  const currentBlock = useCallback(() => {
    const node = window.getSelection()?.anchorNode;
    const root = editor.current;
    if (!node || !root || !root.contains(node)) return null;
    const element = node instanceof Element ? node : node.parentElement;
    const block = element?.closest("h2, h3, li");
    return block && root.contains(block) ? block.tagName.toLowerCase() : "p";
  }, []);

  const syncActive = useCallback(() => {
    const block = currentBlock();
    if (!block) return setActive([]);
    const next: Format[] = [];
    if (block === "h2" || block === "h3") next.push(block);
    else {
      if (block === "li") next.push("list");
      if (document.queryCommandState("bold")) next.push("bold");
    }
    setActive(next);
  }, [currentBlock]);

  useEffect(() => {
    document.addEventListener("selectionchange", syncActive);
    return () => document.removeEventListener("selectionchange", syncActive);
  }, [syncActive]);

  function syncEmpty() {
    const root = editor.current;
    if (!root) return;
    setEmpty(!root.textContent && !root.querySelector("h2, h3, li"));
  }

  function apply(format: Format) {
    const root = editor.current;
    if (!root) return;
    if (!root.contains(window.getSelection()?.anchorNode ?? null)) root.focus();
    const block = currentBlock();
    if (format === "bold") {
      document.execCommand("bold");
    } else if (format === "list") {
      if (block === "h2" || block === "h3")
        document.execCommand("formatBlock", false, "p");
      document.execCommand("insertUnorderedList");
    } else {
      if (block === "li") document.execCommand("insertUnorderedList");
      document.execCommand("formatBlock", false, block === format ? "p" : format);
    }
    syncEmpty();
    syncActive();
  }

  async function save() {
    const root = editor.current;
    if (!root || saving) return;
    if (!title.trim()) {
      titleInput.current?.focus();
      return;
    }
    const values = {
      title: title.trim(),
      category,
      label: color,
      body: serializeBody(root),
    };
    let id: string;
    setSaving(true);
    setFailed(false);
    try {
      if (initial) {
        await updateMemo(initial, values);
        // 상세 화면에서 들어왔으므로 그리로 돌아간다. 주소로 바로 연 경우만 교체한다.
        if (window.history.length > 1) router.back();
        else router.replace(`/memos/${initial.id}`);
        return;
      }
      id = await saveMemo(values);
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    } finally {
      setSaving(false);
    }
    // 이 화면은 이동 후에도 상태가 남으므로, 다음 새 메모를 위해 비운다.
    setTitle("");
    setCategory("업무");
    setColor("blue");
    setFailed(false);
    root.replaceChildren();
    setEmpty(true);
    setActive([]);
    router.replace(`/memos/${id}`);
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col gap-space-16 px-space-16 pt-space-48 pb-space-34">
      <nav className="flex items-center justify-between text-text-primary">
        <BackButton href={initial ? `/memos/${initial.id}` : "/"} />
        <span role="status" className="text-caption-sm text-text-muted">
          {failed ? "저장하지 못했어요" : "자동 저장됨"}
        </span>
      </nav>
      <main className="flex min-h-0 flex-1 flex-col gap-space-12 overflow-y-auto">
        <label className="flex flex-col gap-space-4 rounded-lg bg-surface-card px-space-20 py-space-16 ring-2 ring-transparent ring-inset focus-within:ring-color-primary">
          <span className="text-caption-sm text-text-muted">제목</span>
          <input
            ref={titleInput}
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="제목을 입력하세요"
            className="w-full text-title-md text-text-primary outline-none placeholder:text-text-muted"
          />
        </label>
        <div className="flex flex-col gap-space-12 px-space-8 py-space-4">
          <div role="group" aria-label="분류" className="flex items-center gap-space-8">
            <span className="text-caption-sm text-text-muted">분류</span>
            {writableCategories.map((c) => (
              <Chip
                key={c}
                label={c}
                selected={c === category}
                onClick={() => setCategory(c)}
              />
            ))}
          </div>
          <div role="group" aria-label="색" className="flex items-center gap-space-8">
            <span className="text-caption-sm text-text-muted">색</span>
            {colors.map(({ label, name, className }) => (
              <button
                key={label}
                type="button"
                aria-label={name}
                aria-pressed={label === color}
                onClick={() => setColor(label)}
                className={`flex size-8 cursor-pointer items-center justify-center rounded-full border-2 ${
                  label === color ? "border-color-primary" : "border-transparent"
                }`}
              >
                <span className={`size-5.5 rounded-full ${className}`} />
              </button>
            ))}
          </div>
        </div>
        <div className="shrink-0 rounded-lg border-2 border-transparent bg-surface-card focus-within:border-color-primary">
          <div role="toolbar" aria-label="서식" className="flex h-13 items-center gap-space-4 px-space-12">
            {formats.map(({ format, label }) => (
              <button
                key={format}
                type="button"
                aria-pressed={active.includes(format)}
                // 버튼을 눌러도 본문에서 고른 글자가 풀리지 않게 한다.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => apply(format)}
                className={`flex h-9 cursor-pointer items-center justify-center rounded-sm px-space-12 text-label-md ${
                  active.includes(format)
                    ? "bg-label-blue-soft text-color-primary"
                    : "text-text-secondary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="h-px bg-border-default" />
          <div className="relative">
            {empty && (
              <p aria-hidden className="pointer-events-none absolute top-space-16 left-space-20 text-body-md text-text-muted">
                내용을 입력하세요
              </p>
            )}
            <div
              ref={editor}
              role="textbox"
              aria-multiline
              aria-label="본문"
              contentEditable
              suppressContentEditableWarning
              className={bodyStyles}
              onFocus={() =>
                document.execCommand("defaultParagraphSeparator", false, "p")
              }
              onInput={() => {
                syncEmpty();
                syncActive();
              }}
              onPaste={(event) => {
                event.preventDefault();
                document.execCommand(
                  "insertText",
                  false,
                  event.clipboardData.getData("text/plain"),
                );
              }}
            />
          </div>
        </div>
      </main>
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="flex h-14 w-full shrink-0 cursor-pointer items-center justify-center rounded-md bg-color-primary px-space-24 text-button-md text-text-on-primary disabled:cursor-default disabled:opacity-50"
      >
        저장하기
      </button>
    </div>
  );
}
