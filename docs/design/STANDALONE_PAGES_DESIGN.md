# 独立页面架构与视觉设计（Standalone Pages Design）

这份文档细化 [ROADMAP.md](../ROADMAP.md) 中的 **「独立页面（如 Seminars / Notes 合集 / 专题页）」** 需求，确定采用 **「Vite 原生多页（MPA）纯 HTML + 像素壳 × 学术正文双主题 + 本地 KaTeX 数学公式」** 方案，让讨论班、长篇笔记与专题项目既有「Tianle Yang · The Study」的统一辨识度，又具备长文阅读与直接分享的轻量体验。

---

## 1. 核心设计原则

1. **视觉同源，阅读优先**：
   - 页面框架（顶栏、标题、徽章、卡片边框、按钮、周次标号）严格沿用主站冷青蓝石塔色板、`--px` 像素语言与 `Pixelify Sans` + `VT323`；
   - 长篇正文、摘要、参考文献与数学公式改用清晰耐读的学术衬线字体（`EB Garamond`，已内置在 `package.json`），并提供 **「暗色石室 / 亮色纸张」** 一键切换，避免长阅读疲劳。
2. **资源彻底隔离（点开即读）**：
   - 独立页面作为独立 HTML 入口构建，**绝不加载** 首页 `1920×1080` 书房大图、像素热点掩膜或背景音乐；
   - 微信、邮件或学术主页外链点开任意讨论班 URL 均可秒开，并拥有各自独立的 `<title>`、`meta description` 与分享元数据。
3. **零重框架、手写友好、可平滑演进**：
   - 纯 HTML + 共享 CSS + 极轻 TypeScript 模块，保持项目零前端框架的简洁基线；
   - 样式与脚本彻底抽离到公共模块：当下按原生多页 HTML 起步最直白好改，未来若讨论班/专题页达到数十篇，可零重构地在构建前叠加 Markdown/JSON 模板生成。
4. **站内双向闭环**：
   - 书房首页的公告板（`News` / `Seminars` 便签）、书柜（`Notes`）、黑板（`Research`）与纸箱（`Side quests`）均可直接链入对应独立页；
   - 每个独立页顶栏左上角固定放置 **`← Back to the Study`** 像素返回键，随时一步回到书房。

---

## 2. 技术架构：Vite 原生多页（MPA）与路径规范

### 2.1 自动扫描多页入口（`vite.config.mjs`）
当前项目处于 Vite 零配置状态（默认仅打包根目录 `index.html`）。引入独立页面时，只需在项目根目录新增一份约 25 行的 `vite.config.mjs`：

- 选用 `.mjs` 而非 `.ts`（与 [`scripts/export-study.mjs`](../../scripts/export-study.mjs) 一致）：直接调用 Node.js 内置 `node:fs` / `node:path`，无需额外安装 `@types/node`，也不受 [`tsconfig.json`](../../tsconfig.json) 仅包含 `src/` 的约束。
- 构建时自动递归扫描项目下的独立页面 `.html` 入口（**显式排除** `content/`、`dist/`、`node_modules/`、`public/`、`artwork/`），统一注册到 `build.rollupOptions.input`。以后新增一个讨论班或专题页面，只要按约定目录新建 `.html`，**无需手改配置** 即可自动参与开发热更新与生产打包。

### 2.2 目录规划与原站 URL 兼容
```text
webgame-rpg-practice/
├── index.html                                         # 书房首页（主入口，不变）
├── vite.config.mjs                                    # MPA 自动扫描入口配置（待建）
├── Seminars/                                          # （或统一小写 seminars/，见下方大小写说明）
│   └── Fall26/
│       └── dynamics-on-projective-spaces.html         # 首个标杆讨论班独立页
├── notes/
│   └── index.html                                     # 笔记合集与分类筛选页（阶段 3）
├── projects/
│   └── noteformyself.html                             # LaTeX 模板介绍/下载专题页（阶段 3）
└── src/
    ├── styles/
    │   ├── tokens.css                                 # 首页与独立页共享的基础色板与字体变量
    │   └── page.css                                   # 独立页专属排版、顶栏、卡片、双主题与打印样式
    ├── pages/
    │   ├── pageShell.ts                               # 独立页通用壳子：主题切换、吸顶目录高亮
    │   ├── math.ts                                    # 按需引入的本地 KaTeX 自动公式渲染
    │   └── seminar.ts                                 # 讨论班专用增强：自动 NEXT TALK + 折叠过往讲次
    └── style.css                                      # 书房首页专属样式（顶部 @import './styles/tokens.css'）
```

> **重要提醒 · 路径大小写与旧链接兼容**  
> GitHub Pages 与 Linux 静态托管对 URL 路径**区分大小写**。原站 [`content/home/news.html`](../../content/home/news.html) 引用的外部链接为 `/Seminars/Fall26/dynamics-on-projective-spaces.html`（大写 `Seminars/Fall26`）。落地 Phase 2 前需二选一：
> - **方案 A（无缝继承旧外链）**：目录沿用 `Seminars/Fall26/dynamics-on-projective-spaces.html`，替换域名后已发出的邮件/主页链接 100% 不失效；
> - **方案 B（全站统一小写）**：目录改用 `seminars/fall26/dynamics-on-projective-spaces.html`，若旧链接已对外传播，则在旧路径留一份极简 `<meta http-equiv="refresh">` 跳转页。

---

## 3. 共享设计系统与双主题阅读模式

### 3.1 样式拆分与字体分工
- **变量下沉**：将 [`src/style.css`](../../src/style.css) 顶部的核心视觉 Token 抽入 `src/styles/tokens.css`，由书房首页与独立页共同导入，确保改一次主色全站同步。
- **字体层级（全部复用 [`package.json`](../../package.json) 已有依赖，零额外字体包）**：

| 用途 | 字体 | 来源包 | 说明 |
| --- | --- | --- | --- |
| 顶栏、大标题、区块标题、按钮、标签 | `Pixelify Sans` | `@fontsource/pixelify-sans` | 确立书房像素 RPG 家族感 |
| Kicker、面包屑、周次 `Week 01`、日期/状态徽章 | `VT323` | `@fontsource/vt323` | 紧凑清晰的等宽像素信息铭牌 |
| 长篇正文、报告摘要、参考文献 | `EB Garamond` | `@fontsource-variable/eb-garamond` | 经典学术衬线体，与 KaTeX 数学公式视觉浑然一体 |
| 密集日程元信息 / 筛选芯片 *(可选)* | `Space Grotesk` | `@fontsource-variable/space-grotesk` | 若实测 `VT323` 显示长日期/地名偏窄，可用其承接表格副标题 |

> 随着独立页正式启用 `EB Garamond`（及可选 `Space Grotesk`），阶段三的字体依赖清理只需考虑移除未使用的 `@fontsource/cinzel`。

### 3.2 暗色石室（默认）vs 亮色纸张（一键切换）
独立页默认进入与书房完全衔接的 **暗色石室（Stone）** 主题，顶栏右侧提供像素按钮一键切换 **亮色纸张（Paper）** 模式（适合白天久读或对着屏幕记笔记）：

| Token | 暗色石室 `data-theme="stone"`（默认） | 亮色纸张 `data-theme="paper"` | 用途 |
| --- | --- | --- | --- |
| `--page-bg` | `#080c12` + 压暗 85% 的 [`wall-tile.png`](../../public/art/study/tiles/wall-tile.png) 边缘底纹 | `#efe9dc`（暖羊皮纸外底，无暗石纹） | 宽屏左右留白氛围 |
| `--page-surface` | `#0e1520`（实色深青黑阅读板） | `#faf6ee`（温润象牙纸面） | 主阅读容器与信息卡 |
| `--page-surface-alt` | `#141f2e` | `#f2ecdf` | 表格条纹、摘要展开区 |
| `--page-border` | `#2b4154` / 强调 `#496e87` | `#c5baa4` / 强调 `#7b6e57` | `2px` 利落像素感边框 |
| `--page-ink` / `--page-muted` | `#e4edf2` / `#8fa5b5` | `#1b212a` / `#586473` | 主正文与辅助说明 |
| `--page-accent` / `--page-accent-bright` | `#6ea9bf` / `#a6d8e8` | `#2c5e74` / `#1c4356` | 链接、徽章、激活态（同冷青色系） |
| `--page-highlight-bg` | `#142636` | `#e3edf1` | `NEXT TALK` 当前讲次高亮底 |

**体验细节**：
1. **记忆与零闪烁（No FOUC）**：主题偏好存入 `localStorage`（键名 `study.pageTheme`），并在每个独立页 `<head>` 内放一段 3 行同步内联小脚本，在浏览器首次绘制前就写好 `document.documentElement.dataset.theme`，切换页面绝不闪白/闪黑。
2. **打印友好（`@media print`）**：浏览器打印或另存 PDF 时自动切回白底黑字纸张配色、隐藏顶栏返回键与主题开关、自动展开所有 `<details>` 摘要，方便讨论班参与者直接打印日程。

---

## 4. 三类独立页面蓝图与共享交互

所有独立页复用同一套顶部导航与单栏居中阅读容器（`max-width: 860px`，宽屏预留足够两侧边距显示微弱石墙纹理；移动端自动贴边留 `16px` 呼吸感）：

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ [← Back to the Study]  The Study / Seminars / Fall 2026   [Overview ...] [☀ Paper] │  ← 粘性像素顶栏
├─────────────────────────────────────────────────────────────────────────┤
│  READING SEMINAR · FALL 2026                                            │
│  Dynamics on Projective Spaces                                          │  ← 像素抬头 Hero 卡
│  [Complex Dynamics] [Arithmetic Dynamics] [Algebraic Geometry]          │
│  ┌──────────────────────┬──────────────────────┐                        │
│  │ TIME   Tue 14:00-17:00│ VENUE  Room 123, South Math Building         │
│  │ ORGANIZER  Tianle Yang│ CONTACT  10211510098@stu.ecnu.edu.cn         │
│  └──────────────────────┴──────────────────────┘                        │
│                                                                         │
│  [Overview]  [Schedule  (Hide past talks)]  [Prerequisites & Refs]      │  ← 主内容区（EB Garamond + KaTeX）
└─────────────────────────────────────────────────────────────────────────┘
```

### 4.1 类型 A · 讨论班主页（`Seminars`，首个标杆模板）
以 **Fall 2026 · Dynamics on Projective Spaces** 为模板，包含四段结构：
1. **Hero 信息卡**：像素 Kicker + `Pixelify Sans` 主标题 + 研究方向标签 + 2×2 像素网格元信息（Time / Venue / Organizer / Contact）。
2. **Overview & Prerequisites**：简述主题定位、面向对象与推荐预备知识（支持行内数学记号如 $\mathbb{P}^n$、$f^* L \equiv dL$）。
3. **智能日程表（Schedule）**：
   - 每周讲次用语义化 `<article class="talk-card" data-date="2026-10-13">` 书写，包含周次徽章（`Week 01`）、日期、讲者、报告题目、右侧像素动作按钮（`Notes PDF` / `Slides`）以及原生 `<details>` 折叠摘要（无 JS 也能正常展开！）；
   - **`src/pages/seminar.ts`（约 50 行渐进增强）**：
     - 对比浏览器本地日期与每张卡片的 `data-date`，自动给最近一场未举行的报告打上 **`NEXT TALK`** 像素高亮徽章与青蓝左边框；
     - 若存在已结束讲次，自动在日程标题旁显示 **`Hide past talks (N)` / `Show past talks (N)`** 一键折展按钮，学期中后段打开页面不用一路往下翻。
4. **References**：按主教材 / 关键论文分组，保持干净的学术条目排版与外链（arXiv / DOI / PDF）。

### 4.2 类型 B · 笔记与论文合集页（`Notes` / `Research` 展开页）
当首页书柜/黑板弹窗内的条目逐渐增多时，弹窗只保留精选条目并在底部提供 **`View full archive →`** 链入独立合集页：
- **顶部筛选条**：按主题标签（如 `All` · `Algebraic Geometry` · `Dynamics` · `Linear Algebra`）与状态（`PDF` / `WIP` / `Preprint`）即时过滤；
- **零依赖过滤逻辑**：在每条 `<article data-tags="dynamics,ag">` 上挂属性，十几行原生 TS 切换 `hidden` 并同步更新计数，且支持 `?tag=dynamics` URL 参数分享特定分类。

### 4.3 类型 C · 工具与兴趣专题页（`Side quests` / `Projects`）
承接 [`content/home/quests.html`](../../content/home/quests.html) 中的外部单页（如 `noteformyself` LaTeX 模板介绍下载页、中短篇作品阅读/索引页）：
- **项目页布局**：紧凑 Hero + 醒目像素操作栏（`Example PDF` / `Download ZIP` / `GitHub`）+ 特性卡片 / 使用步骤代码块（暗青底等宽代码块）+ 预览图框；
- **作品/随笔页布局**：收窄最佳阅读行宽至 `65ch`，突出 `EB Garamond` 沉浸式阅读体验，切换亮色纸张模式即可像翻书一样阅读。

---

## 5. LaTeX 数学公式方案（本地 KaTeX）

针对讨论班摘要、预备知识与笔记说明中常见的数学公式（如 $\mathbb{P}^n$、$\lambda_1(f)$、$\operatorname{Bir}(X)$），采用 **按需本地打包的 `katex`** 方案：

1. **严格隔离首页体积**：
   - 新增依赖 `katex` 后，仅在 `src/pages/math.ts` 中 `import 'katex/dist/katex.min.css'` 与 `katex/contrib/auto-render`；
   - 首页 [`src/main.ts`](../../src/main.ts) **完全不引入** `math.ts`，因此 Vite 打包时首页的 JS/CSS 体积零增长。
2. **国内网络零阻塞**：
   - 不使用任何第三方 CDN（避免 jsDelivr 在校园网下偶尔超时或字体加载失败），KaTeX 所需的 `.woff2` 数学字体随 Vite 静态构建一起输出到本地 `dist/assets/`。
3. **写作语法与样式细节**：
   - 在独立页 HTML 中直接写常规 LaTeX：行内 `$...$` 或 `\(...\)`，块级 `$$...$$` 或 `\[...\]`；
   - 页面需启用公式时，仅需在 `<script type="module">` 里调用 `renderMath(document.body)`（或给 `<body>` 加 `data-math="true"` 由 `pageShell.ts` 动态 `import('./math')` 按需加载）；
   - CSS 为 `.katex-display` 加上 `overflow-x: auto; overflow-y: hidden; padding-block: 0.4rem;`，防止长交换图或长公式在手机端撑破页面宽度，且颜色自动跟随 Stone / Paper 双主题的 `--page-ink`。

---

## 6. 分步实施路线（先跑通底座 + 第一页标杆）

建议拆成三个小步，每一步都可独立验收与提交：

- **Phase 1 · 多页底座与共享皮肤**
  1. 新建 `vite.config.mjs` 实现 MPA `.html` 自动发现，验证 `npm.cmd run build` 对首页零回归；
  2. 从 [`src/style.css`](../../src/style.css) 抽离 `src/styles/tokens.css`；
  3. 编写 `src/styles/page.css`（像素壳 + `EB Garamond` 排版 + Stone/Paper 双主题 + 打印样式）、`src/pages/pageShell.ts`（主题切换 + 吸顶导航高亮）与 `src/pages/math.ts`（安装并封装 `katex`）。
- **Phase 2 · 首个标杆讨论班页落地**
  1. 确认 URL 大小写策略后，创建 `Dynamics on Projective Spaces (Fall 2026)` 独立页与 `src/pages/seminar.ts`（`NEXT TALK` 自动高亮 + 过往讲次折叠）；
  2. 在独立页实测桌面/手机端布局、Stone/Paper 切换、`<details>` 摘要展开、行内/块级 KaTeX 公式与打印预览；
  3. 将 [`content/home/news.html`](../../content/home/news.html)（以及公告板 `Seminars` 便签）中的外链切换为站内相对链接，跑通「书房 ⇄ 讨论班」双向闭环。
- **Phase 3 · 扩展合集页与专题页（按需推进）**
  1. 搭建 `Notes` / `Research` 展开合集页（带标签筛选芯片）；
  2. 迁移 `noteformyself` LaTeX 模板介绍/下载页与中短篇作品专题页。
