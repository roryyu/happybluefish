import { readFileSync } from 'fs';
import path from 'path';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'JEPA｜从看懂动作到预判后果',
  description: 'Joint Embedding Predictive Architecture 动画演示',
};

export default function JepaPage() {
  const htmlPath = path.join(process.cwd(), 'public', 'jepa.html');
  const fullHtml = readFileSync(htmlPath, 'utf-8');

  const styleMatch = fullHtml.match(/<style>([\s\S]*?)<\/style>/);
  const styleContent = styleMatch ? styleMatch[1] : '';

  const bodyMatch = fullHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/);
  const bodyContent = bodyMatch ? bodyMatch[1] : '';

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
