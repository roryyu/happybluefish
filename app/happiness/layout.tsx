import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "幸福人生的三大要素 · 幸福课笔记",
  description: "整理自 Arthur Brooks 幸福课：享受感、满足感、意义感。",
};

export default function HappinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
