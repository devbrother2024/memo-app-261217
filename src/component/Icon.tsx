// Figma에서 받은 SVG를 mask로 써서, 아이콘 색이 글자색(currentColor)을 따르게 한다.
const icons = {
  "chevron-down": "size-4",
  "chevron-left": "size-6",
  "chevron-right": "size-4",
  more: "size-6",
  note: "size-5.5",
  pin: "size-4",
  "pin-24": "size-6",
  plus: "size-5",
  search: "size-5",
  share: "size-6",
};

export function Icon({ name }: { name: keyof typeof icons }) {
  const url = `url(/icons/${name}.svg)`;
  return (
    <span
      aria-hidden
      className={`block shrink-0 bg-current mask-center mask-no-repeat ${icons[name]}`}
      style={{ maskImage: url, WebkitMaskImage: url }}
    />
  );
}
