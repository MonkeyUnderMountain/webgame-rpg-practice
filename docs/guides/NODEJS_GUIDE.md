# Node.js 职责全景与工具链指南（Node.js & Tooling Guide）

这份文档用来理清一个常见疑问：**在「Tianle Yang · The Study」整个项目里，到底哪些文件与环节归 Node.js 管，哪些归浏览器管，哪些归 Aseprite 管？**

> **先记一句话总原则**：  
> **Node.js 在本项目里只存在于「本地开发、构建与美术命令行调度」阶段。**  
> 执行 `npm.cmd run build` 打出来的 `dist/` 是 **100% 纯静态网站**（HTML / CSS / JS / PNG / 字体 / MP3），部署上线后完全不需要 Node.js 后端服务器。

---

## 1. 项目里的三个运行环境（划清边界）

整个仓库里的代码与文件，分别在三个完全不同的运行环境里工作：

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. Node.js（本地总控 & 构建工具链）                                      │
│    • npm 管理依赖包与命令脚本（package.json / package-lock.json）        │
│    • tsc 做 TypeScript 类型检查（tsconfig.json）                         │
│    • Vite 启动本地热更新开发服（dev）& 打包压缩纯静态站点（build）       │
│    • scripts/export-study.mjs 探测并拉起本机 Aseprite CLI                │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │ 调度命令行                               │ 编译、打包、拷贝
                ▼                                         ▼
┌────────────────────────────────────┐   ┌────────────────────────────────┐
│ 2. Aseprite 内置 Lua 引擎（离线）   │   │ 3. 浏览器（网页最终运行时）     │
│    • 执行 scripts/*.lua            │   │    • 加载 index.html + dist/   │
│    • 读写 artwork/ 下的 .aseprite  │   │    • 真正运行 src/*.ts 编译后  │
│      与 1× 原图，导出 3× 成品到     │   │      的 JS、渲染 640×360 场景、│
│      public/art/study/ 和          │   │      像素掩膜查表、弹窗与音乐   │
│      src/study-scene.json          │   │                                │
└────────────────────────────────────┘   └────────────────────────────────┘
```

---

## 2. 逐文件清单：哪些文件由 Node.js 接管？

### A. 直接由 Node.js 读取或执行的文件（核心配置与脚本）

| 文件 / 目录 | 归谁直接执行或读取 | 具体起什么作用 |
| --- | --- | --- |
| [`package.json`](../../package.json) | `npm` / Node.js | **项目总控清单**：<br>1. `scripts` 定义 7 条快捷命令（`dev` / `build` / `preview` / `art:*`）；<br>2. `dependencies` 声明打包进网页的本地 `@fontsource` 字体包与按需公式库 `katex`；<br>3. `devDependencies` 声明只在本地运行的 `vite` 与 `typescript`；<br>4. `"type": "module"` 声明本项目默认使用 ESM（`import`/`export`）语法 |
| [`package-lock.json`](../../package-lock.json) | `npm` | **依赖版本锁文件**：锁定 `node_modules/` 中所有直接与间接包的精确版本号和哈希，保证换电脑也能装出完全一致的构建环境（无需手改） |
| `node_modules/` | Node.js / Vite / `tsc` | **本地安装目录**：存放 Vite、TypeScript 编译器、字体包与 `katex` 源码；已被 [`.gitignore`](../../.gitignore) 忽略，不进 Git |
| [`tsconfig.json`](../../tsconfig.json) | `tsc`（运行在 Node 上） | **TypeScript 类型检查规则**：控制 `npm.cmd run build` 第一步 `tsc --noEmit`。其中 `"noEmit": true` 表示只查错、不生成 JS（转译交给 Vite）；`"resolveJsonModule": true` 允许直接 `import` `study-scene.json`；`"types": ["vite/client"]` 让 `?raw` 导入和 `import.meta.env.BASE_URL` 合法 |
| [`vite.config.mjs`](../../vite.config.mjs) | Vite（运行在 Node 上） | **多页（MPA）自动构建配置**：递归扫描项目根目录与 `Seminars/` 等子目录下的所有独立 `.html` 页面（自动排除 `content/`、`dist/`、`public/`、`artwork/` 等目录），注册进 `build.rollupOptions.input`。用 `.mjs` 编写可直接调用 `node:fs` 而不必额外装 `@types/node` |
| [`scripts/export-study.mjs`](../../scripts/export-study.mjs) | `node` 直接运行 | **美术命令行调度脚本**，是全部 `art:*` 美术命令的统一入口：<br>1. 自动创建 `public/art/study/{props,tiles,ui}` 等输出目录；<br>2. 自动探测本机 `Aseprite.exe` 安装位置（可用环境变量 `ASEPRITE_PATH` 覆盖）；<br>3. 解析 `--sync` / `--repave` / `--init` 参数，通过 Node 的 `child_process.spawnSync` 按顺序调用本机 Aseprite 无头执行对应 `.lua` 脚本，并把输出日志原样印回终端 |

---

### B. 写给浏览器运行，但在开发/构建阶段由 Node.js（Vite）接管转换的文件

这一类文件最终是在**浏览器**里生效，但浏览器本身看不懂 TypeScript 或 Vite 的特殊导入语法，所以**开发预览和打包过程由跑在 Node.js 上的 Vite 接管处理**：

| 文件 / 目录 | Node.js（Vite / `tsc`）对它做了什么 | 最终进入浏览器后变成什么 |
| --- | --- | --- |
| [`index.html`](../../index.html) 与 [`Seminars/`](../../Seminars/) 等独立 `.html` | Vite 的**多页入口文件**（由 [`vite.config.mjs`](../../vite.config.mjs) 自动发现）：开发时注入热更新脚本（HMR）；`build` 时把 `<script type="module">` 替换为带内容哈希的压缩 JS/CSS 标签，且书房首页与独立页资源彻底隔离 | `dist/index.html`、`dist/Seminars/.../*.html` |
| [`src/*.ts`](../../src/) 与 `src/pages/*.ts` | `tsc` 校验类型；Vite 把 TypeScript 剥离类型转译为标准 JS，合并依赖并做 Tree-shaking、代码分割（`math.ts` 仅在带 `data-math="true"` 的独立页按需加载）与压缩 | `dist/assets/index-*.js`、各独立页 JS 及按需 `math-*.js` |
| [`src/style.css`](../../src/style.css)、`src/styles/*.css` + `@fontsource/*` + `katex` | Vite 解析各入口引用的 CSS、字体与 KaTeX 样式，按页面分包压缩，并把 `.woff2`/`.woff` 字体打包到本地 | `dist/assets/*.css` + 本地字体文件（零外部 CDN） |
| [`src/study-scene.json`](../../src/study-scene.json) | 由 Aseprite 导出脚本生成；Vite 在打包时把它直接编译为 JS 对象内联进 bundle | 内联在 `index-*.js` 里（零额外请求） |
| [`content/home/*.html`](../../content/home/) | 在 [`src/readingPanel.ts`](../../src/readingPanel.ts) 中通过 Vite 专属后缀 **`?raw`** 导入；Vite 在构建期把五个 HTML 片段直接当纯文本字符串编进 JS（`vite.config.mjs` 会跳过此目录，不把它当独立网页） | 内联在 `index-*.js` 里（点开弹窗瞬间渲染，无需再发网络请求） |
| [`public/`](../../public/) | Vite 约定的**原样静态目录**：开发时直接挂载到根路径 `/...`；`build` 时不改名、不压缩，直接原封不动拷贝到 `dist/` 根目录 | `dist/art/...`、`dist/audio/...`、`dist/favicon.svg` |
| `dist/` | `npm.cmd run build` 的最终纯静态输出目录（已入 `.gitignore`） | 直接部署到 GitHub Pages / Vercel / Cloudflare Pages，**彻底脱离 Node.js** |

> **新增独立页面需要改 `vite.config.mjs` 吗？**  
> 不需要！[`vite.config.mjs`](../../vite.config.mjs) 会在开发与构建时自动扫描非忽略目录下的所有 `.html` 文件。只要新建类似 `Seminars/Spring27/xxx.html` 或 `notes/index.html`，立刻就能被 Vite 识别并打包到对应的 `dist/` 路径下。

---

### C. 明确「不归 Node.js 管」的文件

| 文件 / 目录 | 实际归谁管 | 说明 |
| --- | --- | --- |
| [`scripts/*.lua`](../../scripts/) | **Aseprite 内置 Lua 引擎** | 真正处理像素、铺地砖、裁精灵图、写 `study-scene.json` 和 `layout.json` 的核心逻辑；Node.js 既不解析也不懂 Lua，只负责用 `export-study.mjs` 把它传给 `Aseprite.exe -b --script` |
| [`artwork/`](../../artwork/) | **Aseprite / 美术源稿归档** | `.aseprite` 母版、1× `props/`、`tiles/`、`ui/`、`outside/` 候选图与参考图；Vite 完全不扫描、不打包这里的文件，不会增大线上站点体积 |
| `docs/`、[`README.md`](../../README.md)、[`CREDITS.md`](../../CREDITS.md)、[`LICENSE`](../../LICENSE) | 项目文档与协议 | 纯阅读维护资料，不参与运行或构建 |

---

## 3. 全部 7 条 `npm.cmd run` 命令背后的真实执行流

当你在 PowerShell 里运行 [`package.json`](../../package.json) 中的命令时，背后发生的事情如下：

| 命令 | `package.json` 实际执行的指令 | 参与角色 | 做了什么 / 依赖本机 Aseprite 吗？ |
| --- | --- | --- | --- |
| `npm.cmd run dev` | `vite --host 127.0.0.1` | Node (Vite) + 浏览器 | 启动本地热更新开发服（默认 `5173`，占用则顺延 `5174`）；**不依赖 Aseprite** |
| `npm.cmd run build` | `tsc --noEmit && vite build` | Node (`tsc` + Vite) | 先做全量 TypeScript 类型检查，通过后打包纯静态站点到 `dist/`；**不依赖 Aseprite** |
| `npm.cmd run preview` | `vite preview --host 127.0.0.1` | Node (Vite) + 浏览器 | 把 `dist/` 当作线上静态站点在本地起服预览，用于发版前最终核查；**不依赖 Aseprite** |
| `npm.cmd run art:export` | `node scripts/export-study.mjs` | Node → Aseprite (`export-study.lua`) | 从母版导出 `study.png`、`preview.png`、`hotspots.png`、3× `props/`、`tiles/`、`ui/` 并重写 `src/study-scene.json`；**需要 Aseprite** |
| `npm.cmd run art:sync` | `node scripts/export-study.mjs --sync` | Node → Aseprite (`sync-from-master.lua`) | 把母版里手修过的 1× 像素与坐标反向回写到 `artwork/study/room/props/` 与 `layout.json`；**需要 Aseprite** |
| `npm.cmd run art:repave` | `node scripts/export-study.mjs --repave` | Node → Aseprite (`pave-floor` → `update-room-base` → `export-study`) | 重铺墙地底图和四周透视延展带，无损仅替换母版 `00_room_base` 并导出；**需要 Aseprite** |
| `npm.cmd run art:init` | `node scripts/export-study.mjs --init` | Node → Aseprite (`init-study-master` → `export-study`) | 从 1× `props/` + `layout.json` 重建 `study-master.aseprite` 并导出；**需要 Aseprite** |

---

## 4. Windows 本地开发实用贴士

1. **为什么统一用 `npm.cmd` 而不是 `npm`？**  
   Windows PowerShell 默认执行策略有时会拦截 `npm.ps1` 包装脚本；直接调用 `npm.cmd` 可以绕开策略报错，行为完全一致。
2. **只改前端代码/HTML/CSS 时，完全不需要动 `art:*` 命令**  
   只要不改 `.aseprite`、1× 美术图或 Lua 导出脚本，`npm.cmd run dev` 和 `npm.cmd run build` 是纯 Node 流程，即使在没装 Aseprite 的电脑或 CI/CD（如 GitHub Actions）里也能直接构建上线。
3. **改完 Aseprite 或 Lua 脚本后，为什么网页没变？**  
   因为 Vite 监听的是 `src/` 和 `public/`，**不监听 `artwork/` 和 `scripts/*.lua`**。改完母版或导出脚本后，必须先跑一次 `npm.cmd run art:export`，让产出写进 `public/art/study/` 与 `src/study-scene.json`，Vite 才会感知变化并热更新网页。

---

## 相关文档
- 想查怎么改图、改便签、加黑板图或跑美术命令：看 [EDITING_GUIDE.md](EDITING_GUIDE.md)
- 想查前端运行时代码与数据流原理：看 [ARCHITECTURE.md](../design/ARCHITECTURE.md)
- 想快速恢复上下文与总进度：看 [HANDOFF.md](../HANDOFF.md) / [ROADMAP.md](../ROADMAP.md)
