/**
 * GB 3102.11-1993 数学符号 · 公式编辑器
 *
 * 编辑器本体是独立的静态页面（public/gb3102/），这里只做全屏承载，
 * 避免和站点其它页面的样式、布局互相影响。
 */
export default function MathEditorPage() {
  return (
    <iframe
      src="/gb3102/index.html"
      title="GB 3102.11-1993 数学符号 · 公式编辑器"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100%",
        height: "100%",
        border: 0,
        display: "block",
      }}
    />
  );
}
