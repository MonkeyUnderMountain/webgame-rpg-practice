# 修改指南

先启动[本地开发服务器](../README.md#run-locally)（`npm.cmd run dev`），打开 Vite 打印的本地地址。首页 `/` 就是 640×360 核心书房（非 16:9 屏幕四周自动无缝延展）。

---

## 0. 美术资源的三层双向管理模型（Aseprite 优先，无损防覆盖）

本项目的美术资产按 **「单件 1× 原稿 ↔ Aseprite 整屋母版 → 3× 网页成品」** 管理，现在已打通**双向同步与无损重铺**，你可以放心直接在 `study-master.aseprite` 里手修像素或拖动物件位置：

```text
【第 1 层：1× 原稿与坐标备份】artwork/study/
  ├── room/tiles/      墙砖、踢脚、地砖纹理（1× 小块）
  ├── room/props/      每个家具、氛围、光影、动画帧的 1× 单件原图
  ├── room/layout.json 由 art:sync 自动记录的各零件实时 (x, y) 坐标、便签与自定义图层
  ├── ui/              弹窗框、关闭按钮、标签框的 1× 原图
  └── references/      参考图（不参与运行）
         │  ▲
         │  │ npm.cmd run art:sync   (把你在母版里手修的 1× 像素与新坐标回写到 props/ + layout.json)
         │  │ npm.cmd run art:repave (只重铺墙地并无损替换母版里的 00_room_base，绝不动其他图层！)
         ▼  │ npm.cmd run art:init   (按 props/ + layout.json 重建母版)
【第 2 层：1× 整屋创作母版】artwork/study/room/study-master.aseprite  ← 日常直接在这里改最顺手！
  └── 640×360 整屋工程：物品、氛围、背光、前景受光彻底拆层，支持直接画画、挪位置、预览动画
         │
         │  npm.cmd run art:export   (拆层 + 按家具实时 Alpha 自动重算热点掩膜 + 3× 导出 + 写清单)
         ▼
【第 3 层：3× 网页成品】浏览器只读这里！          ← 不要手改，下次导出会被覆盖
  ├── public/art/study/study.png        (1920×1080 纯墙地底图)
  ├── public/art/study/preview.png      (1920×1080 含全部家具与光影的完整预览图)
  ├── public/art/study/hotspots.png     (640×360 实时跟随家具自动生成的热点掩膜)
  ├── public/art/study/props/*.png      (3× 零件与多帧横向精灵图)
  ├── public/art/study/tiles/*.png      (3× 四周扩屏延展图)
  ├── public/art/study/ui/*.png         (3× 像素 UI 框)
  └── src/study-scene.json              (所有零件坐标、宽高、zIndex、帧数与帧时长)
```

### 日常修改速查表

| 你想做什么 | 去改哪里 | 运行命令 |
| --- | --- | --- |
| **在整屋里直接手修像素、挪家具位置、改便签或加新 `prop_*` 图层（最推荐）** | 直接开 `artwork/study/room/study-master.aseprite` 修改并 `Ctrl+S` | 1. 跑 `npm.cmd run art:export` 立刻在浏览器预览（热点与轮廓自动跟着家具移动！）<br>2. 修满意后跑一次 `npm.cmd run art:sync` 把 1× 像素和最新坐标回写到 `props/` 与 `layout.json` |
| **改石墙 / 踢脚 / 地砖 Tile 或透视角度** | 改 `artwork/study/room/tiles/` 或 `scripts/pave-floor.lua` | `npm.cmd run art:repave`（**无损！**只替换母版里的 `00_room_base`，保留你手修的所有家具与坐标） |
| **改弹窗边框、关闭按钮、悬停标签框** | 改 `artwork/study/ui/` | `npm.cmd run art:export` |
| **需要从单件 `props/` + `layout.json` 彻底重建母版** | 确认已跑过 `art:sync` 或改好 `props/` | `npm.cmd run art:init` |

---

## 1. 用 Aseprite 修改像素零件、帧动画与热点掩膜

唯一主工程是 [`artwork/study/room/study-master.aseprite`](../artwork/study/room/study-master.aseprite)（`640×360`，`3×` 导出，4 帧循环，每帧 `180ms`）。它由底图、原生尺寸零件和参考图重建（全部家具在 [`scripts/init-study-master.lua`](../scripts/init-study-master.lua) 中统一应用 `SHIFT_Y = 24` 下移，使墙脚落在 `y = 302`）；缩放后的参考图保存在隐藏层 `_ref_reference`。

### 图层结构

| 图层 / 图层组 | 职责分类 | 作用 |
| --- | --- | --- |
| `00_room_base` | 基础建筑 | 石砖墙（`y=0..291`）、凿石踢脚条石（`y=292..301`）与一点透视石砖地面（`y=302..359`） |
| `02_floor_decor` | 地面织物 | 一点透视磨损暗酒红旧地毯（`prop_rug`），位于氛围阴影与壁灯光之下，自然承接真实阴影与暖反光 |
| `05_atmosphere` | **氛围（背）** | 暗黑哥特冷暗环境压暗与全屋墙地接触阴影（`prop_room_ambient`、`prop_floor_shade`），不含彩色光源 |
| `08_back_light` | **光照（背）** | 墙地受光：砖面壁灯暖光+纯径向地面暖光（`prop_wall_lamp_glow`）、窗周砖面日光漫反射（`prop_window_bounce`）、透视地面窗光（`prop_window_light`） |
| `10_beyond/prop_window_view` | 窗外远景 | 晴空、浮空尖塔城堡、雪山与绿谷河流（后续可按晴天/黄昏/星空切换） |
| `20_furniture` | **纯净物品** | 纯固有材质的窗框、门、黑板框、公告板、纸箱、静态铁艺壁灯壳、横挂哥特大剑（含锻铁壁挂托架）、笔直落地铁座辉石法杖、书桌、电脑、古书、墨水瓶羽毛笔、转椅、哥特书柜（含顶冠/底层卷轴/第 3 层书顶黄铜四面体），以及书柜第 3 层的静态水晶杯座（`prop_crystal_stand`） |
| `30_chalkboard/prop_chalkboard_d1` | 黑板内容 | 黑板上的 Thales 定理粉笔图（Step 2.4 将扩展多图状态） |
| `35_notice_papers` | 可读便签 | 三张可读便签；图层名是标题，User Data 是正文 |
| `40_lights_and_screens` | 独立微动画 | 三处独立四帧微动效：壁灯火苗（`prop_wall_lamp_flame`，`280ms`）、书柜第 3 层悬浮八面体水晶（`prop_crystal_float`，`520ms`）与屏幕光点（`prop_monitor_pulse`，`900ms`） |
| `45_front_light` | **光照（前）** | 家具前景受光高光（`prop_lamp_rim`、`prop_window_rim`、`prop_crystal_glow`，按 Z-Buffer 严格裁切遮挡） |
| `50_atmosphere_fg` | **氛围（前）** | 角落家具同源暗黑哥特前景深影（`prop_mood_shade`，自动避开窗景、火苗、屏幕与书柜水晶暗格） |
| `99_hotspot_mask` | 热点备份 | 默认隐藏；`art:export` 已自动按家具实时 Alpha 生成 `hotspots.png`，仅在缺图层时回退读取此层 |

### 六个栏目热点

`99_hotspot_mask` 里的颜色和物件一一对应：

| 栏目 | 颜色 | 掩膜来源 |
| --- | --- | --- |
| News | `58, 215, 255` | 公告板 |
| Research | `89, 226, 138` | 黑板框 |
| About | `255, 210, 122` | 书桌 + 椅子 |
| Notes | `255, 154, 120` | 书柜框 |
| Side quests | `214, 140, 255` | 纸箱 |
| Look outside | `255, 122, 168` | 木门 |

颜色与对应家具图层定义在 [`scripts/export-study.lua`](../scripts/export-study.lua) 的 `SECTION_SPECS`。现在 **`art:export` 会直接读取 `study-master.aseprite` 中六大对应家具图层的实时 Alpha 自动生成 `hotspots.png` 与包围盒**——在 Aseprite 里直接挪动门、黑板、书柜、桌椅、公告板或纸箱后，无需手动重涂 `99_hotspot_mask`，点击热区与青蓝描边都会自动跟过去！

三张便签不涂在掩膜层：它们是独立图层，导出后由前端读取 PNG 的 Alpha 生成命中区和轮廓，并盖在公告板之上。所有悬停标签统一显示在物件正上方。

### 修改或新增零件

1. 用 Aseprite 打开 `artwork/study/room/study-master.aseprite`。
   - 按 **`Enter`** 预览 4 帧动画；用眼睛图标切换隐藏层。
   - 新增独立零件时，新建以 `prop_` 开头的图层，在 640×360 画布对应位置绘制；导出脚本会自动发现并写入场景清单。
2. 保存 `.aseprite` 后运行：
   ```powershell
   npm.cmd run art:export
   ```
   导出脚本 [`scripts/export-study.lua`](../scripts/export-study.lua) 会：
   - 将 `00_room_base` 按 `3×` 导出为 `study.png`（`1920×1080`）；
   - 将全部可见家具、光影、便签与第 1 帧动画合成并按 `3×` 导出为 `preview.png`（`1920×1080`，自动隐藏 `99_hotspot_mask` 与 `_ref_*` 参考层，供 `og:image` 与美术对比）；
   - 读取六大对应家具图层的实时 Alpha 自动合成 `hotspots.png`（640×360）并计算六栏目包围盒（仅在缺图层时回退读取 `99_hotspot_mask`）；
   - 裁剪每个非空零件的透明边，按 `3×` 导出单张 PNG 或多帧横向精灵图到 `public/art/study/props/`；
   - 将 `artwork/study/room/tiles/` 中的四周延展图按 `3×` 导出到 `public/art/study/tiles/`；
   - 将 `artwork/study/ui/*.png` 按 `3×` 导出到 `public/art/study/ui/`；
   - 自动更新 [`src/study-scene.json`](../src/study-scene.json)。
3. 其他三条常用管线命令：
   ```powershell
   npm.cmd run art:sync     # 把母版里手修的 1× 像素与最新坐标回写到 props/ 与 layout.json
   npm.cmd run art:repave   # 从 tiles/ 重铺底图与透视延展带，无损只替换母版里的 00_room_base 再导出
   npm.cmd run art:init     # 从 props/ + layout.json 重新组装母版并导出
   ```

### 便签、动画与书柜

- **便签**：打开 `35_notice_papers`，复制任意一张纸片的**整个图层**，在第 1 帧移到软木板上。图层名是标题，**Layer Properties → User Data** 是正文（支持换行和中文）；隐藏或删除图层即可取下。
- **动画与光**：铁艺壁灯灯壳（`20_furniture/prop_wall_lamp`）与水晶底座（`20_furniture/prop_crystal_stand`）均为纯静态 1 帧，对应的四帧火苗（`prop_wall_lamp_flame`）与悬浮水晶（`prop_crystal_float`）以及屏幕光点（`prop_monitor_pulse`）拆在 `40_lights_and_screens` 独立播放，彻底避免非整数缩放下精灵图平移引起静态外壳微抖。每帧速度由 `scripts/export-study.lua` 的 `durationMs` 控制（壁灯火苗 `280ms`，悬浮水晶 `520ms`，屏幕光点 `900ms`）。
- **书柜**：展开 `20_furniture/prop_bookcase` 可逐层挪动书组或第 3 层平装书顶的黄铜四面体，整个书柜统一导出为一张 `props/bookcase.png`；第 3 层右侧暗格的悬浮水晶由 `prop_crystal_stand`、`prop_crystal_float` 和 `prop_crystal_glow` 三层叠加呈现。

---

## 2. 修改墙面、踢脚线与一点透视地面（Tiled 素材）

核心底图与四周延展带都由 [`scripts/pave-floor.lua`](../scripts/pave-floor.lua) 根据 [`artwork/study/room/tiles/`](../artwork/study/room/tiles/) 下的三份 1× 源图统一生成：

| 源素材（1×） | 作用 | 说明 |
| --- | --- | --- |
| `wall-tile.png` | 无缝石砖墙循环块 | 同时用于核心墙面（`y=0..291`）、左右延展墙面与上方延展带 |
| `plinth-stones.png` | 10px 凿石踢脚条石 | 贴在 `y=292..301`，衔接冷灰石墙与暖灰地面 |
| `floor-pavers.png` | 8 块 `32×32` 世界 UV 石砖纹理 | 按 `FLOOR_PAL` 8 阶灰岩色阶投影到地面与左/右/下连续透视延展带（`side-left` / `side-right` 自动叠加 `props/floor-shade.png` 边缘冷影以消除 21:9 亮度分界） |

调整方式：
- **微调材质/石纹**：直接用 Aseprite 打开上述三张 1× PNG 修改并保存，再跑 `npm.cmd run art:repave`。
- **微调透视角度或砖块大小**：打开 [`scripts/pave-floor.lua`](../scripts/pave-floor.lua) 修改顶部的相机常数：
  - `VY`（默认 `60`）：调大让透视更陡、调小让砖缝更平缓；
  - `FX`（默认 `242 / 36`）：控制砖块宽度（分母越大，地砖越宽）；
  - `ROW_PITCH_Z`（默认 `0.215`）：控制砖块纵深（值越大，每排地砖越厚、排数越少）。
  改完运行 `npm.cmd run art:repave` 即可同步重算核心底图与 `side-left` / `side-right` / `floor-bottom-tile`。

---

## 3. 修改像素 UI 边框与单栏目弹窗皮肤

1× UI 像素源稿位于 [`artwork/study/ui/`](../artwork/study/ui/)，由 `art:export` 按 3× 导出到 `public/art/study/ui/`：

| 素材 | 1× 尺寸 | 用途 |
| --- | --- | --- |
| `panel-frame.png` | `32×32`（四角切片 `12`，3× 对应 `slice=36`） | 主弹窗九宫格像素框（含外探哥特角与实色深青黑内底） |
| `panel-close.png` | `22×11`（左 `11×11` 常态、右 `11×11` 悬停） | 弹窗右上角关闭按钮双态精灵图 |
| `label-frame.png` | `16×16`（四角切片 `5`，3× 对应 `slice=15`） | 物件悬停标签九宫格细框 |

如需为某个栏目（如 `research` 黑板风、`notice` 便签纸风）设计独立弹窗皮肤：
1. 在 `artwork/study/ui/` 新增一张 `32×32` 九宫格图（如 `panel-research.png`），运行 `npm.cmd run art:export`；
2. 在 [`src/style.css`](../src/style.css) 的弹窗区按 `data-panel` 覆盖变量即可：
   ```css
   .panel[data-panel="research"] {
     --panel-frame: url('/art/study/ui/panel-research.png');
     --panel-accent: #89e28a;
   }
   ```

---

## 4. 修改栏目正文、门外风景与背景音乐

- **五个学术栏目**：直接编辑 [`content/home/`](../content/home/) 下对应的 HTML（`profile.html`、`notes.html`、`news.html`、`research.html`、`quests.html`），刷新后检查物件点击、顶部导航和 `#hash` 锚点。
- **门外风景**：替换 [`public/art/study/outside.svg`](../public/art/study/outside.svg)（推荐 16:9 横图），并更新 [`index.html`](../index.html) 中 `#door-dialog` 内的 `<img>` 与 `<figcaption>`。
- **背景音乐**：替换 [`public/audio/study/medieval-abbey.mp3`](../public/audio/study/medieval-abbey.mp3) 时同步更新 `<audio>` 源文件、页脚署名和 [`CREDITS.md`](../CREDITS.md)。

---

## 5. 验收与构建

1. 刷新首页，检查六处初次微光提示；用鼠标悬停或 Tab 确认六个热点、三张便签的轮廓与正上方像素标签。
2. 逐个点击 News、Research、About、Notes、Side quests、三张便签和木门；确认弹窗像素边框、`×` 按钮默认无聚焦外框、`Esc` 关闭和网址锚点。
3. 拉宽（21:9）和拉高（16:10 / 4:3 / 竖屏桌面）浏览器窗口，确认四周延展带与透视地砖严丝合缝、无黑边与回卷错位。
4. 访问 `?debug=hotspots` 检查 640×360 合成掩膜。
5. 运行构建：
   ```powershell
   npm.cmd run build
   ```

早期概念、像素测试和手描工程保留在 [`artwork/study/archive/`](../artwork/study/archive/)，不参与运行或导出。
