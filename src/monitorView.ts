// 书房显示器多频道运行时控制器：
// - 自动跟随 study-scene.json 中 computer 零件坐标，精准覆盖 58×33 玻璃内框；
// - 点击热区直接接入 src/study.ts 统一的全局命中掩膜（含青蓝轮廓、悬浮标签、触屏、键盘与 ?debug=hotspots）；
// - 支持原生 58×33 Canvas 像素动画与 public/art/study/screen/ 下的任意 GIF/WebP/PNG，并在隐藏标签页/减少动态模式下自动省电。
import { MONITOR_SCREENS, MONITOR_SCREEN_BOX } from './monitorScreens';
import { playSfx } from './sfx';
import type { ExtraHotspotSpec, SceneManifest } from './study';

const STORAGE_KEY = 'study.monitorScreen';
const STATIC_PREVIEW_TICK = 24;

function readSavedId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveScreenId(id: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // 隐私模式禁用 localStorage 时静默忽略
  }
}

export type MonitorController = {
  hotspot: ExtraHotspotSpec;
  mountScreen: (art: HTMLElement) => void;
};

export function createMonitorController(sceneData: SceneManifest): MonitorController | null {
  if (MONITOR_SCREENS.length === 0) return null;

  const computer = sceneData.props?.find((prop) => prop.id === 'computer');
  if (!computer) return null;

  const savedId = readSavedId();
  let currentIndex = Math.max(0, MONITOR_SCREENS.findIndex((s) => s.id === savedId));
  let switchHandler: (() => void) | undefined;

  const formatLabel = () => {
    const screen = MONITOR_SCREENS[currentIndex];
    const total = MONITOR_SCREENS.length;
    return total > 1
      ? `Monitor · ${screen.label} (${currentIndex + 1}/${total})`
      : `Monitor · ${screen.label}`;
  };

  // 热区覆盖整个显示器外框与玻璃（computer.x+1..+62, y+1..+37），与下方 About 书桌（y≥240）零冲突
  const hotspot: ExtraHotspotSpec = {
    id: 'monitor',
    label: formatLabel(),
    x: computer.x + 1,
    y: computer.y + 1,
    width: MONITOR_SCREEN_BOX.width + 4,
    height: MONITOR_SCREEN_BOX.height + 4,
    priority: 16,
    onClick: (updateLabel) => {
      if (MONITOR_SCREENS.length <= 1) return;
      currentIndex = (currentIndex + 1) % MONITOR_SCREENS.length;
      saveScreenId(MONITOR_SCREENS[currentIndex].id);
      updateLabel(formatLabel());
      playSfx('monitor-click');
      switchHandler?.();
    },
  };

  const mountScreen = (art: HTMLElement) => {
    const propsLayer = art.querySelector<HTMLElement>('.study-props');
    if (!propsLayer) return;

    // 隐藏早期静态正弦波上的 4 帧光点，避免叠在新频道画面之上
    const legacyPulse = propsLayer.querySelector<HTMLElement>('.study-prop-monitor-pulse');
    if (legacyPulse) legacyPulse.hidden = true;

    const baseW = sceneData.baseWidth;
    const baseH = sceneData.baseHeight;
    const screenEl = document.createElement('div');
    screenEl.className = 'study-monitor-screen';
    Object.assign(screenEl.style, {
      left: `${((computer.x + MONITOR_SCREEN_BOX.offsetX) / baseW) * 100}%`,
      top: `${((computer.y + MONITOR_SCREEN_BOX.offsetY) / baseH) * 100}%`,
      width: `${(MONITOR_SCREEN_BOX.width / baseW) * 100}%`,
      height: `${(MONITOR_SCREEN_BOX.height / baseH) * 100}%`,
      zIndex: '4',
    });

    const canvas = document.createElement('canvas');
    canvas.className = 'monitor-canvas';
    canvas.width = MONITOR_SCREEN_BOX.width;
    canvas.height = MONITOR_SCREEN_BOX.height;

    const image = new Image();
    image.className = 'monitor-image';
    image.alt = '';
    image.draggable = false;
    image.hidden = true;

    const glass = document.createElement('span');
    glass.className = 'monitor-glass';
    glass.setAttribute('aria-hidden', 'true');

    screenEl.append(canvas, image, glass);
    propsLayer.append(screenEl);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const artRoot = `${import.meta.env.BASE_URL}art/study/`;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let tick = 0;
    let timerId: number | undefined;

    const stopTimer = () => {
      if (timerId !== undefined) {
        window.clearInterval(timerId);
        timerId = undefined;
      }
    };

    const renderActive = (flash: boolean) => {
      stopTimer();
      const screen = MONITOR_SCREENS[currentIndex];

      if (flash && !reducedMotion.matches) {
        screenEl.classList.remove('is-switching');
        void screenEl.offsetWidth;
        screenEl.classList.add('is-switching');
        screenEl.addEventListener(
          'animationend',
          () => screenEl.classList.remove('is-switching'),
          { once: true },
        );
      }

      if (screen.type === 'image') {
        canvas.hidden = true;
        image.hidden = false;
        image.src = `${artRoot}${screen.src}`;
        return;
      }

      image.hidden = true;
      canvas.hidden = false;
      tick = reducedMotion.matches ? STATIC_PREVIEW_TICK : 0;
      screen.render(ctx, tick);

      if (!reducedMotion.matches && !document.hidden) {
        timerId = window.setInterval(() => {
          tick += 1;
          screen.render(ctx, tick);
        }, screen.intervalMs);
      }
    };

    switchHandler = () => renderActive(true);

    document.addEventListener('visibilitychange', () => {
      const screen = MONITOR_SCREENS[currentIndex];
      if (screen.type !== 'canvas' || reducedMotion.matches) return;
      if (document.hidden) {
        stopTimer();
      } else if (timerId === undefined) {
        timerId = window.setInterval(() => {
          tick += 1;
          screen.render(ctx, tick);
        }, screen.intervalMs);
      }
    });

    reducedMotion.addEventListener('change', () => renderActive(false));
    renderActive(false);
  };

  return { hotspot, mountScreen };
}
