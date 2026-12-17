import { reloadMemos } from "@/data/memoStore";

export function LoadError() {
  return (
    <div role="alert" className="flex flex-col items-center gap-space-16 py-space-48">
      <p className="text-body-md text-text-muted">메모를 불러오지 못했어요</p>
      <button
        type="button"
        onClick={() => void reloadMemos()}
        className="flex h-13 cursor-pointer items-center justify-center rounded-md bg-surface-card px-space-24 text-label-md text-color-primary"
      >
        다시 시도
      </button>
    </div>
  );
}
