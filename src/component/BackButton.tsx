"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

export function BackButton({ href = "/" }: { href?: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      aria-label="뒤로가기"
      className="flex size-10 items-center justify-center rounded-sm"
      onClick={(event) => {
        // 새 탭에서 바로 연 경우에는 이전 화면이 없으므로 href로 간다.
        if (window.history.length <= 1) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        router.back();
      }}
    >
      <Icon name="chevron-left" />
    </Link>
  );
}
