import Link from "next/link";
import { Icon } from "./Icon";

type CardHeaderProps = {
  title: string;
  pin?: boolean;
  action?: boolean;
};

export function CardHeader({ title, pin, action }: CardHeaderProps) {
  return (
    <div className="flex h-10 items-center gap-space-4 pt-space-12 pr-space-16 pb-space-4 pl-space-20">
      {pin && (
        <span className="text-color-primary">
          <Icon name="pin" />
        </span>
      )}
      <h2 className="min-w-0 flex-1 text-label-md">{title}</h2>
      {action && (
        <Link
          href="/memos"
          className="flex shrink-0 items-center gap-space-4 text-caption-md text-text-muted"
        >
          전체 보기
          <Icon name="chevron-right" />
        </Link>
      )}
    </div>
  );
}
