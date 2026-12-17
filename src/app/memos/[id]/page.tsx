import { Suspense } from "react";
import { SavedMemoDetail } from "@/component/SavedMemoDetail";

export default function MemoPage({ params }: PageProps<"/memos/[id]">) {
  return (
    <Suspense>
      {params.then(({ id }) => (
        <SavedMemoDetail id={id} />
      ))}
    </Suspense>
  );
}
