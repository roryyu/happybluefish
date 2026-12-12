import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "GB 3102.11-1993 数学符号 · 公式编辑器",
  description:
    "物理科学和技术中使用的数学符号（GB 3102.11-1993）符号库与公式编辑器：支持 LaTeX、Markdown 与 HTML 三种编辑方式。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function MathLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
