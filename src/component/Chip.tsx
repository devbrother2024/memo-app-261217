type ChipProps = {
  label: string;
  selected: boolean;
  onClick: () => void;
};

export function Chip({ label, selected, onClick }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex h-9 shrink-0 cursor-pointer items-center rounded-full px-space-16 text-label-md ${
        selected
          ? "bg-color-primary text-text-on-primary"
          : "bg-surface-card text-text-secondary"
      }`}
    >
      {label}
    </button>
  );
}
