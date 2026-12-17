// 메모를 Supabase에서 읽고 쓴다.
import { useEffect, useSyncExternalStore } from "react";
import { getSupabase } from "@/lib/supabase";
import type { Inline, Memo, MemoBlock, MemoLabel } from "./memos";

type Row = {
  id: string;
  title: string;
  preview: string;
  category: Memo["category"];
  label: MemoLabel;
  body: MemoBlock[];
  pinned: boolean;
  created_at: string;
};

const COLUMNS = "id, title, preview, category, label, body, pinned, created_at";

type MemoValues = Pick<Row, "title" | "category" | "label" | "body">;

function relativeDate(date: Date): string {
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
  if (days === 0) return "오늘";
  if (days === 1) return "어제";
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

const inlineText = (content: Inline[]) =>
  content.map((part) => (typeof part === "string" ? part : part.bold)).join("");

function previewOf(body: MemoBlock[]): string {
  for (const block of body) {
    if (block.type === "p") return inlineText(block.content);
    if (block.type === "list") return block.items.map(inlineText).join(", ");
  }
  return body[0] && "text" in body[0] ? body[0].text : "내용 없음";
}

// jsonb는 객체의 키 순서를 보존하지 않으므로, 순서와 무관하게 비교한다.
function sameBody(a: MemoBlock[], b: MemoBlock[]): boolean {
  const canonical = (body: MemoBlock[]) =>
    JSON.stringify(body, (_key, value: unknown) =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).sort(([x], [y]) => (x < y ? -1 : 1)))
        : value,
    );
  return canonical(a) === canonical(b);
}

function toMemo(row: Row): Memo {
  const date = new Date(row.created_at);
  const time = date.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
  return {
    id: row.id,
    title: row.title,
    preview: row.preview,
    category: row.category,
    label: row.label,
    body: row.body,
    pinned: row.pinned,
    savedAt: date.getTime(),
    date: relativeDate(date),
    createdAt: `${date.getMonth() + 1}월 ${date.getDate()}일 ${time}`,
  };
}

export type MemosState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; memos: Memo[]; fetching: boolean };

const loading: MemosState = { status: "loading" };
let state: MemosState = loading;
const listeners = new Set<() => void>();

function setState(next: MemosState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// 늦게 도착한 이전 조회 결과가 새 결과나 방금 저장한 메모를 덮지 않게 한다.
let generation = 0;

export async function reloadMemos() {
  const current = ++generation;
  setState(state.status === "ready" ? { ...state, fetching: true } : loading);
  await migrateLocalMemos();
  const { data, error } = await getSupabase()
    .from("memos")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .overrideTypes<Row[], { merge: false }>();
  if (current !== generation) return;
  if (error) {
    console.error(error);
    // 이미 보여 주던 목록이 있으면 그대로 둔다.
    setState(state.status === "ready" ? { ...state, fetching: false } : { status: "error" });
    return;
  }
  setState({ status: "ready", memos: data.map(toMemo), fetching: false });
}

/** 모든 메모 (최신순). 화면에 들어올 때와 창으로 돌아올 때 다시 읽는다. */
export function useMemos(): MemosState {
  useEffect(() => {
    const reload = () => void reloadMemos();
    reload();
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, []);
  return useSyncExternalStore(subscribe, () => state, () => loading);
}

function put(row: Row) {
  generation++;
  if (state.status !== "ready") return;
  const memo = toMemo(row);
  const others = state.memos.filter((m) => m.id !== memo.id);
  setState({
    status: "ready",
    memos: [...others, memo].sort((a, b) => b.savedAt - a.savedAt),
    fetching: false,
  });
}

/** 저장에 실패하면 예외를 던진다. */
export async function saveMemo(values: MemoValues): Promise<string> {
  const { data, error } = await getSupabase()
    .from("memos")
    .insert({ ...values, preview: previewOf(values.body) })
    .select(COLUMNS)
    .single<Row>();
  if (error) throw error;
  put(data);
  return data.id;
}

/** 작성 시각은 그대로 두고 내용만 바꾼다. 실패하면 예외를 던진다. */
export async function updateMemo(memo: Memo, values: MemoValues) {
  // 본문을 고치지 않았다면 미리보기 문구도 그대로 둔다.
  const preview = sameBody(memo.body, values.body) ? memo.preview : previewOf(values.body);
  const { data, error } = await getSupabase()
    .from("memos")
    .update({ ...values, preview })
    .eq("id", memo.id)
    .select(COLUMNS)
    .single<Row>();
  if (error) throw error;
  put(data);
}

// Supabase로 옮기기 전에 이 브라우저의 localStorage에 저장한 메모를 한 번만 올린다.
// 원본은 지우지 않는다.
const LOCAL_KEY = "memo:saved-memos";
const MIGRATED_KEY = "memo:migrated-to-supabase";

type LocalMemo = MemoValues & { id: string; savedAt: number };

let migration: Promise<void> | null = null;

function migrateLocalMemos(): Promise<void> {
  migration ??= uploadLocalMemos().catch((error: unknown) => {
    // 완료 표시를 남기지 않았으므로 다음 조회 때 다시 시도한다.
    console.error(error);
    migration = null;
  });
  return migration;
}

async function uploadLocalMemos() {
  if (window.localStorage.getItem(MIGRATED_KEY)) return;
  const raw = window.localStorage.getItem(LOCAL_KEY);
  if (!raw) return;
  const stored: unknown = JSON.parse(raw);
  if (!Array.isArray(stored)) throw new Error(`${LOCAL_KEY} is not an array`);

  const written: LocalMemo[] = [];
  for (const local of stored as LocalMemo[]) {
    if (local.id.startsWith("m-")) {
      written.push(local);
      continue;
    }
    // 예시 메모의 수정본. DB에서 아직 아무도 고치지 않은 행에만 반영한다.
    const { data: row, error } = await getSupabase()
      .from("memos")
      .select("preview, body, created_at, updated_at")
      .eq("id", local.id)
      .maybeSingle<Pick<Row, "preview" | "body" | "created_at"> & { updated_at: string }>();
    if (error) throw error;
    if (!row || row.created_at !== row.updated_at) continue;
    const { title, category, label, body } = local;
    const { error: updateError } = await getSupabase()
      .from("memos")
      .update({
        title,
        category,
        label,
        body,
        preview: sameBody(row.body, body) ? row.preview : previewOf(body),
      })
      .eq("id", local.id)
      .eq("updated_at", row.updated_at);
    if (updateError) throw updateError;
  }

  if (written.length) {
    const { error } = await getSupabase().from("memos").upsert(
      written.map(({ id, title, category, label, body, savedAt }) => ({
        id,
        title,
        category,
        label,
        body,
        preview: previewOf(body),
        created_at: new Date(savedAt).toISOString(),
        updated_at: new Date(savedAt).toISOString(),
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw error;
  }

  window.localStorage.setItem(MIGRATED_KEY, new Date().toISOString());
}
