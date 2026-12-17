import { Suspense } from "react";
import type { Metadata } from "next";
import { MemoEdit } from "@/component/MemoEdit";

export const metadata: Metadata = { title: "메모 수정" };

export default function EditMemoPage({
  params,
}: PageProps<"/memos/[id]/edit">) {
  return (
    <Suspense>{params.then(({ id }) => <MemoEdit id={id} />)}</Suspense>
  );
}
