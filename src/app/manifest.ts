import type { MetadataRoute } from "next";

// manifest에서는 CSS 변수를 읽을 수 없어서 디자인 토큰의 Light 값을 쓴다.
export default function manifest(): MetadataRoute.Manifest {
  const icons = [192, 512].flatMap((size) =>
    (["any", "maskable"] as const).map((purpose) => ({
      src: `/icons/app-icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose,
    })),
  );
  return {
    id: "/",
    name: "메모",
    short_name: "메모",
    description: "메모 앱",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F2F4F6", // surface/page
    theme_color: "#F2F4F6", // surface/page
    icons,
  };
}
