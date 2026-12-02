// 独立页面通用壳子：字体、目录滚动高亮与按需 KaTeX 公式渲染
import '@fontsource/vt323/latin-400.css';
import '@fontsource-variable/eb-garamond/index.css';
import '@fontsource-variable/eb-garamond/wght-italic.css';
import '../styles/page.css';

export function mountPageShell(): void {
  // 1. 滚动页面时自动高亮顶栏对应的章节锚点
  const navLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('.page-nav a[href^="#"]'),
  );
  const linkById = new Map<string, HTMLAnchorElement>();
  const sections: HTMLElement[] = [];

  for (const link of navLinks) {
    const id = link.getAttribute('href')?.slice(1);
    const section = id ? document.getElementById(id) : null;
    if (id && section) {
      linkById.set(id, link);
      sections.push(section);
    }
  }

  if (sections.length > 0 && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (!visible) return;
        for (const [id, link] of linkById) {
          const active = id === visible.target.id;
          link.classList.toggle('is-current', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      },
      { rootMargin: '-18% 0px -68% 0px' },
    );
    for (const section of sections) observer.observe(section);
  }

  // 2. 若页面 <body data-math="true">，按需动态引入本地 KaTeX 渲染数学公式
  if (document.body.dataset.math === 'true') {
    void import('./math').then(({ renderMath }) => renderMath(document.body));
  }
}