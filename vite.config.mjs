import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

// 这些目录里的 HTML 不是独立网页入口（如 content/home/ 只是首页弹窗片段）
const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'public',
  'content',
  'artwork',
  'docs',
  'scripts',
  'src',
  '.git',
]);

// 递归扫描项目下的所有独立 .html 页面，自动注册为 Vite 多页入口
function collectHtmlEntries(dir, entries = {}) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.isDirectory()) {
      if (item.name.startsWith('.') || IGNORED_DIRS.has(item.name)) continue;
      collectHtmlEntries(path.join(dir, item.name), entries);
    } else if (item.isFile() && item.name.endsWith('.html')) {
      const fullPath = path.join(dir, item.name);
      // 统一把 Windows 反斜杠转成 /，并去掉 .html 作为入口名
      const key = path.relative(ROOT, fullPath).replaceAll('\\', '/').replace(/\.html$/, '');
      entries[key] = fullPath;
    }
  }
  return entries;
}

export default defineConfig({
  build: {
    rollupOptions: {
      input: collectHtmlEntries(ROOT),
    },
  },
});