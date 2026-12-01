// 本地 KaTeX 自动公式渲染（仅在需要数学公式的独立页按需加载，不增加首页体积）
import 'katex/dist/katex.min.css';
import renderMathInElement from 'katex/contrib/auto-render';

export function renderMath(root: HTMLElement = document.body): void {
  renderMathInElement(root, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '\\[', right: '\\]', display: true },
      { left: '$', right: '$', display: false },
      { left: '\\(', right: '\\)', display: false },
    ],
    throwOnError: false, // 单个公式写错时仅标红源码，不阻塞整页渲染
  });
}