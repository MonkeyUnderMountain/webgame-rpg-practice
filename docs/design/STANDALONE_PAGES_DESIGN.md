# 独立页面架构与视觉设计（Standalone Pages Design）

> **当前进度**：**Phase 1（多页底座 + TUI 皮肤 + 本地 KaTeX）与 Phase 2（首站讨论班 `Seminars/Fall26/dynamics-on-projective-spaces.html` + 首页双向闭环）已完成验收**；Phase 3（Notes/Research 合集页、LaTeX 模板/作品专题页）留待后续按需扩充。

这份文档记录 [ROADMAP.md](../ROADMAP.md) 中 **「独立页面（Seminars / Notes 合集 / 专题页）」** 的落地架构与视觉规范：采用 **「Vite 原生多页（MPA）纯 HTML + 暗色石室复古终端 TUI 皮肤（`VT323` × `EB Garamond`）+ 按需本地 KaTeX 公式」**，让讨论班、长篇笔记与专题项目既有「Tianle Yang · The Study」的强视觉统一感，又具备秒开与直接分享的轻量阅读体验。

---

## 1. 核心设计原则

1. **视觉同源，阅读与公式优先**：
   - 独立页采用 **「暗色石室 × 复古终端 TUI」** 风格：沿用主站冷青蓝暗石色板、极淡 [`wall-tile.png`](../../public/art/study/tiles/wall-tile.png) 宽屏边纹，以及主页正文同款的 **`VT323`** 像素等宽体承担所有顶栏、按钮、标题与标签，配合 `1px` 双线 TUI 外框、四角青蓝 L 形角标与 `[...]` 反色指令按钮；
   - 长篇正文、报告标题、摘要与参考文献使用已内置的 **`EB Garamond Variable`**（含斜体），与 KaTeX 数学公式在视觉上浑然一体；
   - **统一暗色主题**：舍弃早期的石室/纸张手动切换以保持全站视觉纯粹并精简顶栏，仅在浏览器打印 / 另存 PDF 时通过 `@media print` 自动切为白纸黑字。
2. **资源彻底隔离（点开即读）**：
   - 独立页面作为独立 HTML 入口打包，**绝不加载** 首页 `1920×1080` 书房大图、像素热点掩膜、背景音乐或 `Pixelify Sans`；
   - 微信、邮件或学术主页外链点开任意讨论班 URL 均可秒开（实测独立页主脚本仅 `~1.5 kB gzip`），并拥有各自独立的 `<title>`、`meta description` 与 Open Graph 元数据。
3. **零重框架、手写友好、可平滑演进**：
   - 纯 HTML + 共享 CSS + 轻量 TypeScript 模块，保持项目零前端框架的简洁基线；
   - 未来若讨论班/专题页达到数十篇，可在不改动任何样式与页面脚本的前提下，直接在构建前叠加 Markdown/JSON 模板生成。
4. **站内双向闭环**：
   - 书房公告板（[`content/home/news.html`](../../content/home/news.html)）已直接站内链入首个讨论班页；
   - 每个独立页粘性顶栏左上角固定放置 **`[ ← Back to the Study ]`** 返回键，一步回到书房首页 `/`。

---

## 2. 技术架构：Vite 原生多页（MPA）与已落地文件

### 2.1 自动扫描多页入口（[`vite.config.mjs`](../../vite.config.mjs)）
- 选用 `.mjs`（与 [`scripts/export-study.mjs`](../../scripts/export-study.mjs) 一致）：直接调用 Node.js 内置 `node:fs` / `node:path`，无需安装 `@types/node`，也不受 [`tsconfig.json`](../../tsconfig.json) 仅包含 `src/` 的限制。
- 构建时递归扫描仓库下的独立 `.html` 入口（自动跳过 `content/`、`dist/`、`public/`、`artwork/`、`docs/`、`scripts/`、`src/`、`node_modules/` 与隐藏目录），统一注册到 `build.rollupOptions.input`。以后新增任意独立页 `.html`，**无需修改配置** 即可自动参与热更新与构建。

### 2.2 仓库目录与实际文件清单
```text
webgame-rpg-practice/
├── index.html                                         # 书房首页（主入口）
├── vite.config.mjs                                    # [已完成] MPA 自动扫描多页入口
├── Seminars/
│   └── Fall26/
│       └── dynamics-on-projective-spaces.html         # [已完成] 首站讨论班页（沿用原站大小写兼容旧外链）
├── notes/index.html                                   # [Phase 3] 笔记合集与分类筛选页
├── projects/noteformyself.html                        # [Phase 3] LaTeX 模板介绍/下载专题页
└── src/
    ├── styles/
    │   ├── tokens.css                                 # [已完成] 首页与独立页共享的基础色板与字体 Token
    │   └── page.css                                   # [已完成] 独立页暗色 TUI 皮肤、日程卡、KaTeX 与打印样式
    ├── pages/
    │   ├── pageShell.ts                               # [已完成] 通用壳子：字体加载、目录滚动高亮、按需 KaTeX
    │   ├── math.ts                                    # [已完成] 本地 KaTeX 自动渲染（katex@0.19.1）
    │   └── seminar.ts                                 # [已完成] 讨论班增强：NEXT TALK + 过往讲次折叠 + ?today= 调试
    └── style.css                                      # 书房首页专属样式（顶部 @import './styles/tokens.css'）
```

> **URL 大小写约定**：为 100% 兼容已在原站/邮件分享过的外部链接，讨论班沿用原站大小写路径 **`Seminars/Fall26/dynamics-on-projective-spaces.html`**（GitHub Pages / Linux 静态托管区分大小写）。

---

## 3. 共享设计系统（暗色石室 × 复古终端 TUI）

### 3.1 字体分工（零新字体依赖）
| 用途 | 字体 | 来源包 | 说明 |
| --- | --- | --- | --- |
| 顶栏、指令按钮、`h1`/`h2`/`h3`、面包屑、周次/日期/徽章 | `VT323`（`var(--font-body)`） | `@fontsource/vt323` | 与书房正文像素字体同源，统一 `font-weight: 400` 避免浏览器伪加粗发糊；独立页不再引入 `pixelify-sans` |
| 长篇正文、报告题目、摘要、参考文献 | `EB Garamond Variable`（`var(--font-prose)`） | `@fontsource-variable/eb-garamond`（含 `wght-italic.css`） | 经典学术衬线体，与 KaTeX 数学公式视觉自然融合 |

### 3.2 TUI 边框与组件语言（[`src/styles/page.css`](../../src/styles/page.css)）
- **背景氛围**：`#080c12` 暗底 + `body::before` 极淡（`opacity: 0.14`）`wall-tile.png` 像素石墙底纹，宽屏两侧透出石塔空间感。
- **主阅读板（`.page-sheet`）**：`max-width: 880px`，`1px` 外框 + `outline-offset: 4px` 形成经典 TUI 双线框，并用纯 CSS `background-image` 在四角绘制亮青蓝 `14×2` L 形定位角标（零额外 HTML）。
- **指令按钮（`.back-link` / `.pixel-btn`）**：`1px` 细框 + 伪元素 `[` `]` 方括号包裹，悬停整块反色高亮为 `--page-accent-bright` 底 + 深色字。
- **提示符与分割线**：Kicker 前带 `$ `，章节标题 `h2` 前带 `> // `，区块之间统一采用 `1px dashed` 终端虚线分割。
- **信息网格（`.info-grid`）与日程卡（`.talk-card`）**：`1px` 细格 + 四角/右角亮青蓝 L 标 + 左侧状态竖条；周次用 `[Week 05]` 终端方括号；下一场报告自动挂上带闪烁光标的 `● NEXT TALK_` 徽章（遵循 `prefers-reduced-motion: reduce`）。
- **打印友好（`@media print`）**：打印或存 PDF 时自动切回白底黑字、隐藏顶栏与按钮、清除双线外框与装饰角标。

---

## 4. 三类独立页面蓝图

### 4.1 类型 A · 讨论班主页（`Seminars`，已完成标杆模板）
以 [`Seminars/Fall26/dynamics-on-projective-spaces.html`](../../Seminars/Fall26/dynamics-on-projective-spaces.html) 为模板：
1. **粘性顶栏**：`[ ← Back to the Study ]` + 面包屑 + 页内锚点导航（`pageShell.ts` 用 `IntersectionObserver` 随滚动高亮当前章节）。
2. **Hero 信息卡**：`$ READING SEMINAR · FALL 2026` + 主标题 + `#Topic` 标签 + 2×2 `Time / Venue / Organizer / Contact` 信息网格。
3. **智能日程表（[`src/pages/seminar.ts`](../../src/pages/seminar.ts)）**：
   - 每周用 `<article class="talk-card" data-date="YYYY-MM-DD">` 书写，摘要用原生 `<details class="talk-abstract">` 折叠，有讲义时附 `<div class="talk-actions"><a class="pixel-btn" href="...">Notes PDF</a></div>`；
   - 自动比对**本地日期**（避免 UTC 跨天误差），将过往讲次标暗（`.is-past`）、给最近一场未取消报告高亮并挂上 `NEXT TALK`、在存在过往讲次时显示 **`[ Hide past talks (N) ]`** 一键折展按钮；
   - 支持 URL 调试参数 **`?today=2026-11-05`**，随时模拟任意日期验收高亮与折叠效果。
4. **Overview / Prerequisites / References**：规范的学术排版与数学公式支持。

### 4.2 类型 B · 笔记与论文合集页（`Notes` / `Research`，Phase 3）
首页书柜/黑板弹窗保留精选，底部提供 `View full archive →` 链入独立合集页：
- 复用 `pageShell.ts` 与 `page.css`，在每条 `<article data-tags="...">` 上叠加十几行零依赖标签筛选芯片与 `?tag=` 参数分享。

### 4.3 类型 C · 工具与兴趣专题页（`Side quests` / `Projects`，Phase 3）
承接 [`content/home/quests.html`](../../content/home/quests.html) 中的外部单页（如 `noteformyself` LaTeX 模板介绍/下载页、中短篇作品阅读页）：
- 模板页采用紧凑 Hero + `[ Example PDF ] [ GitHub ] [ Download ZIP ]` 操作条 + 代码块展示；
- 作品阅读页收窄阅读行宽至 `65ch`，突出 `EB Garamond` 沉浸排版。

---

## 5. 本地 KaTeX 数学公式方案（[`src/pages/math.ts`](../../src/pages/math.ts)）

- 依赖 `katex@0.19.1`（已自带原生 TypeScript 类型声明，无需 `@types/katex`）。
- 页面只需在 `<body>` 标注 `data-math="true"`，`pageShell.ts` 会动态 `import('./math')` 渲染行内 `$...$` / `\(...\)` 与块级 `$$...$$` / `\[...\]` 公式。
- **首页零体积影响**：[`src/main.ts`](../../src/main.ts) 完全不引入 `math.ts`，首页 JS/CSS 打包结果不受任何影响。
- **零外部 CDN**：KaTeX 数学字体随 Vite 打包输出到本地 `dist/assets/`，国内校园网环境秒开且不依赖外链；块级 `.katex-display` 自动支持横向滚动，防止长公式撑破手机屏幕。

---

## 6. 实施进度

- [x] **Phase 1 · 多页底座与 TUI 皮肤**：`vite.config.mjs` 自动扫描、`src/styles/tokens.css` 抽离、`src/styles/page.css` 暗色 TUI 皮肤、`src/pages/pageShell.ts` 与 `src/pages/math.ts` 本地 KaTeX。
- [x] **Phase 2 · 首站讨论班落地与双向闭环**：[`Seminars/Fall26/dynamics-on-projective-spaces.html`](../../Seminars/Fall26/dynamics-on-projective-spaces.html)、[`src/pages/seminar.ts`](../../src/pages/seminar.ts)，以及 [`content/home/news.html`](../../content/home/news.html) 站内链接闭环。
- [ ] **Phase 3 · 扩展合集页与专题页（按需推进）**：补齐 `Notes` / `Research` 合集页（带标签筛选）与 `noteformyself` 模板 / 中短篇作品独立页。
