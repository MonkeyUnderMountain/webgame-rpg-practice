# 项目交接与快速恢复指南（Handoff & Resume Guide）

> **给未来回到这个项目的你（或新开的 AI 会话）**：  
> 读完这份文档，**1 分钟内**即可完整掌握项目当前状态、不可破坏的设计铁律、Aseprite 安全工作流与下一步接力入口，无需翻聊天记录。

---

## 1. 当前精确进度快照

**项目定位**：**Tianle Yang · The Study** —— 零框架依赖的 Vite + TypeScript 纯静态像素学术主页，核心基于一张 `640×360` 分层 Aseprite 书房工程（3× 导出为 `1920×1080`），风格为 **「暗黑哥特石塔书库 × 现代数学家反差日常」**（冷青蓝 UI + 晴天暖金日光 + 暖琥珀壁灯 + 窗外浮空尖塔城堡）。

| 阶段 | 状态 | 当前成果摘要 |
| --- | --- | --- |
| **阶段一 · 基础 UI、多比例适配与预览导出** | **已完成** | 冷青蓝哥特九宫格弹窗、8 种桌面/移动视口 Chrome 实测通过、四周同倍率 Tiled 连续透视延展带、手修无缝 `wall-tile.png`、`preview.png` 自动导出并接入 `og:image` |
| **Step 2.1 · 全局光影重构与浮空城堡** | **已完成** | 暗黑哥特环境压暗与 Contact AO、静态铁壳+独立 4 帧火苗壁灯、透视暖金窗光、窗外浮空城堡、四周延展带向外压暗渐变 |
| **Step 2.2 · 门窗石雕、家具精修与管线升级** | **已完成** | 门/窗框 3D 凿石对齐墙体（保留大量手修石缝）、基于窗洞真实距离场的定向受光、书柜顶冠与卷轴、深胡桃木家具与现代电脑/转椅 Z-buffer 融合、**纯材质/氛围/定向光三层分离**、Aseprite 优先双向无损管线（`art:sync` / `art:repave` / 实时 Alpha 热点） |
| **Step 2.3 · 奇幻与生活道具落地** | **已完成** | 黑板下横置挂剑、纸箱旁笔直落地铁座辉石星象法杖、书柜第 3 层暗格 4 帧悬浮青蓝八面体水晶（黄铜四面体移至书顶、移除小蓝药水）、书本旁墨水瓶羽毛笔、避开转椅滑轮的一点透视暗酒红旧地毯、壁灯地面纯径向暖光去砖缝 |
| **Step 2.4 · 场景微交互与动态氛围** | **进行中（收尾微调中）** | 黑板擦切图（`d1`/`d2`）、全屏门外漂浮绿地（`src/outsideView.ts`）、孽刃 Mea Culpa（B2）、`58×33` 多频道显示器（5 频道 + 外挂 GIF）、壁灯三层光影开关与熄灭灯壳（`wall-lamp-off.png`）、全屋 6 件 A+B+C 彩蛋与左下调查台词栏（`src/roomInteractions.ts`）、零素材 Web Audio 合成音效（`src/sfx.ts`，与背景音乐共用开关且不切屏自动停）均已完成；待做「窗外飘云与窗内浮空城细化」及「微调壁灯上方光晕自然过渡」。 |
| **阶段三 · v1.0 上线发布收尾** | **推进中（独立页 Phase 1+2 已完成）** | 已完成：独立页 Vite MPA 底座（`vite.config.mjs`）、暗色 TUI 皮肤（`VT323`+`EB Garamond`+本地 KaTeX）与首站 `Seminars/Fall26/dynamics-on-projective-spaces.html` 双向闭环；待做：Notes/专题独立页、替换 `favicon.svg` / 占位音乐并压缩体积、分离便签美术与内容、审校 `content/home/` 与大小写、清理未用字体包 |

- 当前最终视觉基线可随时查看：[public/art/study/preview.png](../public/art/study/preview.png)（`1920×1080` 完整合成预览图）。
- 最新同步坐标清单：[artwork/study/room/layout.json](../artwork/study/room/layout.json)（32 个 1× 零件 + 1 张便签）。
- 最新运行时场景清单：[src/study-scene.json](../src/study-scene.json)（6 大栏目热点 + 32 个模块化零件，含 2 个交互零件 `chalkboard-eraser` 与 `notice-paper-1`）。

---

## 2. 一分钟重启与常用命令（Windows PowerShell）

```powershell
# 1. 启动本地开发预览（默认 http://127.0.0.1:5173/ 或 5174）
npm.cmd run dev

# 2. 生产构建与 TypeScript 类型检查（零错误基线）
npm.cmd run build

# 3. 美术管线四条核心命令（需要本机已安装 Aseprite）
npm.cmd run art:export   # study-master.aseprite -> public/art/study/ + src/study-scene.json（自动重算热点与 preview.png）
npm.cmd run art:sync     # study-master.aseprite -> 反向回写 1× 像素与最新坐标到 artwork/study/room/props/ & layout.json
npm.cmd run art:repave   # 从 tiles/ 重铺墙地与延展带，无损仅替换母版 00_room_base，保留所有手修图层并导出
npm.cmd run art:init     # 从 room-base.png + props/ + layout.json 重建 study-master.aseprite 并导出
```

### Windows 环境注意项
- PowerShell 执行 npm 脚本统一用 `npm.cmd`（避免执行策略拦截 `npm.ps1`）。
- Aseprite CLI 由 [`scripts/export-study.mjs`](../scripts/export-study.mjs) 自动探测，本机安装路径为 `C:\Program Files\Aseprite\Aseprite.exe`（也可通过环境变量 `ASEPRITE_PATH` 覆盖）。
- 若在受限沙箱环境调用 Aseprite CLI，Aseprite 写入 `%APPDATA%\Aseprite` 会报 `Access is denied`，需要在非沙箱权限下执行 `art:*` 命令；`npm.cmd run build` / `dev` 则完全不依赖 Aseprite。

---

## 3. 不可破坏的核心架构约定（铁律）

以后无论自己改图还是让 AI 继续开发，**务必守住以下 6 条约定**：

1. **纯材质 / 氛围 / 定向光严格三层分离**
   - `20_furniture` 只画物体本身的固有材质与结构阴影，**绝不把暖金窗光、橘色壁灯光或青蓝辉光烤进家具像素里**。
   - 氛围与接触阴影单独放在 `05_atmosphere` / `50_atmosphere_fg`；彩色定向光单独放在 `08_back_light` / `45_front_light`。这样阶段四做「晴天 / 黄昏 / 星空」氛围切换时，只需替换氛围与光影层，无需重画任何一件家具。
2. **Aseprite 优先无损原则（保护手修成果）**
   - `door.png`、`window-frame.png`、`tiles/wall-tile.png` 以及各家具坐标均包含精细手工像素调整。
   - **在 Aseprite 改完图后**：先跑 `npm.cmd run art:export` 看浏览器效果，定稿后跑一次 `npm.cmd run art:sync` 把 1× 像素与新坐标同步回 `props/` 与 `layout.json`。
   - **跑 `art:init` 之前**务必先确认已执行 `art:sync`，否则 `props/` 中的旧图会覆盖母版手修内容。如果只改了墙/地砖 Tile，永远用无损的 `art:repave`。
3. **静态底座与多帧动画严格拆层（防亚像素微抖）**
   - 任何带固定外壳/底座的动态物件（如壁灯、悬浮水晶），必须把静态底座放在 `20_furniture`（1 帧），把真正会动的部分拆到 `40_lights_and_screens`（4 帧独立精灵图）。否则在非整数缩放浏览器下，CSS Sprite Sheet 水平平移会让静态外壳发生 0.5px 抖动。
4. **移动家具后的光影/联动对齐**
   - 导出脚本已自动从六大对应家具图层的实时 Alpha 生成 `hotspots.png`（热点和描边自动跟随家具移动）。
   - 如果后续再移动家具位置，记得同步挪动其关联层（例如移动公告板同步挪 3 张便签；移动书柜/大剑/法杖/黑板后同步刷新 `room-ambient`、`floor-shade`、`lamp-rim`、`window-rim`、`crystal-glow`、`mood-shade`）。
5. **四周 Tiled 无缝延展边界对齐参数（不可破坏）**
   - `room-ambient.png` 第 0 行（`y = 0`）必须保持全宽统一 `rgba(7, 11, 20, 62)`（约 `24.3%`），与 `src/style.css` 中 `.study-ext-top::after` 接缝起始值精确匹配。
   - `floor-shade.png` 的左右边缘列（`x = 0, 639`）会被 `pave-floor.lua` 烘焙到 `side-left.png` / `side-right.png`，底行（`wy = 359`）须平滑收至 `alpha ≈ 10`（约 `4%`）以衔接 `.study-ext-bottom::after`。
   - 地毯（`prop_rug`）与地面窗光（`prop_window_light`）必须停在 `y ≤ 355` 内，且避开右下页脚文字安全区。
6. **房间一点透视相机与冷石色板常数**
   - 透视参数（定义在 [`scripts/pave-floor.lua`](../scripts/pave-floor.lua)）：`VX = 320`, `VY = 60`, `Y_WALL = 302`, `FX = 242 / 36`, `FZ = 1520`, `ROW_PITCH_Z = 0.215`。
   - 墙体与门窗石雕统一 8 色冷青灰调色板 `WALL_PAL`：
     `#0d111b` / `#181e29` / `#252d38` / `#333b47` / `#424a54` / `#535b63` / `#697076` / `#838781`。
   - 便签（`14×13`）内容计划后续并入 News，**不做**特殊触控热区偏移覆盖。

---

## 4. 完整图层栈与渲染顺序速查

| 顺序 | Aseprite 图层 / 组 | 运行时 `zIndex` | 包含内容与帧时长 |
| --- | --- | --- | --- |
| 1 | `00_room_base` | 底图 | `study.png`（石墙 `0..291`、凿石踢脚 `292..301`、透视地砖 `302..359`） |
| 2 | `02_floor_decor` | `0`（最先） | `prop_rug`（暗酒红磨损透视旧地毯，`80,307`，位于阴影与壁灯光之下） |
| 3 | `05_atmosphere` | `0` | `prop_room_ambient`（全墙压暗+Contact AO）、`prop_floor_shade`（全地冷影+接触影） |
| 4 | `08_back_light` | `0` | `prop_wall_lamp_glow`（砖面壁灯暖光+纯径向地面暖光）、`prop_window_bounce`（窗周砖面漫反射）、`prop_window_light`（双尖拱透视暖金地光） |
| 5 | `10_beyond` | `0` | `prop_window_view`（晴空、远山绿谷、右侧浮空哥特城堡） |
| 6 | `20_furniture` | `1–4` | `prop_window_frame` (`z:1`)；`prop_door` / `prop_chalkboard_frame` / `prop_noticeboard` / `prop_supply_box` / `prop_greatsword` / `prop_staff` / `prop_desk` / `prop_bookcase` (`z:2`)；`prop_wall_lamp` / `prop_computer` / `prop_book` / `prop_inkwell` / `prop_crystal_stand` (`z:3`)；`prop_desk_chair` / `prop_chalkboard_eraser`（交互热区 `priority: 16`）(`z:4`) |
| 7 | `30_chalkboard` | `3` | `prop_chalkboard_d1`（节点曲线爆破图，默认可见）与 `prop_chalkboard_d2`（Poncelet 闭链图，母版默认隐藏防 `preview.png` 叠图）；由 `chalkboard-eraser` 点击循环切换 |
| 8 | `35_notice_papers` | `4` | 可读便签（当前为 `Seminars`，点击弹短文） |
| 9 | `40_lights_and_screens` | `4` | 3 处独立 4 帧微动画：`prop_wall_lamp_flame`（`280ms`）、`prop_crystal_float`（`520ms`）、`prop_monitor_pulse`（`900ms`） |
| 10 | `45_front_light` | `5` | `prop_lamp_rim`、`prop_window_rim`、`prop_crystal_glow`（严格 Z-buffer 裁切） |
| 11 | `50_atmosphere_fg` | `6` | `prop_mood_shade`（角落家具深影与墨水瓶贴桌阴影，避开发光区与书柜水晶暗格） |
| 12 | `99_hotspot_mask` | 隐藏 | 六栏目颜色掩膜回退备份（导出时优先读取六家具实时 Alpha） |
| 13 | `_ref_reference` | 隐藏 | 缩放后的 `reference.jpg` 参考底图（导出脚本自动忽略） |

---

## 5. 下一步接力施工包：Step 2.4（场景微交互与动态氛围）

回到项目后，直接按以下技术落点开工即可：

1. ~~**黑板多幅数学图点击切换**~~（**已完成**：已打通 `chalkboard-diagram` 多状态联合包围盒导出、`chalkboard-eraser` 独立交互热区、`cycle-prop` 切换 + CSS 擦除重绘动效 + `localStorage` 记忆；后续扩充 `d3`/`d4` 的步骤已沉淀到 [guides/EDITING_GUIDE.md](guides/EDITING_GUIDE.md)）
2. ~~**替换门外占位图 & 全屏门外风景视图**~~（**已完成**：定稿 `public/art/study/outside/sky-islands.jpg` 并移除 `outside.svg`，新增 `src/outsideScenes.ts` / `src/outsideView.ts` 与全屏 `.outside-stage` UI，详情见 [design/OUTSIDE_SCENE_DESIGN.md](design/OUTSIDE_SCENE_DESIGN.md)）
3. **窗外轻度动态氛围 & 壁灯上方光晕精修（Step 2.4 收尾两项）**
   - 在 `10_beyond` 内拆出独立云层（用 `window-frame` `zIndex = 1` 作天然石窗框遮罩，在 `window-view` `zIndex = 0` 之上用极慢 CSS 位移渲染 1× 像素云层），并顺手细化窗内浮空城堡呼应门外 `sky-islands.jpg`；
   - 精修壁灯上方光晕（`prop_wall_lamp_glow` 上沿与 `prop_lamp_rim` 上部），让开灯/关灯对比下的砖面暖光衰减更自然。
4. ~~**壁灯开关与彩蛋物件反馈**~~（**已完成**：新增 [`src/roomInteractions.ts`](../src/roomInteractions.ts) 与 `#study-inspect-bar`，利用 `ExtraHotspotSpec.maskPropId` 零 Aseprite 提取精准轮廓，落地壁灯三层光影开关、孽刃冷银闪光+台词、法杖↔水晶跨屋共振、水晶三色循环、羽毛笔轻颤与古书批注短评）
5. ~~**显示器屏幕动态**~~（**已完成**：新增 [`src/monitorScreens.ts`](../src/monitorScreens.ts) + [`src/monitorView.ts`](../src/monitorView.ts)，以纯前端 `58×33` Canvas 覆盖电脑玻璃内框并经 `ExtraHotspotSpec` 接入 `src/study.ts` 统一命中掩膜，内置 LaTeX 终端 / 空洞骑士 / 超级马里奥 1-1 / 渎神 / EVA-01 & MAGI 五个像素频道并支持直接向 `public/art/study/screen/` 添加外部 GIF/PNG，零 Aseprite 维护）
6. ~~**极轻界面音效**~~（**已完成**：新增 [`src/sfx.ts`](../src/sfx.ts) Web Audio 合成音效，与 [`src/music.ts`](../src/music.ts) 共用页脚同一开关并移除切标签页自动关闭，涵盖弹窗、房门、黑板擦、显示器、壁灯与全部彩蛋物件）

### 阶段三（v1.0 上线前收尾，独立页底座已落地，其余等 2.4 定稿后统一做）
- **独立页面（Phase 1+2 已完成，Phase 3 按需扩展）**：已完成 `vite.config.mjs` 多页自动扫描、暗色石室 TUI 皮肤（`VT323` + `EB Garamond` + 本地 KaTeX）及首站 [`Seminars/Fall26/dynamics-on-projective-spaces.html`](../Seminars/Fall26/dynamics-on-projective-spaces.html) 与首页闭环；后续按需扩充 Notes/Research 合集与模板/作品页，详见 [design/STANDALONE_PAGES_DESIGN.md](design/STANDALONE_PAGES_DESIGN.md)；
- 替换 [`public/favicon.svg`](../public/favicon.svg) 与占位背景音乐 [`public/audio/study/medieval-abbey.mp3`](../public/audio/study/medieval-abbey.mp3)（并压缩体积至 `~1.5 MB`）；
- 分离公告板便签美术与正文内容（避免改字必开 Aseprite）；
- 审校 [`content/home/`](../content/home/) 下五个栏目的真实文案与外链，并统一 `Side quests` / `Side Quests` 大小写；
- 按需清理 [`package.json`](../package.json) 中未使用的 `@fontsource/cinzel`（及若后续不用的 `@fontsource-variable/space-grotesk`；`eb-garamond` 已在独立页启用）。

---

## 6. 项目文档地图（入口 / Guides / Design 分离）

| 分类 | 文档 | 什么时候看它 |
| --- | --- | --- |
| **总入口** | [**docs/HANDOFF.md**](HANDOFF.md)（本文） | **隔一段时间回来第一时间看**：当前状态、铁律、图层栈、下一步施工入口 |
| **总入口** | [**docs/ROADMAP.md**](ROADMAP.md) | 查各阶段勾选进度、后续灵感与 Non-goals 边界 |
| **Guide** | [**docs/guides/EDITING_GUIDE.md**](guides/EDITING_GUIDE.md) | 要进 Aseprite 改图、挪坐标、加便签、加黑板图、改 Tile、换 UI 框或改栏目 HTML 时查操作手册 |
| **Guide** | [**docs/guides/NODEJS_GUIDE.md**](guides/NODEJS_GUIDE.md) | 想理清项目里哪些文件/命令归 Node.js、Vite、`tsc` 还是 Aseprite Lua 接管时看 |
| **Design** | [**docs/design/ARCHITECTURE.md**](design/ARCHITECTURE.md) | 要改前端运行时（`src/study.ts`、`src/hotspotMask.ts`、弹窗、四周延展带、透视算法或 `cycle-prop`）时查实现原理 |
| **Design** | [**docs/design/ART_DIRECTION.md**](design/ART_DIRECTION.md) | 查视觉主题、三光源色板、材质规范与物件设计基准 |
| **Design** | [**docs/design/TILED_AND_LAYOUT_PLAN.md**](design/TILED_AND_LAYOUT_PLAN.md) | 回顾多比例扩屏（方案 A + 策略 1）与墙地 Tiled 精修设计方案 |
| **Design** | [**docs/design/OUTSIDE_SCENE_DESIGN.md**](design/OUTSIDE_SCENE_DESIGN.md) | 查门外全屏像素风景改造、窗景联动、大画幅像素渐进方案与阶段四多风景/动态/主角兼容架构 |
| **Design** | [**docs/design/INTERACTIONS_AND_EASTER_EGGS.md**](design/INTERACTIONS_AND_EASTER_EGGS.md) | 查孽刃 B2 定稿与试稿归档、全屋 A+B+C 彩蛋台词栏、壁灯开关与跨物件联动设计方案 |
| **Design** | [**docs/design/STANDALONE_PAGES_DESIGN.md**](design/STANDALONE_PAGES_DESIGN.md) | 查独立页面（Seminars / Notes 合集 / 专题页）的 Vite MPA 架构、暗色石室 TUI 皮肤与本地 KaTeX 公式方案 |
| **项目概览** | [**README.md**](../README.md) | 仓库对外总览与快速上手说明 |
