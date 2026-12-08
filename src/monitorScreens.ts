// 显示器多频道清单（58×33 逻辑像素，严格对齐 640×360 书房像素粒度）
//
// 以后想放自己收藏的 ACG 像素 GIF / WebP / PNG，完全不需要打开 Aseprite：
// 1. 把图片放进 public/art/study/screen/（例如 public/art/study/screen/frieren.gif）
// 2. 在下方 MONITOR_SCREENS 数组里追加一行即可，点击书房里的显示器即可轮播切换：
//    { id: 'frieren', label: 'Frieren', type: 'image', src: 'screen/frieren.gif' },

export const MONITOR_SCREEN_BOX = {
  offsetX: 3,
  offsetY: 3,
  width: 58,
  height: 33,
} as const;

export type MonitorScreen =
  | {
      id: string;
      label: string;
      type: 'canvas';
      intervalMs: number;
      render: (ctx: CanvasRenderingContext2D, tick: number) => void;
    }
  | {
      id: string;
      label: string;
      type: 'image';
      /** 相对于 public/art/study/ 的路径，例如 'screen/my-anim.gif' */
      src: string;
    };

const W = MONITOR_SCREEN_BOX.width;
const H = MONITOR_SCREEN_BOX.height;

// ---------------------------------------------------------------------------
// 频道 1：微缩 LaTeX / 终端编译屏（暗黑石塔 × 现代数学家赶论文反差日常）
// ---------------------------------------------------------------------------
const CODE_LINES = [
  { len: 28, color: '#6ea9bf', accent: 8 },
  { len: 40, color: '#486b82', accent: 0 },
  { len: 34, color: '#7fbcd2', accent: 12 },
  { len: 22, color: '#486b82', accent: 0 },
  { len: 44, color: '#6ea9bf', accent: 6 },
  { len: 30, color: '#8ee6b0', accent: 0 },
  { len: 38, color: '#486b82', accent: 10 },
  { len: 25, color: '#a6d8e8', accent: 0 },
];

function renderLatexTerminal(ctx: CanvasRenderingContext2D, tick: number): void {
  ctx.fillStyle = '#0a121b';
  ctx.fillRect(0, 0, W, H);

  // 顶栏状态条
  ctx.fillStyle = '#152434';
  ctx.fillRect(0, 0, W, 5);
  ctx.fillStyle = '#6ea9bf';
  ctx.fillRect(2, 2, 11, 1);
  ctx.fillStyle = '#38566b';
  ctx.fillRect(46, 2, 3, 1);
  ctx.fillRect(51, 2, 3, 1);

  const scroll = Math.floor(tick / 6);
  for (let i = 0; i < 5; i += 1) {
    const line = CODE_LINES[(scroll + i) % CODE_LINES.length];
    const y = 8 + i * 4;
    ctx.fillStyle = '#345266';
    ctx.fillRect(3, y, 2, 2);
    ctx.fillStyle = line.color;
    ctx.fillRect(7, y, line.len, 2);
    if (line.accent > 0) {
      ctx.fillStyle = '#a6d8e8';
      ctx.fillRect(7, y, line.accent, 2);
    }
  }

  // 底部编译进度条 + 闪烁方块光标
  const prog = tick % 40;
  const fill = Math.min(36, Math.floor((prog / 30) * 36));
  ctx.fillStyle = '#192a3a';
  ctx.fillRect(4, 28, 36, 2);
  ctx.fillStyle = prog >= 30 ? '#7ce8a8' : '#6ea9bf';
  ctx.fillRect(4, 28, fill, 2);
  if (Math.floor(tick / 4) % 2 === 0) {
    ctx.fillStyle = '#a6d8e8';
    ctx.fillRect(44, 27, 3, 3);
  }
}

// ---------------------------------------------------------------------------
// 频道 2：空洞骑士 · 泪水之城雨夜长椅
// ---------------------------------------------------------------------------
const RAIN_SEEDS = Array.from({ length: 16 }, (_, i) => ({
  x0: (i * 11 + 5) % W,
  y0: (i * 7) % 28,
  speed: 1 + (i % 2),
}));

function renderHollowKnight(ctx: CanvasRenderingContext2D, tick: number): void {
  ctx.fillStyle = '#0a1322';
  ctx.fillRect(0, 0, W, H);

  // 远景高塔剪影与狭长窗光
  ctx.fillStyle = '#112036';
  ctx.fillRect(2, 6, 8, 23);
  ctx.fillRect(42, 4, 12, 25);
  ctx.fillStyle = '#1d3654';
  ctx.fillRect(45, 9, 2, 5);
  ctx.fillRect(49, 9, 2, 5);
  ctx.fillRect(5, 11, 2, 4);

  // 石板地面
  ctx.fillStyle = '#152233';
  ctx.fillRect(0, 29, W, 4);
  ctx.fillStyle = '#243852';
  ctx.fillRect(0, 29, W, 1);

  // 左侧青白路灯 + 呼吸光晕
  const pulse = Math.sin(tick * 0.28) > 0;
  ctx.fillStyle = pulse ? 'rgb(110 175 205 / 20%)' : 'rgb(110 175 205 / 12%)';
  ctx.fillRect(6, 5, 13, 13);
  ctx.fillStyle = '#243548';
  ctx.fillRect(12, 14, 1, 15);
  ctx.fillRect(10, 28, 5, 1);
  ctx.fillStyle = '#4e6f87';
  ctx.fillRect(10, 9, 5, 5);
  ctx.fillStyle = '#d8f6ff';
  ctx.fillRect(11, 10, 3, 3);

  // 铁艺长椅
  ctx.fillStyle = '#29394d';
  ctx.fillRect(22, 24, 18, 2);
  ctx.fillRect(23, 21, 16, 1);
  ctx.fillRect(24, 26, 1, 3);
  ctx.fillRect(37, 26, 1, 3);

  // 小骑士（白壳双角 + 深黑双眼 + 暗蓝斗篷）
  const bob = Math.floor(tick / 10) % 2;
  const kx = 29;
  const ky = 15 + bob;
  ctx.fillStyle = '#e5eef5';
  ctx.fillRect(kx, ky - 2, 1, 3);
  ctx.fillRect(kx + 4, ky - 2, 1, 3);
  ctx.fillRect(kx, ky + 1, 5, 4);
  ctx.fillStyle = '#080c12';
  ctx.fillRect(kx + 1, ky + 2, 1, 2);
  ctx.fillRect(kx + 3, ky + 2, 1, 2);
  ctx.fillStyle = '#485d75';
  ctx.fillRect(kx, ky + 5, 5, 4);
  ctx.fillStyle = '#2d3f54';
  ctx.fillRect(kx + 1, ky + 6, 3, 3);

  // 细雨与落点水花（按 tick 纯函数计算，无可变全局状态）
  for (const drop of RAIN_SEEDS) {
    const ry = (drop.y0 + tick * drop.speed) % 29;
    const rx = ((drop.x0 - Math.floor(tick * 0.35)) % W + W) % W;
    ctx.fillStyle = '#6aa5c4';
    ctx.fillRect(rx, ry, 1, 2);
    if (ry >= 27) {
      ctx.fillStyle = '#9dd4eb';
      ctx.fillRect(rx - 1, 28, 3, 1);
    }
  }
}

// ---------------------------------------------------------------------------
// 频道 3：超级马里奥 · 经典 1-1 暮夜横版跑跳（顶问号砖弹金币 + 越水管）
// ---------------------------------------------------------------------------
const MARIO_RUN_A = [
  '..RRRR..',
  '.RRRRRR.',
  '.BBPPB..',
  'BPPPPP..',
  '..RRR...',
  '.RBUUR..',
  '.BBBBB..',
  '.B...B..',
  'BB....BB',
];
const MARIO_RUN_B = [
  '..RRRR..',
  '.RRRRRR.',
  '.BBPPB..',
  'BPPPPP..',
  '..RRR...',
  '.RBUUR..',
  '..BBBB..',
  '..B..B..',
  '..BB.BB.',
];
const MARIO_JUMP = [
  '..RRRR.P',
  '.RRRRRRP',
  '.BBPPB..',
  'BPPPPP..',
  '.RRRRR..',
  '.BBUUB..',
  'BB...BB.',
  'B.....B.',
  '........',
];
const MARIO_PAL: Record<string, string> = {
  R: '#dc3228',
  P: '#f4be84',
  B: '#5e3214',
  U: '#2e62d6',
};

function drawSprite(
  ctx: CanvasRenderingContext2D,
  rows: readonly string[],
  pal: Record<string, string>,
  ox: number,
  oy: number,
): void {
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    for (let c = 0; c < row.length; c += 1) {
      const color = pal[row[c]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(ox + c, oy + r, 1, 1);
      }
    }
  }
}

function renderMario(ctx: CanvasRenderingContext2D, tick: number): void {
  // 克制的暮夜深蓝天空，贴合暗黑书房氛围又一眼认出经典马里奥
  ctx.fillStyle = '#13203d';
  ctx.fillRect(0, 0, W, H);

  const phase = tick % 64;

  // 慢速云朵与远景小山丘
  const cloudX = ((46 - Math.floor(tick * 0.25)) % (W + 16) + (W + 16)) % (W + 16) - 10;
  ctx.fillStyle = '#536e96';
  ctx.fillRect(cloudX, 4, 8, 3);
  ctx.fillRect(cloudX + 2, 3, 4, 1);
  ctx.fillStyle = '#7d9ac4';
  ctx.fillRect(cloudX + 1, 4, 6, 1);

  ctx.fillStyle = '#1c5c36';
  ctx.fillRect(2, 23, 14, 5);
  ctx.fillRect(5, 20, 8, 3);
  ctx.fillRect(7, 19, 4, 1);
  ctx.fillStyle = '#2d824d';
  ctx.fillRect(7, 21, 2, 2);

  // 经典砖块地面（随奔跑向左滚动）
  const scrollX = tick % 8;
  ctx.fillStyle = '#9e4522';
  ctx.fillRect(0, 28, W, 5);
  ctx.fillStyle = '#cf6d42';
  ctx.fillRect(0, 28, W, 1);
  ctx.fillStyle = '#471b0d';
  ctx.fillRect(0, 30, W, 1);
  for (let x = -scrollX; x < W; x += 8) {
    ctx.fillRect(x, 28, 1, 2);
    ctx.fillRect(x + 4, 31, 1, 2);
  }

  // 计算马里奥的水平与跳跃轨迹：第 18~28 帧正好在问号砖正下方起跳顶砖，第 38~52 帧跃过绿水管
  const marioX = Math.floor((phase / 64) * (W + 12)) - 8;
  let jumpY = 0;
  if (phase >= 18 && phase <= 28) {
    jumpY = Math.round(Math.sin(((phase - 18) / 10) * Math.PI) * 5);
  } else if (phase >= 38 && phase <= 52) {
    jumpY = Math.round(Math.sin(((phase - 38) / 14) * Math.PI) * 11);
  }

  // 空中问号砖与左右普通砖（置于 y=9..15，顶到瞬间上弹 2px 并冒出旋转金币）
  const bumped = phase >= 22 && phase <= 25;
  const qy = bumped ? 7 : 9;
  for (const bx of [11, 25]) {
    ctx.fillStyle = '#9e4522';
    ctx.fillRect(bx, 9, 7, 7);
    ctx.fillStyle = '#cf6d42';
    ctx.fillRect(bx, 9, 7, 1);
    ctx.fillStyle = '#471b0d';
    ctx.fillRect(bx, 12, 7, 1);
    ctx.fillRect(bx + 3, 9, 1, 3);
    ctx.fillRect(bx + 1, 13, 1, 3);
    ctx.fillRect(bx + 5, 13, 1, 3);
  }
  // 黄金问号砖
  ctx.fillStyle = '#e5a32a';
  ctx.fillRect(18, qy, 7, 7);
  ctx.fillStyle = '#ffe382';
  ctx.fillRect(18, qy, 7, 1);
  ctx.fillRect(18, qy, 1, 7);
  ctx.fillStyle = '#753f10';
  ctx.fillRect(18, qy + 6, 7, 1);
  ctx.fillRect(24, qy, 1, 7);
  // 像素问号符号
  ctx.fillStyle = '#fff3bf';
  ctx.fillRect(20, qy + 1, 3, 1);
  ctx.fillRect(22, qy + 2, 1, 1);
  ctx.fillRect(21, qy + 3, 1, 1);
  ctx.fillRect(21, qy + 5, 1, 1);

  // 弹出的旋转金币（在问号砖上方清澈夜空中划弧）
  if (phase >= 23 && phase <= 33) {
    const t = phase - 23;
    const coinY = 5 - Math.round(Math.sin((t / 10) * Math.PI) * 4);
    const coinW = t % 2 === 0 ? 3 : 1;
    ctx.fillStyle = '#ffd94a';
    ctx.fillRect(21 - Math.floor(coinW / 2), coinY, coinW, 4);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(21 - Math.floor(coinW / 2), coinY, 1, 3);
  }

  // 右侧经典绿水管
  ctx.fillStyle = '#258534';
  ctx.fillRect(42, 19, 10, 3);
  ctx.fillRect(43, 22, 8, 6);
  ctx.fillStyle = '#5cd14e';
  ctx.fillRect(43, 20, 2, 1);
  ctx.fillRect(44, 22, 2, 6);
  ctx.fillStyle = '#134a1c';
  ctx.fillRect(50, 20, 1, 2);
  ctx.fillRect(49, 22, 2, 6);
  ctx.fillRect(42, 19, 10, 1);
  ctx.fillRect(42, 21, 10, 1);

  // 马里奥本体
  const sprite = jumpY > 0 ? MARIO_JUMP : Math.floor(tick / 2) % 2 === 0 ? MARIO_RUN_A : MARIO_RUN_B;
  drawSprite(ctx, sprite, MARIO_PAL, marioX, 19 - jumpY);
}

// ---------------------------------------------------------------------------
// 频道 4：渎神 Blasphemous · 祭坛祈祷台（Prie Dieu）与忏悔者剪影
// ---------------------------------------------------------------------------
const EMBERS = [
  { x: 10, phase: 0 },
  { x: 24, phase: 9 },
  { x: 37, phase: 17 },
  { x: 48, phase: 5 },
  { x: 17, phase: 22 },
];

function renderBlasphemous(ctx: CanvasRenderingContext2D, tick: number): void {
  // 深暗绯红哥特石堂底色
  ctx.fillStyle = '#0e090c';
  ctx.fillRect(0, 0, W, H);

  // 哥特石柱与拱顶轮廓
  ctx.fillStyle = '#1e161b';
  ctx.fillRect(0, 0, 5, 29);
  ctx.fillRect(53, 0, 5, 29);
  ctx.fillRect(5, 0, 48, 3);
  ctx.fillRect(5, 3, 4, 3);
  ctx.fillRect(49, 3, 4, 3);
  ctx.fillStyle = '#2e2228';
  ctx.fillRect(4, 0, 1, 29);
  ctx.fillRect(53, 0, 1, 29);

  // 中央暗红哥特尖拱彩窗（阶梯尖顶）
  ctx.fillStyle = '#3d1018';
  ctx.fillRect(27, 4, 4, 2);
  ctx.fillRect(26, 6, 6, 2);
  ctx.fillRect(25, 8, 8, 14);
  ctx.fillStyle = '#751b29';
  ctx.fillRect(28, 6, 2, 2);
  ctx.fillRect(27, 8, 4, 12);
  ctx.fillStyle = '#1e161b';
  ctx.fillRect(28, 5, 2, 17);
  ctx.fillRect(25, 13, 8, 1);

  // 石板地面
  ctx.fillStyle = '#1b1418';
  ctx.fillRect(0, 29, W, 4);
  ctx.fillStyle = '#33262c';
  ctx.fillRect(0, 29, W, 1);

  // 左侧 Prie Dieu 圣坛（柔和同心烛光 + 暗铁石台 + 暗金圣徽）
  const flicker = Math.floor(tick / 3) % 2;
  for (const cx of [12, 23]) {
    ctx.fillStyle = flicker ? 'rgb(215 105 42 / 14%)' : 'rgb(215 105 42 / 9%)';
    ctx.fillRect(cx - 2, 18, 5, 7);
    ctx.fillRect(cx - 3, 19, 7, 5);
  }
  ctx.fillStyle = '#2d2428';
  ctx.fillRect(14, 21, 8, 8);
  ctx.fillStyle = '#4f3f46';
  ctx.fillRect(14, 21, 8, 1);
  ctx.fillStyle = '#9e7a34';
  ctx.fillRect(15, 22, 6, 1);
  ctx.fillRect(17, 13, 2, 9);
  ctx.fillRect(15, 16, 6, 2);
  ctx.fillStyle = '#e0bd6e';
  ctx.fillRect(17, 12, 2, 2);
  // 双烛台与摇曳火苗
  for (const cx of [12, 23]) {
    ctx.fillStyle = '#c4bba8';
    ctx.fillRect(cx, 23, 1, 6);
    ctx.fillStyle = '#ff8a2b';
    ctx.fillRect(cx, 20 + flicker, 1, 2);
    ctx.fillStyle = '#ffe599';
    ctx.fillRect(cx, 21, 1, 1);
  }

  // 右侧忏悔者（高耸银色尖锥帽 Capirote + 荆棘金环 + 绯红围巾 + 竖插孽刃 Mea Culpa）
  const px = 36;
  const capeSway = Math.floor(tick / 7) % 2;
  ctx.fillStyle = '#9aaab8';
  ctx.fillRect(px + 2, 7, 1, 3);
  ctx.fillRect(px + 1, 10, 3, 4);
  ctx.fillStyle = '#d4e2ed';
  ctx.fillRect(px + 2, 8, 1, 5);
  ctx.fillStyle = '#c79b44';
  ctx.fillRect(px + 1, 13, 3, 1);
  ctx.fillStyle = '#47535e';
  ctx.fillRect(px + 1, 14, 3, 3);
  ctx.fillStyle = '#a82230';
  ctx.fillRect(px + 1, 17, 4 + capeSway, 1);
  ctx.fillStyle = '#2a2127';
  ctx.fillRect(px, 18, 5, 11);
  ctx.fillStyle = '#473841';
  ctx.fillRect(px + 1, 18, 2, 10);
  ctx.fillRect(px + 5, 22 + capeSway, 1, 5);
  // 身前竖立的 Mea Culpa 剑影
  ctx.fillStyle = '#cfdce6';
  ctx.fillRect(px - 2, 19, 1, 10);
  ctx.fillStyle = '#c79b44';
  ctx.fillRect(px - 3, 18, 3, 1);
  ctx.fillRect(px - 2, 16, 1, 2);

  // 缓慢飘升的绯红花瓣与金灰火星
  for (let i = 0; i < EMBERS.length; i += 1) {
    const e = EMBERS[i];
    const ey = 28 - ((tick + e.phase) % 24);
    const ex = e.x + (Math.floor((tick + e.phase) / 4) % 2);
    ctx.fillStyle = i % 2 === 0 ? '#c92a38' : '#e8b35a';
    ctx.fillRect(ex, ey, 1, 1);
  }
}

// ---------------------------------------------------------------------------
// 频道 5：EVA · 初号机（EVA-01）+ MAGI 三联终端 + NERV 红黑警戒条纹
// ---------------------------------------------------------------------------
function renderEvaNerv(ctx: CanvasRenderingContext2D, tick: number): void {
  const phase = tick % 40;
  const berserk = phase >= 26 && phase <= 35;
  const flash = berserk && Math.floor(tick / 2) % 2 === 0;

  // 深暗红黑背景 + 隐约蜂巢警戒底纹
  ctx.fillStyle = flash ? '#18070a' : '#0b070c';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = berserk ? '#2b0d12' : '#1b0d14';
  for (let y = 5; y <= 24; y += 6) {
    for (let x = 33; x <= 53; x += 8) {
      const ox = (y % 12 === 5) ? x : x + 4;
      ctx.fillRect(ox, y, 4, 1);
      ctx.fillRect(ox - 1, y + 1, 1, 2);
      ctx.fillRect(ox + 4, y + 1, 1, 2);
      ctx.fillRect(ox, y + 3, 4, 1);
    }
  }

  // 上下 NERV 经典红黑斜向 EMERGENCY 警戒条纹（平滑滚动）
  for (let x = 0; x < W; x += 1) {
    for (let dy = 0; dy < 3; dy += 1) {
      const topStripe = ((x + dy + tick) % 6) < 3;
      ctx.fillStyle = topStripe ? (berserk ? '#eb221c' : '#c9201a') : '#0b070c';
      ctx.fillRect(x, dy, 1, 1);
      const botStripe = ((x - dy - tick) % 6 + 6) % 6 < 3;
      ctx.fillStyle = botStripe ? (berserk ? '#eb221c' : '#c9201a') : '#0b070c';
      ctx.fillRect(x, 30 + dy, 1, 1);
    }
  }
  ctx.fillStyle = berserk ? '#ff6224' : '#8c2318';
  ctx.fillRect(0, 3, W, 1);
  ctx.fillRect(0, 29, W, 1);

  // ---------------- 左侧：初号机（EVA-01）正面胸像剪影 ----------------
  // 双侧高耸肩部拘束器（EVA 最具辨识度的剪影特征：深紫主体 + 荧光绿竖条 + 黑灰内边）
  // 左肩拘束器
  ctx.fillStyle = '#381959';
  ctx.fillRect(5, 7, 5, 22);
  ctx.fillStyle = '#65319c';
  ctx.fillRect(6, 8, 3, 20);
  ctx.fillStyle = '#8547c7';
  ctx.fillRect(6, 8, 1, 18);
  ctx.fillStyle = '#1b1424';
  ctx.fillRect(5, 9, 1, 18);
  ctx.fillStyle = '#4ef25c';
  ctx.fillRect(7, 10, 1, 12);
  ctx.fillStyle = '#d4dbe6';
  ctx.fillRect(6, 7, 3, 1);

  // 右肩拘束器
  ctx.fillStyle = '#381959';
  ctx.fillRect(24, 7, 5, 22);
  ctx.fillStyle = '#65319c';
  ctx.fillRect(25, 8, 3, 20);
  ctx.fillStyle = '#8547c7';
  ctx.fillRect(27, 8, 1, 18);
  ctx.fillStyle = '#1b1424';
  ctx.fillRect(28, 9, 1, 18);
  ctx.fillStyle = '#4ef25c';
  ctx.fillRect(26, 10, 1, 12);
  ctx.fillStyle = '#d4dbe6';
  ctx.fillRect(25, 7, 3, 1);

  // 颈部与胸甲（紫甲 + 经典荧光绿 V 字胸纹 + 橙红核心）
  ctx.fillStyle = '#241433';
  ctx.fillRect(10, 22, 14, 7);
  ctx.fillStyle = '#57288a';
  ctx.fillRect(11, 23, 12, 6);
  ctx.fillStyle = '#4ef25c';
  ctx.fillRect(11, 24, 3, 1);
  ctx.fillRect(13, 25, 2, 1);
  ctx.fillRect(20, 24, 3, 1);
  ctx.fillRect(19, 25, 2, 1);
  ctx.fillRect(15, 26, 4, 1);
  ctx.fillStyle = berserk ? '#ff3b24' : '#e05822';
  ctx.fillRect(16, 27, 2, 2);

  // 初号机头部轮廓（流线尖颌：锐利紫盔 + 高耸独角 + 凌厉斜目 + 荧光绿V形下颌）
  // 头部由宽到窄收尖（眉骨 10px -> 脸颊 8px -> 下颌 6px -> 尖下巴 4px）
  ctx.fillStyle = '#3b1b5e';
  ctx.fillRect(12, 11, 10, 5);
  ctx.fillRect(13, 16, 8, 3);
  ctx.fillRect(14, 19, 6, 2);
  ctx.fillStyle = '#6e37ab';
  ctx.fillRect(13, 11, 8, 5);
  ctx.fillRect(14, 16, 6, 3);
  ctx.fillStyle = '#8f52d4';
  ctx.fillRect(14, 11, 6, 2);
  // 中央高耸独角（尖端 1px 白亮 -> 2px 荧光绿脊 -> 紫基座）
  ctx.fillStyle = '#e8fff0';
  ctx.fillRect(16, 4, 2, 2);
  ctx.fillStyle = '#54ff64';
  ctx.fillRect(16, 6, 2, 4);
  ctx.fillStyle = '#6e37ab';
  ctx.fillRect(15, 10, 4, 2);
  // 两侧棱角耳翼
  ctx.fillStyle = '#8f52d4';
  ctx.fillRect(11, 12, 1, 4);
  ctx.fillRect(22, 12, 1, 4);
  ctx.fillStyle = '#4ef25c';
  ctx.fillRect(11, 13, 1, 2);
  ctx.fillRect(22, 13, 1, 2);
  // 经典荧光绿 V 形下颌护板 + 暗缝尖下巴（不再方正）
  ctx.fillStyle = '#4ef25c';
  ctx.fillRect(13, 17, 2, 2);
  ctx.fillRect(19, 17, 2, 2);
  ctx.fillRect(14, 19, 6, 2);
  ctx.fillRect(15, 21, 4, 1);
  ctx.fillStyle = '#1b1126';
  ctx.fillRect(15, 18, 4, 1);
  ctx.fillRect(16, 20, 2, 1);
  // 凌厉斜吊发光双眼（常态金黄，暴走期白炽光锋向两侧拉出锐芒）
  ctx.fillStyle = '#140c1c';
  ctx.fillRect(13, 14, 3, 2);
  ctx.fillRect(18, 14, 3, 2);
  ctx.fillStyle = berserk ? '#fffce0' : '#ffe659';
  ctx.fillRect(14, 15, 2, 1);
  ctx.fillRect(18, 15, 2, 1);
  ctx.fillStyle = berserk ? '#ff9624' : '#e89620';
  ctx.fillRect(13, 14, 1, 1);
  ctx.fillRect(20, 14, 1, 1);
  if (berserk) {
    ctx.fillStyle = '#ff6a1a';
    ctx.fillRect(12, 14, 1, 1);
    ctx.fillRect(21, 14, 1, 1);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(13, 14, 1, 1);
    ctx.fillRect(20, 14, 1, 1);
  }

  // ---------------- 右侧：MAGI 三联超级计算机表决界面 ----------------
  // 顶部 NERV 橙红标头条
  ctx.fillStyle = berserk ? '#e6221c' : '#d6561a';
  ctx.fillRect(34, 6, 21, 3);
  ctx.fillStyle = '#0b070c';
  ctx.fillRect(35, 7, 13, 1);
  ctx.fillStyle = flash ? '#fff08a' : '#ff9f2e';
  ctx.fillRect(35, 7, 3, 1);
  ctx.fillRect(39, 7, 3, 1);
  ctx.fillRect(43, 7, 4, 1);
  ctx.fillRect(50, 7, 4, 1);

  // MAGI 互连总线（中心橙色三角节点）
  ctx.fillStyle = berserk ? '#ff4626' : '#d9721e';
  ctx.fillRect(44, 15, 1, 4);
  ctx.fillRect(42, 18, 5, 1);

  // 三个经典 MAGI 模组（上：MELCHIOR-1，左下：BALTHASAR-2，右下：CASPER-3）
  const magiNodes = [
    { x: 40, y: 11, w: 9, h: 5, activeAt: 4 },
    { x: 34, y: 18, w: 9, h: 5, activeAt: 10 },
    { x: 46, y: 18, w: 9, h: 5, activeAt: 16 },
  ];
  for (let i = 0; i < magiNodes.length; i += 1) {
    const n = magiNodes[i];
    const voted = phase >= n.activeAt;
    const fill = berserk
      ? (flash ? '#e61f1a' : '#9c1414')
      : voted
        ? (i === 2 ? '#e67e22' : '#28bfa8') // 经典青绿通过 + 琥珀表决态
        : '#2b1b22';
    const edge = berserk
      ? '#ff8547'
      : voted
        ? (i === 2 ? '#ffd27a' : '#8ff5e4')
        : '#6e3a38';
    ctx.fillStyle = edge;
    ctx.fillRect(n.x, n.y, n.w, n.h);
    ctx.fillStyle = fill;
    ctx.fillRect(n.x + 1, n.y + 1, n.w - 2, n.h - 2);
    // 内部微型字迹条
    ctx.fillStyle = '#0b070c';
    ctx.fillRect(n.x + 2, n.y + 2, n.w - 4, 1);
  }

  // 右下 NERV 分段警报状态栏
  ctx.fillStyle = '#241116';
  ctx.fillRect(34, 25, 21, 3);
  for (let i = 0; i < 5; i += 1) {
    const lit = berserk ? flash : i <= Math.floor(phase / 6) % 5;
    ctx.fillStyle = lit ? (berserk ? '#ff3324' : '#ff9c2a') : '#4d211c';
    ctx.fillRect(35 + i * 4, 26, 3, 1);
  }
}

export const MONITOR_SCREENS: MonitorScreen[] = [
  {
    id: 'latex-terminal',
    label: 'LaTeX Terminal',
    type: 'canvas',
    intervalMs: 140,
    render: renderLatexTerminal,
  },
  {
    id: 'hollow-knight',
    label: 'Hollow Knight',
    type: 'canvas',
    intervalMs: 140,
    render: renderHollowKnight,
  },
  {
    id: 'mario-1-1',
    label: 'Super Mario 1-1',
    type: 'canvas',
    intervalMs: 130,
    render: renderMario,
  },
  {
    id: 'blasphemous',
    label: 'Blasphemous',
    type: 'canvas',
    intervalMs: 160,
    render: renderBlasphemous,
  },
  {
    id: 'eva-nerv',
    label: 'EVA-01 · NERV',
    type: 'canvas',
    intervalMs: 120,
    render: renderEvaNerv,
  },
];
