import { readFileSync } from 'fs';
import path from 'path';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '十大经典机器学习算法 · 动画笔记',
  description: '10 大经典机器学习算法的动画演示笔记',
};

export default function MLAlgorithmsPage() {
  const htmlPath = path.join(process.cwd(), 'public', 'ml.html');
  const fullHtml = readFileSync(htmlPath, 'utf-8');

  // 提取 style 内容
  const styleMatch = fullHtml.match(/<style>([\s\S]*?)<\/style>/);
  const styleContent = styleMatch ? styleMatch[1] : '';

  // 提取 body 内容
  const bodyMatch = fullHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/);
  const bodyContent = bodyMatch ? bodyMatch[1] : '';

  // 提取 script 内容
  const scriptMatch = fullHtml.match(/<script>([\s\S]*?)<\/script>/);
  const scriptContent = scriptMatch ? scriptMatch[1] : '';

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: styleContent }} />
      <div dangerouslySetInnerHTML={{ __html: bodyContent }} />
      <script dangerouslySetInnerHTML={{ __html: scriptContent }} />
    </>
  );
}
