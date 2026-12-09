# 书房主页架构说明

## 1. 数据流：从 Tile / Aseprite 主工程到浏览器

```text
artwork/study/room/tiles/ (1× 源素材：wall-tile / plinth-stones / floor-pavers)
  │
  ├─ npm.cmd run art:repave (scripts/pave-floor.lua + scripts/update-room-base.lua)
  │    └──► 生成 room-base.png (640×360) + 连续透视延展图，并无损仅替换母版中的 00_room_base
  │
artwork/study/room/props/ + layout.json ◄── npm.cmd run art:sync (scripts/sync-from-master.lua)
  │                                          (将母版手修 1× 像素与最新坐标回写至单件源稿)
  ▼ npm.cmd run art:init (可选重建)
artwork/study/room/study-master.aseprite (640×360, 4 帧循环时间轴，纯材质/氛围/定向光三层分离)
  │
  ├─ npm.cmd run art:export (scripts/export-study.mjs -> export-study.lua)
  │
  ├──► public/art/study/study.png        (3× 导出：1920×1080 书房底图)
  ├──► public/art/study/preview.png      (3× 导出：1920×1080 含全部可见家具与光影的完整合成预览图，用于 og:image)
  ├──► public/art/study/hotspots.png     (1× 导出：640×360 按家具实时 Alpha 自动生成的六栏目颜色掩膜)
  ├──► public/art/study/props/*.png      (3× 导出：32 个模块化零件，含地毯、氛围/光影、多状态黑板图、交互黑板擦与 3 处独立 4 帧微动画)
  ├──► public/art/study/tiles/*.png      (3× 导出：四周无缝扩屏延展图)
  ├──► public/art/study/ui/*.png         (3× 导出：九宫格像素弹窗框、关闭按钮与悬浮标签框)
  └──► src/study-scene.json              (自动计算的 640×360 坐标、延展图尺寸、帧率与交互清单)
```

`study.png` 只包含 `00_room_base`（石砖墙、凿石踢脚条石与透视石砖地面）。地毯（`02_floor_decor`）、氛围与接触阴影（`05_atmosphere` / `50_atmosphere_fg`）、定向光影（`08_back_light` / `45_front_light`）、纯材质家具与奇幻道具（`20_furniture`）、三处独立微动画（`40_lights_and_screens`：壁灯火苗 `280ms`、书柜悬浮水晶 `520ms`、屏幕光点 `900ms`）与便签都是独立 PNG 零件，按场景清单的百分比坐标与 `zIndex` 叠在底图上。

---

## 2. 页面入口与运行时

1. [`index.html`](../../index.html) 定义书房画布（`#study-view` / `#study-scene` / `#study-art`）、顶部导航、右下角页脚、阅读弹窗（`#section-dialog`）与全屏门外风景舞台（`#door-dialog`）。
2. [`src/main.ts`](../../src/main.ts) 加载本地打包的像素字体（`Pixelify Sans` 500/600/700 负责标题与导航，`VT323` 负责正文与小号文字），并依次挂载：
   - `mountStudy()`：底图、四周延展带、模块化零件、SVG 描边和热点（支持通过 `ExtraHotspotSpec` 接入纯前端矩形或 `maskPropId` 像素级 Alpha 热区）；
   - `createMonitorController()`（[`src/monitorView.ts`](../../src/monitorView.ts) + [`src/monitorScreens.ts`](../../src/monitorScreens.ts)）：将显示器屏幕框注册进 `mountStudy()` 统一命中掩膜，自动跟踪 `computer` 坐标覆盖 `58×33` 玻璃内框，渲染 5 个原生像素动画频道（LaTeX 终端 / 空洞骑士 / 超级马里奥 1-1 / 渎神 / EVA-01 & MAGI）及外部 GIF/PNG 槽位，点击切换频道并持久化；
   - `createRoomInteractions()`（[`src/roomInteractions.ts`](../../src/roomInteractions.ts)）：在纯前端注册壁灯、孽刃、法杖、悬浮水晶、墨水瓶、古书的精准 Alpha 热区，管理左下调查台词栏（`#study-inspect-bar`）、壁灯三层光影开关、水晶三色滤镜与跨屋共振；
   - `mountMusic()`（[`src/music.ts`](../../src/music.ts) + [`src/sfx.ts`](../../src/sfx.ts)）：页脚统一声音开关，同步控制背景音乐淡入淡出与零外部素材的 Web Audio 界面/彩蛋合成音效（切换后台标签页时不自动关闭）；
   - `mountReadingPanel()`：五个学术栏目和公告板便签；
   - `mountOutsideView()`（[`src/outsideView.ts`](../../src/outsideView.ts) + [`src/outsideScenes.ts`](../../src/outsideScenes.ts)）：全屏门外像素风景舞台与多风景预留切换器。
3. [`src/study.ts`](../../src/study.ts) 读取 [`src/study-scene.json`](../../src/study-scene.json)：
   - 核心画布按 640×360 逻辑坐标缩放，所有零件用百分比绝对定位；
   - 多帧零件使用横向 Sprite Sheet + CSS `steps(N)` 播放整数像素帧动画；
   - 六栏目、便签与交互零件（如黑板擦）共享同一个 SVG 青蓝轮廓层，悬停标签统一显示在物件正上方；
   - 每次窗口尺寸变化时，将场景当前逻辑像素倍率按物理像素对齐并写入 CSS 变量 `--px`（`Math.round(scale * dpr) / dpr`，限制在 `2px–4px`），让所有 UI 像素边框与书房像素颗粒保持一致。

---

## 3. 多屏幕比例适配与四周延展带（方案 A + 策略 1）

核心书房固定为 **640×360**，所有家具、光影、热点和 Aseprite 图层坐标都不随屏幕比例变动。为了在不同比例屏幕下既不裁切家具、又不留黑边，[`src/study.ts`](../../src/study.ts) 采用 **四周 4 延展带** 机制：

1. **核心画布缩放（策略 1）**  
   `fitStudyToScene()` 按 `scale = Math.min(width / 640, height / 360)` 计算 `#study-art` 的尺寸与居中偏移 `(left, top)`：
   - **16:9 屏**：核心书房刚好铺满全屏，延展带自动隐藏；
   - **更宽屏（如 21:9）**：核心画布垂直撑满，左右空白由 `.study-ext-left` / `.study-ext-right` 填满；
   - **更方或竖长桌面屏（如 16:10 / 4:3 / 竖屏平板）**：核心画布水平撑满，上下空白由 `.study-ext-top` / `.study-ext-bottom` 填满；
   - **手机竖屏（`<= 760px`）**：改为上下文档流（顶栏 → 完整 16:9 书房 → 底栏）。
2. **4 个延展带如何做到 1 像素对齐且向外自然入暗**  
   所有 `.study-ext` 位于 `z-index: 0`，位于 `#study-art`（`z-index: 1`）下方，并向核心画布底部多叠 **1px**（覆盖浏览器子像素舍入可能产生的细缝）；四条延展带均通过 `::after` 伪元素在接缝 `0%` 处严格匹配核心区边缘亮度、向外平滑压暗至暗黑哥特暗影：
   - **上延展带（`wall-tile.png`）**：`background-repeat: repeat`，定位在 `${left}px ${top}px`，使砖缝在 `y = top` 处与核心画布顶边对齐并向上/向两侧无限平铺；`::after` 从底边 `24.3%`（精确对齐 `room-ambient.png` 第 0 行）向上渐暗至 `68%`。
   - **左延展带（`side-left.png`，`320×360`）**：`background-repeat: no-repeat`，宽度 `left + 1`，定位在 `${left - tileW}px 0px`，将其右边缘紧贴核心画布 `x = 0`，连续承接向左发散的地面透视（支持至 32:9 超宽屏）；已烘焙 `room-ambient` 与 `floor-shade` 左缘亮度，`::after` 从接缝 `0%` 向左渐暗至 `55%`。
   - **右延展带（`side-right.png`，`320×360`）**：`background-repeat: no-repeat`，起点 `left + artWidth - 1`，定位在 `1px 0px`，将其左边缘紧贴核心画布 `x = 640`，连续承接向右发散的地面透视；已烘焙右缘亮度，`::after` 从接缝 `0%` 向右渐暗至 `55%`。
   - **下延展带（`floor-bottom-tile.png`，`640×420`）**：`background-repeat: repeat-x`（禁用纵向重复防止回卷错位），起点 `top + artHeight - 1`，定位在 `${left}px 1px`，向下连续延展前景透视地板并通过 `.study-ext-bottom::after` 从 `4%`（对齐 `floor-shade.png` 底行）柔和压暗至 `90%` 前景深影。

---

## 4. 一点透视地面铺设与墙地衔接

房间内采用室内连贯地面（无悬空平台台阶、无墙脚青苔），全部家具与光影在 [`scripts/init-study-master.lua`](../../scripts/init-study-master.lua) 中通过 `SHIFT_Y = 24` 统一下移，为上方顶栏和拱窗顶留出充足砖墙呼吸空间：

- **垂直分层（`640×360`）**：
  - `y = 0..291`：石砖墙（由 `wall-tile.png` 无缝铺成，贴近踢脚上方 4px 微压暗）；
  - `y = 292..301`：10px 规整凿石踢脚条石（`plinth-stones.png`），以 1px 受光上倒角和底部接触阴影隔开垂直冷石墙与水平暖灰地；
  - `y = 302..359`：统一世界尺度的一点透视错缝石砖地面。
- **一点透视投影算法（[`scripts/pave-floor.lua`](../../scripts/pave-floor.lua)）**：
  - 取房间中轴灭点 `(VX = 320, VY = 60)`、墙脚线 `Y_WALL = 302`，每个像素 `(wx, wy)` 按真实射影映射回世界坐标：
    - 深度 `Z(wy) = FZ / (wy - VY)`，行号 `rowF = (Z_AT_WALL - Z) / ROW_PITCH_Z`；
    - 水平坐标 `xWorld = ((wx - VX) / (wy - VY)) * FX + stagger`（奇数行错缝 `0.5`）。
  - **严格 1 像素砖缝**：用**离散行/列索引跳变**（`rowIdx(wy) ~= rowIdx(wy - 1)` 与 `colIdx(wx, wy) ~= colIdx(wx - 1, wy)`）判定水平与斜向砖缝，避免浮点距离阈值带来的双倍粗黑线或断线。
  - **平铺水平面明暗**：从 `floor-pavers.png`（8 块 `32×32` 世界 UV 石纹）采样，叠加按砖块哈希的微色差（`-1/0/+1`）、墙脚 18px 柔和环境光遮蔽（AO）以及砖缝边缘 1px 细微受光边，确保表面读作平坦的水平石板地面而非垂直砖墙。
  - **连续透视延展**：用完全相同的相机函数一次渲染核心 `room-base.png`（`x=0..639, y=0..359`）、`side-left.png`（`x=-320..-1`）、`side-right.png`（`x=640..959`）和 `floor-bottom-tile.png`（`y=360..779`），保证四边透视线连续不断。

---

## 5. 六个栏目热点、便签与可交互零件（含 `cycle-prop` 切换机制）

[`scripts/export-study.lua`](../../scripts/export-study.lua) 的 `SECTION_SPECS` 将六大栏目直接绑定到对应的可见家具图层，导出时**自动读取家具实时 Alpha 合成 640×360 `hotspots.png` 并计算包围盒**（因此在 Aseprite 中挪动家具后热点与描边自动跟随；`99_hotspot_mask` 仅作为缺图层时的回退备份）：

| 栏目 | 物件 | 实时 Alpha 来源图层 |
| --- | --- | --- |
| News | 软木公告板 | `prop_noticeboard` |
| Research | 黑板 | `prop_chalkboard_frame` |
| About | 书桌 + 椅子 | `prop_desk` + `prop_desk_chair` |
| Notes | 书柜 | `prop_bookcase` |
| Side quests | 桌边纸箱 | `prop_supply_box` |
| Look outside | 木门 | `prop_door` |

### 5.1 独立交互零件的 Alpha 叠压命中（便签 / 黑板擦 / 未来彩蛋）
运行时先用 `decodeMask()` 从 `hotspots.png` 建立基础命中表 `baseMask`，再复制一份 `hitMask` 并通过 `stampInteractiveProps()` 把所有 `interactive: true` 的独立零件按 `priority` 顺序读取自身 PNG 的 `Alpha ≥ 16` 通道叠压上去（并用 Marching Squares 追踪其精确轮廓）：
- **便签（`action.type === 'read-note'`，`priority: 15`）**：叠压在公告板局部区域之上，点便签读短文，点板面其余区域打开 `News`。
- **黑板擦（`action.type === 'cycle-prop'`，`priority: 16`）**：叠压在黑板底槽左下角之上，点黑板擦切换黑板粉笔图，点黑板主体仍打开 `Research`。

### 5.2 多状态零件（`cycle-prop`）运行时数据流与设计要点
以黑板图（`chalkboard-diagram`）与黑板擦（`chalkboard-eraser`）为例，完整的点击切换链路如下：

```text
用户点击黑板擦区域
  │
  ▼ .study-hit-layer 接管指针事件 -> hitAt(x, y) 查表命中 "chalkboard-eraser"
  │
  ▼ activate("chalkboard-eraser") -> 触发对应隐藏 <button> 的 focus() 与 click()
  │
  ▼ click 监听器调用 cyclePropState("chalkboard-diagram")
      ├─ 1. 状态轮转：(currentIndex + 1) % stateOrder.length，切换新旧 <img> 的 hidden 属性
      ├─ 2. 持久记忆：将新的 stateId 写入 localStorage（键名 `study.prop.<id>`，包 try/catch 兼容隐私模式）
      ├─ 3. 重播动效：移除 .is-redrawing -> `void propEl.offsetWidth` 强制重排 -> 重新挂上 .is-redrawing 触发 CSS `chalk-redraw` 擦除重绘动画
      ├─ 4. 同步标签：updateCycleLabel() 把悬停提示与 aria-label 刷新为 `Wipe board (当前页/总页数)`
      └─ 5. 焦点收尾：若 `hovered === spot.id`（鼠标点击），调用 `hotspot.blur()` 防止移开鼠标后标签滞留；键盘 Tab+Enter 时 `hovered` 为空，自动保留焦点便于连按切换
```

关键实现细节（[`src/study.ts`](../../src/study.ts) & [`src/style.css`](../../src/style.css)）：
- **预挂载全状态零闪烁**：多状态零件的所有状态 `<img>` 在初始化时都会挂进同一个 `.study-prop` 容器（导出脚本已按联合包围盒统一尺寸与坐标），切换时只改 `hidden`，零网络抖动。
- **初始化与 `localStorage` 校验**：挂载时优先读取 `localStorage` 中保存的 `stateId`，并校验它仍存在于当前 `stateOrder`（防止日后删减黑板图后越界或白屏），最终以 `activeStateId` 决定初始显示哪张图（而不是写死 `prop.defaultState`）。
- **无障碍与减少动态效果**：`src/style.css` 末尾的 `@media (prefers-reduced-motion: reduce)` 会自动关闭 `.is-redrawing` 动效，切图本身仍正常工作。

---

## 6. 像素弹窗 UI、路由与分栏目皮肤扩展口

1. **三层极简弹窗结构**：`dialog.panel[data-panel="..."] > .panel-box > (button.panel-close + div.panel-body)`。
   - `.panel-box` 使用 3× 导出的九宫格像素框 [`panel-frame.png`](../../public/art/study/ui/panel-frame.png)（`32×32` 逻辑像素，四角切片 `12` → `border-image-slice: 36 fill`），边宽按 `calc(12 * var(--px))` 与书房像素同步缩放；
   - `.panel-close` 使用 `11×11` 双态精灵图 [`panel-close.png`](../../public/art/study/ui/panel-close.png)，悬停切换亮青蓝态，按下下移 `1 * var(--px)`；
   - `.panel-body` 带有 `tabindex="-1" autofocus` 且隐藏聚焦外框，确保 `<dialog>.showModal()` 打开时默认聚焦正文容器（可直接方向键滚动、`Esc` 关闭），避免右上角 `×` 按钮首次打开被抢焦点并出现外框。
2. **分栏目独立皮肤扩展口**：[`src/readingPanel.ts`](../../src/readingPanel.ts) 打开栏目或便签时会自动设置 `dialog.dataset.panel`（`profile` / `notes` / `news` / `research` / `quests` / `notice`）。后续为任意栏目设计独立视觉时，只需在 [`src/style.css`](../../src/style.css) 用 `.panel[data-panel="..."]` 覆写 `--panel-frame` 等变量即可。
3. **全屏门外风景舞台（`#door-dialog`）**：复用原生 `<dialog class="outside-stage">`（保留 `Esc` 退出与底层惰性隔离），内部采用 `.outside-viewport`（`tabindex="-1" autofocus`）承载三层结构——`.outside-canvas`（`object-fit: cover` + `focalPoint` 锚点）、`.outside-vignette`（边缘微暗角）与 `.outside-hud`（左上返回、底部短注、右下多风景切换槽）。当 [`OUTSIDE_SCENES`](../../src/outsideScenes.ts) 超过 1 条时自动显示右下切换按钮，详情见 [OUTSIDE_SCENE_DESIGN.md](OUTSIDE_SCENE_DESIGN.md)。
4. **路由与音乐**：点击物件、顶部导航或直接访问 `#notes` 等锚点均与浏览器历史同步；关闭时清锚点并移开场景焦点。[`src/music.ts`](../../src/music.ts) 控制默认关闭的背景音乐，淡入淡出并在切后台标签页时自动暂停。

---

## 7. 调试与构建

- `?debug=hotspots`：在画面上叠加 640×360 彩色命中掩膜与全部轮廓。
- `npm.cmd run build`：`tsc --noEmit` 类型检查后由 Vite 生成 `dist/`。
- `npm.cmd run art:export`：从 `study-master.aseprite` 导出底图、完整预览图、按家具实时 Alpha 自动重算的 `hotspots.png`、全部零件，并按 3× 同步导出 `tiles/` 与 `ui/`。
- `npm.cmd run art:sync`：将 `study-master.aseprite` 中手修过的 1× 像素与最新 `(x, y)` 坐标反向回写到 `artwork/study/room/props/` 与 `artwork/study/room/layout.json`。
- `npm.cmd run art:repave`：先调用 `scripts/pave-floor.lua` 重铺底图与透视延展图，再由 `scripts/update-room-base.lua` **无损只替换母版中的 `00_room_base`**（保留所有其他手修图层与坐标）并导出。
- `npm.cmd run art:init`：从 `room-base.png`、`props/` 与 `layout.json` 重建母版并导出。
