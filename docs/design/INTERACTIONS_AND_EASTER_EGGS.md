# 场景交互、彩蛋物件与联动系统设计（Interactions & Easter Eggs）

> **当前进度**：**全屋 A+B+C 彩蛋框架、6 件彩蛋物件（壁灯开关 / 孽刃 / 法杖↔水晶共振 / 水晶三色 / 羽毛笔 / 古书）、显示器 5 频道动态与 Web Audio 界面音效已全部实装上线**（[`src/roomInteractions.ts`](../../src/roomInteractions.ts) + [`src/sfx.ts`](../../src/sfx.ts)）。

这份文档记录孽刃 B2 的美术定稿、多频道显示器动态、全屋彩蛋物件交互（A 调查台词栏 + B 物件微反馈 + C 跨物件联动）与零素材 Web Audio 音效设计。[项目路线图](../ROADMAP.md)

---

## 1. 核心设计原则

1. **零干扰主栏目**：六大主栏目（`News` / `Research` / `About` / `Notes` / `Side quests` / `Look outside`）始终是首屏核心体验；彩蛋物件只落在主栏目空白区或极小局部高优先级叠压区，不弹阻塞式大窗，不放显眼任务提示或收集进度条。
2. **美术与文案彻底解耦（改台词不必开 Aseprite）**：
   - Aseprite 与 [`scripts/export-study.lua`](../../scripts/export-study.lua) 只负责导出可交互零件的 PNG、坐标、`interactive: true`、`priority` 与 `outline`；
   - 所有彩蛋台词、微动效类型、开关组和联动规则集中写在纯前端配置模块（规划为 `src/roomInteractions.ts`），改一句台词 300ms 热更新，彻底避免为改字重跑 Aseprite。
3. **借力三层分离，零额外美术即可做出真实光影机关**：由于房间严格做到了「纯材质 / 氛围 / 定向光」拆层，像壁灯开关只需同步显隐火苗 + 砖面暖光 + 边缘反光三个已有图层，就能让半间石室真实明暗切换。
4. **严格无障碍与克制动效**：所有微动效均遵循 `@media (prefers-reduced-motion: reduce)`；台词栏使用 `role="status" aria-live="polite"`，键盘 `Tab + Enter` 与鼠标点击体验一致。

---

## 2. 全屋彩蛋物件地图与热区安全表

基于 `640×360` 逻辑画布与当前 [src/study-scene.json](../../src/study-scene.json) 实测坐标：

| 物件 | 图层 / `prop.id` | 热区冲突评估 | 建议 `priority` | 规划交互（A + B + C） |
| --- | --- | --- | --- | --- |
| **黑板擦** *(已完成)* | `chalkboard-eraser` | 极小叠压在 `research` 底槽左下 | `16` | `cycle-prop` 循环切黑板数学图 + 擦除重绘动效 + `localStorage` |
| **孽刃（Mea Culpa）** *(已完成)* | `greatsword` | 位于六个栏目热区之外。可见像素包围盒为 `x=137..252`、`y=218..242` | `14` | **A** 底部台词栏（含暗室限定句）+ **B** 剑身冷银闪光 + 冷金属泛音轻鸣 |
| **辉石星象法杖** *(已完成)* | `staff` | **完全空白区，零冲突**（`264..279, 224..308`） | `14` | **B** 杖顶辉石脉冲微光 + **C** **130ms 延迟与书柜悬浮水晶跨屋共振闪亮 + 双音风铃** |
| **铸铁壁灯** *(已完成)* | `wall-lamp` | **完全空白区，零冲突**（`111..128, 127..166`） | `14` | **B** 一键开关灯（切换熄灭熏黑玻璃灯壳 `wall-lamp-off.png`，并同步显隐 `wall-lamp-flame` / `wall-lamp-glow` / `lamp-rim` 存 `localStorage`，不弹调查栏）+ **C** 触发全屋暗室状态 |
| **悬浮青蓝水晶** *(已完成)* | `crystal-float` | 极小叠压在 `notes` 书柜第 3 层右格（< 2% 面积） | `16` | **B** 轻跃脉冲 + 青蓝 / 淡紫 / 暖金三色循环（`--crystal-tint` 存 `localStorage`）+ **C** 响应法杖共振 |
| **显示器** *(已完成)* | `computer`（`58×33` 玻璃内框 / `62×37` 屏幕框） | 屏幕框（`363..424, 198..234`）在 `about` 书桌（`y ≥ 240`）之上，**实测 100% 零冲突** | `16` | **B** 已通过 [`src/monitorScreens.ts`](../../src/monitorScreens.ts) + [`src/monitorView.ts`](../../src/monitorView.ts) 接入 `src/study.ts` 统一命中掩膜，实现 5 频道点击切换（LaTeX 终端 / 空洞骑士 / 马里奥 1-1 / 渎神 / EVA-01 & MAGI + 外挂 GIF 槽位）+ CRT 切台闪光与咔哒声 |
| **墨水瓶 & 羽毛笔** *(已完成)* | `inkwell` | 位于书桌右缘上方（`y: 230..249`），几乎零冲突 | `16` | **B** 羽毛笔轻颤一下 + 玻璃笔尖微声 |
| **翻开的古书** *(已完成)* | `book` | 贴近书桌面上沿（`y: 237..255`），面积小 | `16` | **A** 书页几何草图/书签批注短评（含暗室限定句）+ 翻页沙声 |
| **黄铜四面体** *(可选)* | 需从 `prop_bookcase` 拆出独立层 | 极小叠压在书柜第 3 层左书顶 | `16` | **A** 3-simplex / 柏拉图立体短评 + **B** 轻微黄铜反光 |

---

## 3. A + B + C 三层机制设计

### A · 底部 RPG 像素调查台词栏（Inspect Bar）
- **定位与样式**：固定悬浮在 `#study-view` 底部居中（桌面避开右下角 `footer` 文字；手机竖屏贴在 `#study-scene` 底缘），采用冷青蓝细边框 + 深青黑实底（与 `#music-toggle`、`.outside-back` 同源 `--px` 像素风格）。
- **内容格式**：`[物件名]  一句简短英文台词`（例如 `Mea Culpa · Hung beneath the slate in penance for every dropped minus sign.`）。
- **交互节奏**：
  - 点击同一物件 → 顺次轮换 `lines` 里的下一句并重置倒计时；
  - 默认约 **`3.8s`** 后柔和淡出消失；点击台词栏本身、打开任意主弹窗或按 `Esc` 立即收起；
  - 与黑板擦一致：鼠标点完后自动 `blur()` 热点，避免移走鼠标后标签粘滞；键盘 `Tab + Enter` 保留焦点便于连按。

### B · 物件专属物理 / 魔法微反馈（Micro-Effects & Toggles）
在前端用极轻的 **CSS 状态类 + 图层组显隐** 实现，不增加复杂 canvas 引擎：

1. **瞬时微反馈（`pulseEffect`）**：给目标 `.study-prop-<id>` 加上短暂类名（`animationend` 自动移除，连续点击用 `offsetWidth` 强制重排重播）：
   - `effect-glint`（孽刃）沿剑身斜掠一道冷银光泽（`brightness` + 细微扫光）。
   - `effect-resonance`（法杖 / 悬浮水晶 / 水晶辉光）：极轻的青蓝光晕脉冲（`drop-shadow` + 微幅上浮）；
   - `effect-wiggle`（羽毛笔）：`±3deg` 轻颤一下。
2. **图层组开关（`toggle-group`）**：专用于壁灯等会同时改变多张图层的机关：
   - 点击 `wall-lamp` 时，同时切换 `['wall-lamp-flame', 'wall-lamp-glow', 'lamp-rim']` 三个已挂载零件容器的 `hidden` 状态，并写入 `localStorage`（如 `study.toggle.wall-lamp`）。
3. **多画面循环**：黑板擦通过 `cycle-prop` 切换多状态 PNG（已完成）；显示器已采用脱离 Aseprite 的 `58×33` 多频道模块（[`src/monitorScreens.ts`](../../src/monitorScreens.ts) + [`src/monitorView.ts`](../../src/monitorView.ts)），并通过 `ExtraHotspotSpec` 接入统一命中掩膜（已完成）。

### C · 跨物件联动彩蛋（Room State & Cross-Prop Triggers）
通过一个极轻量的房间运行时状态对象把少数道具串成“活着的小世界”：

```ts
export type RoomMoodState = {
  lampOn: boolean;
  chalkboardState: string; // 例如 'diagram_1' | 'diagram_2'
};

export type RoomInteractionSpec = {
  /** 覆盖或补充点击时展示的调查台词（可按房间实时状态动态选句） */
  inspect?: (state: RoomMoodState, clickCount: number) => string | undefined;
  /** 点击自身时播放的 CSS 微动效类名 */
  selfEffect?: string;
  /** 联动其他零件同步播放微动效（例如点法杖 -> 书柜水晶共振） */
  triggerEffects?: Array<{ targetId: string; effectClass: string; delayMs?: number }>;
  /** 开关一组零件图层显隐（例如壁灯控制火苗 + 墙光 + 边缘反光） */
  toggleGroup?: { storageKey: string; targets: string[]; stateKey?: 'lampOn' };
};
```

**精选 3 处克制联动（少而精，不喧闹）**：
1. **法杖 ↔ 水晶魔力共鸣**：点击纸箱旁的 `staff` → 杖顶辉石轻亮（`0ms`）→ 延迟 `120ms` 后，最右侧书柜第 3 层的 `crystal-float` 与 `crystal-glow` 同步轻闪共振一次！
2. **壁灯开关 ↔ 暗室限定台词**：关掉 `wall-lamp` 后，`state.lampOn = false`；此时再去点 `greatsword` 或 `crystal-float`，有专属暗室短评（例如暗室里辉石水晶格外醒目、壁灯熄灭后黑板显得更神秘）。
3. **孽刃 Mea Culpa ↔ 黑板当前图联动**：点击黑板正下方的 `greatsword` 时读取 `state.chalkboardState`——挂着爆破图（`diagram_1`）时偶尔吐槽解奇点，挂着 Poncelet 闭链（`diagram_2`）时偶尔吐槽闭链周期！

---

## 4. 孽刃（Mea Culpa）定稿与试稿归档

**B2 已实装为单帧静态物件**（`interactive: false`）。剑柄取自参考图中扭曲者缚于树干的剪影，剑根的两根荆棘分别嵌入上下砖缝。[参考图](../../artwork/study/references/MeaCulpa.webp) · [剑柄对照](../../artwork/study/room/props/candidates/mea-culpa/mea-culpa-b2-hilt.png) · [上墙局部](../../artwork/study/room/props/candidates/mea-culpa/mea-culpa-b2-wall.png)

B2 原稿的画布为 `116×32`，放置在 `(137, 212)`。导出按非透明像素裁切，正式 1× 源图为 `116×25`，左上角为 `(137, 218)`。母版图层名为 `prop_greatsword`，网页物件 `greatsword` 使用 `348×75` 的 3× 贴图。[B2 原稿](../../artwork/study/room/props/candidates/mea-culpa/mea-culpa-b2-1x.png) · [1× 源图](../../artwork/study/room/props/greatsword.png) · [场景清单](../../src/study-scene.json)

早期试稿保存在 [候选目录](../../artwork/study/room/props/candidates/mea-culpa/)。

- **M1（`101×29`）**：经典修长荆棘孽刃 × 锻铁双托架（轻盈贴墙）
- **M2（`106×29`）**：经典荆棘孽刃 × 深胡桃木壁挂展板（与上方黑板框成套，对比度最高）
- **M3（`104×31`）**：不对称展开翼状荆棘护手 + 菱形深红心 + 极克制暗红血槽（《渎神》高阶孽刃辨识度最强）
- **B1（`96×25`）**　银灰剑柄与双铁托的初稿。

---

## 5. 实施进度

- [x] **Step 1 · 彩蛋基础框架与孽刃/法杖**：搭建左下 RPG 调查台词栏（`#study-inspect-bar`）、[`src/roomInteractions.ts`](../../src/roomInteractions.ts) 与 `ExtraHotspotSpec.maskPropId` 零 Aseprite 精准轮廓提取，接入孽刃冷银闪光与法杖↔水晶跨屋共振。
- [x] **Step 2 · 铸铁壁灯开关机关**：接入 `wall-lamp` 三层光影联动开关（`wall-lamp-flame` / `wall-lamp-glow` / `lamp-rim`）与 `localStorage` 记忆，并联动暗室限定台词。
- [x] **Step 3 · 书柜水晶与桌面小物**：上线悬浮水晶青蓝/淡紫/暖金三色循环、墨水瓶羽毛笔轻颤、翻开古书几何批注短评。
- [x] **Step 4 · 极轻界面音效**：新增零外部资源的 Web Audio 合成模块 [`src/sfx.ts`](../../src/sfx.ts)，与背景音乐共用页脚同一枚开关（[`src/music.ts`](../../src/music.ts)，已移除切标签页自动关闭），涵盖弹窗、木门、黑板擦、显示器、壁灯与全部彩蛋。
