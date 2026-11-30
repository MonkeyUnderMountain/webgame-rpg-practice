# 门外全屏风景与扩展架构设计（Outside Scene Design）

这份文档细化 [ROADMAP.md](../ROADMAP.md) 中 **Step 2.4「替换门外占位图」** 的全屏改造方案，并提前为后续的 **窗景联动、门外动态风景、多风景切换、氛围联动与独立主角** 预留清晰、零推翻重来的扩展结构。

---

## 1. 设计目标与未来兼容清单

推开书房左侧木门（`Look outside`）不再只是弹出一个带小图的阅读框，而是升级为 **全屏沉浸式像素风景视图**，承担从当前到阶段四的渐进演进：

| 阶段 | 能力 | 与本设计的衔接点 |
| --- | --- | --- |
| **Step 2.4（当前）** | 全屏晴天山谷花海 + 背影大图、极简冷青蓝像素 HUD、视成图决定是否微调 `window-view.png` | 数据驱动配置 + 全屏 `<dialog>` 舞台 + `cover` 安全区适配 |
| **Step 2.4（紧接着）** | 窗外缓慢飘云动效 | 窗景与门外共享同一片晴空、浮空城堡与云层语言 |
| **阶段四 · 动态与开门** | 开门过渡动画、门外飘云 / 飞鸟 / 花瓣 / 衣角微动 | 舞台内置可选多层叠加槽位 `.outside-layers` + 独立 Aseprite 分层 |
| **阶段四 · 多样化风景** | 多季节 / 多地点自由切换 | `outside-scenes` 配置数组 > 1 项时，右下角自动露出切换控件 |
| **阶段四 · 氛围联动** | 点击窗户切换「晴天 / 黄昏 / 星空」，同步门外景色 | 室内光影、窗景与门外风景共享同一套 `mood` ID（`day` / `dusk` / `night`） |
| **阶段四 · 主角** | 主角背影可微动、跨场景复用或进入书房 | 门外源稿拆分独立 `50_character` 图层，不与风景背景死烤在一起 |

---

## 2. 核心架构原则

### 2.1 数据驱动配置（而非把单张图写死在 HTML）
即使第一版只有 1 张门外风景，也用一份轻量数据清单（例如 `src/outsideScenes.ts`）统一描述场景，而不是把图片路径与图注硬编码在 `index.html`：

```ts
export type OutsideMood = 'day' | 'dusk' | 'night';

export type OutsideLayer = {
  id: string;
  src: string;
  zIndex: number;
  kind?: 'static' | 'clouds' | 'sprite' | 'particles';
  frames?: number;
  frameDurationMs?: number;
};

export type OutsideSceneSpec = {
  id: string;                 // 例如 'sunny-valley'
  title: string;              // 例如 'Sunlit Valley'
  caption: string;            // 底部极简英文短注
  mood: OutsideMood;          // 预留阶段四与书房氛围联动
  image: string;              // 当前单图成品路径（如 'art/study/outside/sunny-valley.png'）
  focalPoint?: string;        // CSS object-position 锚点，默认 '50% 50%'，保证竖屏不裁掉背影主角
  layers?: OutsideLayer[];    // 未来升级分层动态风景时平滑启用，有 layers 时优先渲染多层
};
```

**为什么这样设计**：
- 当前只放一张 `image` 时，渲染逻辑只有十几行，零过度设计；
- 以后新增第 2、第 3 处风景时，只需往数组加一条记录，UI 检测到 `scenes.length > 1` 自动显示切换器；
- 以后把静图拆成云层/主角/花瓣动画时，只需补上 `layers`，无需改外层弹窗或转场逻辑。

### 2.2 全屏舞台 UI 与转场（继续复用原生 `<dialog>`）
继续使用 `<dialog id="door-dialog">`，但给它独立的全屏舞台样式（脱离 `.panel` 的 760px 居中九宫格弹窗限制）：

- **复用原生 `<dialog>` 的好处**：天然具备 `Esc` 退出、屏蔽底层书房热点与键盘焦点（inert）、关闭后自动归还焦点到木门热点。
- **三层 DOM 结构**：
  ```html
  <dialog id="door-dialog" class="outside-stage" aria-labelledby="door-title">
    <div class="outside-viewport">
      <!-- 1. 画布层：单图 <img> 或未来多图层 .outside-layers -->
      <div class="outside-canvas">...</div>
      <!-- 2. 边缘轻暗角：保证四角像素 UI 与短注可读，不影响中央风景通透感 -->
      <div class="outside-vignette" aria-hidden="true"></div>
      <!-- 3. 极简冷青蓝像素 HUD -->
      <div class="outside-hud">
        <button type="button" id="close-door" class="outside-back">← Back to study</button>
        <p class="outside-caption">...</p>
        <!-- 预留右下角槽位：未来放风景切换器 / 氛围指示 / 音乐状态 -->
        <div class="outside-controls" hidden></div>
      </div>
    </div>
  </dialog>
  ```
- **进出转场**：
  - 点击木门时使用约 `280ms` 的深青黑淡入过渡（类似 RPG 切图），严格遵循 `@media (prefers-reduced-motion: reduce)` 自动取消动画；
  - 未来阶段四要做「木门推开帧动画」时，只需在 `openDoor()` 中先播完门动画再调用 `dialog.showModal()`，门外视图本身零改动。

### 2.3 多屏幕比例适配与构图安全区
书房核心画布通过四周 Tiled 砖墙/地砖延展适配非 16:9 屏幕；门外是自然风景大画幅，平铺延展不自然，因此采用 **`object-fit: cover` 铺满全屏**：

- **安全区约束**：构图时将三大核心元素（**主角背影、主花海前景、远处浮空城堡**）放在画面中央约 **`75% × 75%` 安全区** 内，避免在 `21:9` 超宽屏裁掉顶部城堡/底部花海，或在 `4:3` 屏裁掉左右边缘主体。
- **移动端竖屏保护**：通过配置里的 `focalPoint`（如 `38% 55%`）设置 `object-position`，确保手机竖屏下主角背影与主要山谷视野始终居中可见，不被切出画面外。

### 2.4 大画幅像素画的「渐进式精度路线」（边做边看）
大画幅风景直接纯手工画 `640×360` 成本很高，而 AI 直接出的“像素风”图又可能存在轻微混像素（Mixels）。因此采用 **两档平滑过渡**，按实际观感灵活决定：

| 档位 | 适用时机 | 资产形态与渲染 |
| --- | --- | --- |
| **档位 1 · 概念定型 / 高精像素插画** | 当前快速验证阶段（先跑通全屏体验与构图选型） | AI 生成 16:9 像素风成图（裁切/调色整理后输出为 WebP/PNG，压到 ~300–600 KB），直接铺满全屏检查整体气场 |
| **档位 2 · 真 1× 像素网格 + Aseprite 分层** | 构图定稿、准备在 Aseprite 手修或做动态效果时 | 用脚本将成图精准量化到 `480×270` 或 `640×360` 纯 1× 像素网格（消除抗锯齿糊边），导入 `artwork/study/outside/<id>.aseprite` 分层精修，再按整数倍 Nearest-Neighbor 导出 |

#### 未来 Aseprite 门外分层约定（预留）
若进入档位 2 或阶段四动态风景，建议沿用与书房一致的编号图层组习惯：
- `00_sky`：晴空 / 黄昏 / 星空色带
- `10_clouds`：独立可缓慢水平位移的云层
- `20_far_bg`：雪山与浮空尖塔城堡
- `30_midground`：绿谷、松林与蜿蜒河流
- `40_foreground`：石塔露台 / 花海草坡
- `50_character`：**独立主角背影层**（支持 2–4 帧头发/衣角微风动效或跨场景复用）
- `60_particles`：飘飞花瓣 / 远景飞鸟（可选）

#### 目录规划（与 `room/` 对称）
```text
artwork/study/outside/          # 1× Aseprite 源稿与 AI 候选定稿备份（不直接被浏览器加载）
public/art/study/outside/       # 网页运行时加载的成品图（及未来分层精灵图）
```

### 2.5 与书房窗景（`window-view.png`）的联动策略
- **当前原则（先定门外，再看窗景）**：先敲定最终的门外风景成图，再对比 [window-view.png](../../artwork/study/room/props/window-view.png) 决定同步幅度：
  - **轻联动**：在现有 `window-view.png` 底部绿谷草坡点缀少量同色系花海像素，统一天色与浮空城堡高光，立刻形成“隔窗远眺 ↔ 推门置身其中”的空间呼应；
  - **深度联动（留到窗外飘云 / 阶段四）**：将 `window-view` 拆出独立云层并支持按 `mood` 切换，与门外风景共享同一份 `study.mood` 状态。

---

## 3. 分步实施路线

### Phase A（Step 2.4 · 跑通全屏门外视图，已完成）
- [x] 生成多轮 16:9 像素风概念候选图并归档至 `artwork/study/outside/candidates/`（含粉彩花海、ACG 经典场景与贴合书房画风的 2D 横版漂浮绿地平台）
- [x] **定稿视觉方向与成品图**：选定贴合书房哥特石门与像素颗粒感的 `sky-islands-2a-refined.jpg`（2D 横版漂浮绿地平台 + 精修浮空哥特城堡 + 像素抖动晴空），优化压缩为 `267 KB` 的 [`public/art/study/outside/sky-islands.jpg`](../../public/art/study/outside/sky-islands.jpg) 并移除旧占位 `outside.svg`
- [x] **确定窗景联动节奏**：由于定稿图已与现有 `window-view.png` 的晴空、雪山、浮空城天然同源，决定将窗内浮空城细化合并到 Phase B「窗外飘云」时一并处理，避免返工
- [x] **改造 `#door-dialog` 全屏 UI 与配置结构**：新增 [`src/outsideScenes.ts`](../../src/outsideScenes.ts) 与 [`src/outsideView.ts`](../../src/outsideView.ts)，升级 [`index.html`](../../index.html)、[`src/main.ts`](../../src/main.ts)、[`src/style.css`](../../src/style.css) 为全屏 `.outside-stage` 舞台 + `280ms` 淡入转场 + 左上冷青蓝返回按钮 + 底部短注 + 预留多风景自动切换槽
- [x] **验收与构建**：完成全屏展示、比例裁切、`Esc` 退出与焦点清理实测，通过 `npm.cmd run build`

### Phase B（Step 2.4 后续 · 轻度动态氛围）
- [ ] 窗外 `10_beyond` 拆出独立像素云层实现极慢循环飘云，并顺手细化窗内浮空城堡与门外 `sky-islands.jpg` 进一步对齐
- [ ] 若后续将门外图转入分层 Aseprite，复用同一套轻量 CSS 飘云 / 瀑布 / 水晶微动机制

### Phase C（阶段四 · 长期扩展）
- [ ] 接入多处门外风景并自动点亮右下角 `View 1/N →` 切换控件（已预埋代码，往 `OUTSIDE_SCENES` 追加条目即可生效）
- [ ] 接入「晴天 / 黄昏 / 星空」全局氛围键，联动书房光影、窗景与门外默认风景
- [ ] 补充推门过渡动画与独立主角背影动画层

---

## 4. Phase A 已定稿决策记录
1. **构图与画风**：采用与书房同源的 **2D 横版 RPG 漂浮绿地平台**（[sky-islands-2a-refined.jpg](../../artwork/study/outside/sky-islands-2a-refined.jpg)），左侧直接衔接书房同款哥特尖拱门与青石墙，其余候选图归档于 `artwork/study/outside/candidates/` 供阶段四扩展。
2. **精度与体积**：先以高精像素风成图直出（`1376×768` 优化 JPG，`267 KB`），后续需要做门外动态分层时再进入档位 2（Aseprite 拆层）。
3. **裁切与 HUD**：全屏 `object-fit: cover` 配合 `focalPoint: '54% 50%'` 保住竖屏构图中心；保留左上 `← Back to study` 冷青蓝像素返回按钮与底部居中一行短注 `Beyond the study door — floating meadows beneath a quiet sky.`。
4. **工程实践踩坑记录**：在 `src/outsideView.ts` 中，若在判空 `throw` 之后定义渲染函数，使用箭头函数表达式 `const renderScene = (index: number) => { ... };`（而非会被函数提升的 `function renderScene` 声明），可让 TypeScript 控制流分析保留非空收窄结果，避免 `TS18047`。
