import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "社会化成熟度量表 · 成人自评版",
  description:
    "《社会化成熟度量表》（Vineland Social Maturity Scale）成人自评改编版：40 道题、8 个维度，生成百分制社会成熟度得分、八维雷达图与画像报告。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f4f5",
};

export default function VinelandLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}