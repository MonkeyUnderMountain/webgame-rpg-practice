# 项目路线图（Roadmap）

这份文档用于记录 **Tianle Yang · The Study** 的阶段目标与后续想法。  
状态标记约定：`[x]` 已完成 · `[-]` 进行中 · `[ ]` 计划中 · `[?]` 待定想法  
隔一段时间重新接手时，先看 [**HANDOFF.md（快速恢复与交接指南）**](HANDOFF.md) 可在 1 分钟内无缝续作。

---

## 当前基线（已完成 · 侧视书房初版）

- [x] **640×360 侧视像素书房母版与导出管线**（Aseprite 3× 导出、`study-scene.json` 自动生成、大石板地面重铺脚本）
- [x] **书房核心视觉与两处循环动画**（石墙/石板地、窗景与光影、木门、黑板与 Thales 粉笔图、公告板+3 张便签、桌椅/电脑/书、书柜+四面体、壁灯火苗与屏幕光点）
- [x] **轻量纯静态前端运行时**（零框架依赖、像素掩膜与 Marching Squares 自动金色描边、便签 Alpha 叠加命中、羊皮卷轴弹窗、`#hash` 路由、音乐淡入淡出、`?debug=hotspots`）
- [x] **五个学术栏目初稿**（`About` / `Notes` / `News` / `Research` / `Side quests`）

---

## 阶段一：基础 UI、屏幕适配与导出收尾（已完成）

> 目标：统一 UI 与画面风格，完成多屏幕比例无缝延展，并补齐完整合成预览图导出。

- [x] **整理整体 UI 与美术风格**：统一顶栏、底栏、热点标签、冷青蓝配色、`--px` 像素同步与 `Pixelify Sans + VT323` 字体
- [x] **调整弹窗美术风格**：完成基础青蓝哥特像素九宫格弹窗与关闭按钮，预留 `data-panel` 分栏目扩展口
- [x] **稍稍扩展场景以适应不同屏幕比例 & Tiled 精修**：已完成方案 A（核心 `640×360` 不动 + 四周同倍率 Tiled 无缝延展，16:9 策略 1），含手修石砖墙、凿石踢脚与连续一点透视地面，详见子设计文档 [design/TILED_AND_LAYOUT_PLAN.md](design/TILED_AND_LAYOUT_PLAN.md)
- [x] **多分辨率与触控微调**：完成 8 种桌面/手机视口实测，修复移动端边缘标签防裁切、触屏 `×` 按钮热区、长弹窗 `×` 避让滚动条与 21:9 地板冷影衔接（`14×13` 便签内容后续并入 News，保持简洁不做特殊触控偏移）
- [x] **生成完整合成预览图**：在 `scripts/export-study.lua` 中自动合成并按 3× 导出 `public/art/study/preview.png`（`1920×1080`，含全部可见家具、光影、便签与第 1 帧动画，自动排除掩膜与参考层），同步切换 `index.html` 的 `og:image` 指向该图

---

## 阶段二：美术打磨与让书房“活”起来（进行中：已完成 2.1–2.3，2.4 推进中）

> 目标：围绕「暗黑哥特石塔书库 × 现代数学家反差日常」的统一定调，先重构全局光影与核心家具质感，再落地奇幻道具与轻量微交互。完整美术规范、色板、构图落位与施工细则见 [design/ART_DIRECTION.md](design/ART_DIRECTION.md)。

### Step 2.1（已完成）· 全局光影重构与窗外浮空城堡
- [x] **建立暗黑哥特环境基调与接触阴影**：新增 `props/room-ambient.png` 并升级 `floor-shade.png`，为全屋家具补齐贴墙/贴地接触阴影，同时给四周 `.study-ext-*` 延展带统一「接缝同亮 → 向外渐暗」压暗过渡（不动 `00_room_base` 源砖块，预留阶段四氛围切换）
- [x] **修改挂灯的美术/动画与砖面暖光**：升级 `17×39` 铸铁哥特提灯壁灯，将静态灯壳（1 帧）与独立火苗（4 帧、`280ms`）拆层彻底消除亚像素微抖；重做砖面调制暖琥珀光晕与地面暖反光
- [x] **窗影角度调整与右墙/窗台受光**：按 `vx=320, vy=60` 一点透视重绘双尖拱暖金格栅窗光，同步补齐窗周及右侧石墙日光漫反射
- [x] **窗外远景加回浮空城堡**：在 `window-view.png` 右窗格晴空中补回大气透视浮空尖塔城堡，建立“内暗外明”的奇幻焦点

### Step 2.2（已完成）· 门窗结构与核心家具精修
- [x] **打磨门框和窗框的美术，提升整体性**：拱窗恢复精细哥特三叶花窗棂、深凹内壁与与石墙同源的 3D 石雕块（配合手修石缝与基于真实窗洞距离场的定向受光），门框同步对齐暗黑冷石质感与嵌墙阴影
- [x] **升级书柜像素细节**：增加哥特雕花顶冠、底层红丝带羊皮卷轴堆、中层辉石小瓶与黄铜四面体，以及独立的窗光暖金亮边
- [x] **更新书桌、黑板、公告板与纸箱细节**：木料统一压沉为古旧深胡桃/黑铁木并补铸铁角件；保留现代显示器与转椅造型，严格通过 Z-buffer 实现纯材质 / 氛围 / 定向光三层分离
- [x] **Aseprite 优先的美术管线升级**：新增无损 `art:repave`（仅刷新底图）、反向回写 `art:sync` + `layout.json` 与家具 Alpha 自动热点同步，支持随时在 Aseprite 内手修与挪位

### Step 2.3（已完成）· 奇幻与生活道具落地
- [x] **悬浮青蓝八面体水晶（迁入书柜第 3 层）+ 墨水瓶羽毛笔**：将暗铁黄铜底座与 4 帧慢呼吸悬浮八面体水晶置入书柜第 3 层暗木格内（与移至平装书顶的黄铜四面体组成双展品，移除小蓝药水瓶，独立 `crystal-glow` 照亮暗格）；书桌翻开的古书右侧搭配墨水瓶与羽毛笔，实现全屋左/中右/右三点错落动效节奏
- [x] **黑板下的挂剑与纸箱旁的辉石法杖**　初版大剑横挂在黑板下方，纸箱左侧的辉石星象法杖由锻铁落地杖座支撑。
- [x] **一点透视暗纹旧地毯 + 地面纯光晕解耦**：沿 `vx=320, vy=60` 在黑板讲学区与纸箱前铺设暗酒红磨损旧毯（置于 `02_floor_decor` 层、自然承接壁灯暖光与接触阴影，右缘精准收止避开转椅滑轮）；将壁灯地面暖光改为纯径向透明光晕消除地砖重影，并补平书柜顶冠右缘微缺口

### Step 2.4（进行中）· 场景微交互与动态氛围
- [x] **黑板内容更新与多图切换**：已将默认黑板替换为节点三次曲线爆破图（`prop_chalkboard_d1`），新增 Poncelet 闭链/椭圆曲线图（`prop_chalkboard_d2`）；将黑板擦拆为独立交互零件（`prop_chalkboard_eraser`），支持点击循环切图、擦除重绘动画、`localStorage` 状态记忆与动态页码标签，并同步精简公告板为 `Seminars` 便签（后续随时可按 `d3` / `d4` 继续扩充）
- [x] **替换门外占位图（升级全屏门外视图）**：已定稿贴合书房风格的 2D 横版 RPG 漂浮绿地与哥特浮空城（`public/art/study/outside/sky-islands.jpg`）并移除旧占位 `outside.svg`；新增数据驱动配置 `src/outsideScenes.ts` 与全屏舞台控制器 `src/outsideView.ts`，将 `#door-dialog` 升级为带淡入转场、冷青蓝返回按钮、底部短注与多风景自动切换预留槽的全屏视图（窗内浮空城精修留至下一项「窗外飘云」一并处理），详见子设计文档 [design/OUTSIDE_SCENE_DESIGN.md](design/OUTSIDE_SCENE_DESIGN.md)
- [ ] **窗外轻度动态氛围**：在窗景中加入缓慢飘动的云层等细微循环动效
- [x] **黑板下的孽刃（Mea Culpa）**　B2 已实装。银灰剑柄保留扭曲者缚于树干的姿态，两根荆棘嵌入上下错开的砖缝。当前为单帧静态装饰。[定稿与试稿归档](design/INTERACTIONS_AND_EASTER_EGGS.md)
- [x] **挂灯点亮与熄灭**：通过 [`src/roomInteractions.ts`](../src/roomInteractions.ts) 接入 `wall-lamp` 精准 Alpha 热区，点击一键切换熄灭版熏黑玻璃灯壳（`wall-lamp-off.png`）并同步显隐火苗（`wall-lamp-flame`）、砖面/地面暖光（`wall-lamp-glow`）与边缘反光（`lamp-rim`），写入 `localStorage` 并联动孽刃/古书暗室限定台词
- [ ] **微调壁灯上方光晕过渡**：实测开关壁灯时，灯上方区域的光晕（`prop_wall_lamp_glow` 上沿与 `prop_lamp_rim` 上部）过渡不够自然，后续在 Aseprite 中柔和收边并校准衰减范围
- [x] **彩蛋物件交互**：在 [`src/roomInteractions.ts`](../src/roomInteractions.ts) 与 [`src/study.ts`](../src/study.ts)（`ExtraHotspotSpec.maskPropId` 零 Aseprite 像素级轮廓提取）落地完整 A+B+C 彩蛋：左下角 RPG 调查台词栏（`#study-inspect-bar`）、孽刃冷银闪光与短评、辉石法杖脉冲 + 130ms 延迟跨屋共振书柜悬浮水晶、悬浮水晶青蓝/淡紫/暖金三色循环记忆、墨水瓶羽毛笔轻颤、翻开古书几何批注短评（详见 [design/INTERACTIONS_AND_EASTER_EGGS.md](design/INTERACTIONS_AND_EASTER_EGGS.md)）
- [x] **界面音效**：新增零外部资源的 Web Audio 轻量合成音效模块 [`src/sfx.ts`](../src/sfx.ts)（翻弹窗羊皮纸声、开门沉响、擦黑板粉笔声、显示器切台咔哒、壁灯开关、孽刃冷银泛音、法杖↔水晶双音共振风铃、羽毛笔轻敲），与背景音乐共用同一枚页脚开关 [`src/music.ts`](../src/music.ts)（并已移除切标签页时的自动关闭逻辑）
- [x] **显示器屏幕动态**：新增脱离 Aseprite 的 `58×33` 多频道显示器（[`src/monitorScreens.ts`](../src/monitorScreens.ts) + [`src/monitorView.ts`](../src/monitorView.ts)），接入 `src/study.ts` 统一热点掩膜，内置 **LaTeX 终端 / 空洞骑士雨夜长椅 / 超级马里奥 1-1 / 渎神圣坛与忏悔者 / EVA-01 & MAGI 警戒屏** 5 个 1× 原生像素动画频道，支持点击切台、CRT 切换闪光、悬停频道标签、`localStorage` 记忆与后台标签自动省电，同时预留 `type: 'image'` 槽位，随时将任意 16:9 像素 GIF/WebP/PNG 丢入 `public/art/study/screen/` 加一行配置即可轮播

---

## 阶段三：v1.0 上线发布收尾（暂缓，美术定稿后再统一做）

> 目标：等美术与核心交互基本定型后，再统一替换占位资源、压缩体积并完成公开发布前检查。

- [-] **独立页面**：已完成 Phase 1+2（`vite.config.mjs` 多页自动扫描、`src/styles/tokens.css` + `src/styles/page.css` 暗色石室 TUI 终端风、`VT323` × `EB Garamond` + 按需本地 KaTeX、首站讨论班 [`Seminars/Fall26/dynamics-on-projective-spaces.html`](../Seminars/Fall26/dynamics-on-projective-spaces.html) 与首页 `News` 双向闭环）；Phase 3（Notes/Research 合集页、模板/作品专题页）待按需扩展，详见 [design/STANDALONE_PAGES_DESIGN.md](design/STANDALONE_PAGES_DESIGN.md)
- [ ] **替换标签页图标**：用自制像素图替换 `public/favicon.ico`，并更新 `index.html` 中 `<link rel="icon">`
- [ ] **替换占位音乐**：用自制或授权的哥特/中世纪风格背景音乐替换 `public/audio/study/medieval-abbey.mp3`，并更新 `index.html` 中 `<audio>` 的 `src`
- [ ] **修改便签逻辑**： 分离美术和内容，通过id或 `data-note` 属性在 `layout.json` 中指定便签内容，便于后续动态更新
- [ ] **压缩背景音乐体积**：将 `public/audio/study/medieval-abbey.mp3`（当前 ~5.4 MB）转码或裁剪到 ~1.5 MB 左右，加快点击后的首播速度
- [ ] **统一文案、栏目与文档细节**：审校 `content/home/` 下五个栏目的外链与近况；对齐导航与热点大小写（`Side quests` / `Side Quests`），同步 `docs/guides/EDITING_GUIDE.md` 中关于窗景的描述
- [ ] **清理未使用的字体依赖（可选）**：独立页面已正式启用 `eb-garamond`，确认不再需要后可移除未使用的 `@fontsource/cinzel`（及若后续不用的 `@fontsource-variable/space-grotesk`）

---

## 阶段四：长期愿景与扩展

> 更深一层的氛围联动与“推开门”之后的动态体验。

### 1. 场景氛围与门外动态
- [ ] **热点独立美术**：为每个热点物件设计独立的美术资源，确保在不同场景下能够灵活切换，提升整体视觉体验
- [?] **点击窗户切换场景氛围**：支持在「晴天 / 黄昏 / 星空」间切换（或联动本地时间），并在不同氛围下呈现对应的便签或小物件
- [ ] **开门动画与门外动态风景**：加入开门过渡动画，或为门外风景增加飘动的云、飞鸟、远处灯光等动态元素，让书房更有生气
- [ ] **门外风景的多样化**：提供多种门外风景选择（如不同季节、不同地点），并允许用户切换，增加趣味性和互动性
- [ ] **增加主角**

### 2. 灵感池（Backlog）
- [ ] 
- [ ] 

---

## 项目边界 / 暂不做清单（Non-goals）

> 用来控制复杂度，防止个人主页变得臃肿；随时可按需要调整。

- 保持纯静态构建与低依赖，不引入重型前端框架或后端服务
- 首屏主场景保持清晰直观，趣味交互不干扰访客快速找到 `About` / `Notes` / `Research` / `Contact`
