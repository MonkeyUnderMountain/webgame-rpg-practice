// 书房全屋彩蛋交互、壁灯开关、跨物件共振与底部 RPG 调查台词栏（A + B + C 框架）
// 所有台词、微动效与联动规则集中维护在这里，改字或调参数完全不必打开 Aseprite。
import { playSfx } from './sfx';
import type { ExtraHotspotSpec, PropSpec, SceneManifest } from './study';

const LAMP_STORAGE_KEY = 'study.toggle.wall-lamp';
const CRYSTAL_HUE_STORAGE_KEY = 'study.prop.crystal-hue';
const LAMP_TARGET_IDS = ['wall-lamp-flame', 'wall-lamp-glow', 'lamp-rim'] as const;
const INSPECT_DURATION_MS = 4200;

type CrystalTint = {
  id: 'cyan' | 'violet' | 'gold';
  label: string;
  filter: string;
};

const CRYSTAL_TINTS: readonly CrystalTint[] = [
  { id: 'cyan', label: 'Glintstone Crystal', filter: 'none' },
  { id: 'violet', label: 'Crystal · Violet', filter: 'hue-rotate(72deg) saturate(1.2)' },
  { id: 'gold', label: 'Crystal · Gold', filter: 'hue-rotate(205deg) saturate(1.35) brightness(1.04)' },
];

const MEA_CULPA_LINES = [
  'A thorny relic pinned into the mortar — cold silver, quiet penance.',
  'Twisted thorns hold the hilt fast between two courses of stone.',
];
const MEA_CULPA_DARK_LINE =
  'Without the lantern, only a faint silver edge catches the window light.';

const BOOK_LINES = [
  'Margin sketch: a triangle marked in pencil, and an unfinished lemma beside it.',
  'A folded slip marks Chapter II — "verify the base locus before Tuesday."',
  'The ink has dried to slate blue; a quiet witness to late-night calculations.',
];
const BOOK_DARK_LINE =
  'Too dim to read the margin notes with the lantern out.';

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 隐私模式禁用 localStorage 时静默忽略
  }
}

export type RoomInteractionsController = {
  hotspots: ExtraHotspotSpec[];
  mount: (art: HTMLElement, inspectBar: HTMLElement) => void;
};

export function createRoomInteractions(sceneData: SceneManifest): RoomInteractionsController {
  const propsById = new Map<string, PropSpec>((sceneData.props ?? []).map((p) => [p.id, p]));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let lampOn = readStorage(LAMP_STORAGE_KEY) !== 'off';
  const savedHue = readStorage(CRYSTAL_HUE_STORAGE_KEY);
  let crystalIndex = Math.max(0, CRYSTAL_TINTS.findIndex((t) => t.id === savedHue));

  const clickCounts = new Map<string, number>();
  const nextClickCount = (id: string) => {
    const count = clickCounts.get(id) ?? 0;
    clickCounts.set(id, count + 1);
    return count;
  };

  let artEl: HTMLElement | null = null;
  let showInspect: ((name: string, line: string) => void) | undefined;
  let resonanceTimer: number | undefined;

  const propEl = (id: string): HTMLElement | null =>
    artEl?.querySelector<HTMLElement>(`.study-prop-${id}`) ?? null;

  const pulseProp = (id: string, effectClass: string) => {
    if (reducedMotion.matches) return;
    const target = propEl(id);
    if (!target) return;
    target.classList.remove(effectClass);
    void target.offsetWidth;
    target.classList.add(effectClass);
    target.addEventListener(
      'animationend',
      () => target.classList.remove(effectClass),
      { once: true },
    );
  };

  const artRoot = `${import.meta.env.BASE_URL}${sceneData.artBase ?? 'art/study/'}`;
  const lampLitSrc = `${artRoot}props/wall-lamp.png`;
  const lampOffSrc = `${artRoot}props/wall-lamp-off.png`;

  const applyLampState = () => {
    for (const id of LAMP_TARGET_IDS) {
      const target = propEl(id);
      if (target) target.hidden = !lampOn;
    }
    const lampImg = propEl('wall-lamp')?.querySelector<HTMLImageElement>('img');
    if (lampImg) {
      lampImg.src = lampOn ? lampLitSrc : lampOffSrc;
    }
  };

  const applyCrystalTint = () => {
    const tint = CRYSTAL_TINTS[crystalIndex];
    for (const id of ['crystal-float', 'crystal-glow']) {
      const target = propEl(id);
      if (!target) continue;
      if (tint.filter === 'none') target.style.removeProperty('--crystal-tint');
      else target.style.setProperty('--crystal-tint', tint.filter);
    }
  };

  const hotspots: ExtraHotspotSpec[] = [];
  const registerProp = (
    id: string,
    label: string,
    priority: number,
    onClick: (updateLabel: (nextLabel: string) => void) => void,
  ) => {
    const prop = propsById.get(id);
    if (!prop) return;
    hotspots.push({
      id,
      label,
      x: prop.x,
      y: prop.y,
      width: prop.width,
      height: prop.height,
      priority,
      maskPropId: id,
      outline: 'all',
      onClick,
    });
  };

  // 1. 铸铁壁灯：一键切换灯壳熄灭图（wall-lamp-off.png）并同步显隐火苗 + 砖面暖光 + 边缘反光（不弹调查栏）
  registerProp('wall-lamp', lampOn ? 'Wall Lantern' : 'Wall Lantern (Off)', 14, (updateLabel) => {
    lampOn = !lampOn;
    writeStorage(LAMP_STORAGE_KEY, lampOn ? 'on' : 'off');
    applyLampState();
    updateLabel(lampOn ? 'Wall Lantern' : 'Wall Lantern (Off)');
    playSfx(lampOn ? 'lamp-on' : 'lamp-off');
  });

  // 2. 孽刃 Mea Culpa：剑身冷银闪光 + 台词栏（含暗室限定句）
  registerProp('greatsword', 'Mea Culpa', 14, () => {
    const idx = nextClickCount('greatsword');
    pulseProp('greatsword', 'effect-glint');
    playSfx('blade-glint');
    const line = !lampOn && idx % 2 === 0
      ? MEA_CULPA_DARK_LINE
      : MEA_CULPA_LINES[idx % MEA_CULPA_LINES.length];
    showInspect?.('Mea Culpa', line);
  });

  // 3. 辉石星象法杖：脉冲微光 + 130ms 延迟跨屋共振书柜悬浮水晶
  registerProp('staff', 'Glintstone Staff', 14, () => {
    pulseProp('staff', 'effect-resonance');
    playSfx('staff-resonance');
    if (resonanceTimer !== undefined) window.clearTimeout(resonanceTimer);
    resonanceTimer = window.setTimeout(() => {
      resonanceTimer = undefined;
      pulseProp('crystal-float', 'effect-resonance');
      pulseProp('crystal-glow', 'effect-resonance');
    }, 130);
  });

  // 4. 书柜悬浮水晶：轻跃脉冲 + 青蓝 / 淡紫 / 暖金三色循环切换
  registerProp('crystal-float', CRYSTAL_TINTS[crystalIndex].label, 16, (updateLabel) => {
    crystalIndex = (crystalIndex + 1) % CRYSTAL_TINTS.length;
    const tint = CRYSTAL_TINTS[crystalIndex];
    writeStorage(CRYSTAL_HUE_STORAGE_KEY, tint.id);
    applyCrystalTint();
    updateLabel(tint.label);
    pulseProp('crystal-float', 'effect-resonance');
    pulseProp('crystal-glow', 'effect-resonance');
    playSfx('crystal-chime');
  });

  // 5. 墨水瓶与羽毛笔：轻颤反馈 + 玻璃笔尖微声
  registerProp('inkwell', 'Inkwell & Quill', 16, () => {
    pulseProp('inkwell', 'effect-wiggle');
    playSfx('quill-tap');
  });

  // 6. 翻开的古书：书页几何草图 / 书签批注短评（含暗室限定句）
  registerProp('book', 'Open Book', 16, () => {
    const idx = nextClickCount('book');
    playSfx('page-open');
    const line = !lampOn
      ? BOOK_DARK_LINE
      : BOOK_LINES[idx % BOOK_LINES.length];
    showInspect?.('Open Book', line);
  });

  const mount = (art: HTMLElement, inspectBar: HTMLElement) => {
    artEl = art;
    const nameEl = inspectBar.querySelector<HTMLElement>('#inspect-name');
    const textEl = inspectBar.querySelector<HTMLElement>('#inspect-text');
    let hideTimer: number | undefined;

    const dismiss = () => {
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
        hideTimer = undefined;
      }
      inspectBar.hidden = true;
      inspectBar.classList.remove('is-visible');
    };

    showInspect = (name: string, line: string) => {
      if (nameEl) nameEl.textContent = name;
      if (textEl) textEl.textContent = line;
      inspectBar.hidden = false;
      // 重置出现动画与淡出倒计时，连点同一物件时节奏清爽
      inspectBar.classList.remove('is-visible');
      void inspectBar.offsetWidth;
      inspectBar.classList.add('is-visible');

      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(dismiss, INSPECT_DURATION_MS);
    };

    // 点击台词栏本身、按 Esc 或打开任何弹窗时立即收起
    inspectBar.addEventListener('click', dismiss);
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !inspectBar.hidden) dismiss();
    });

    const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog');
    const observer = new MutationObserver(() => {
      for (const dialog of dialogs) {
        if (dialog.open && !inspectBar.hidden) {
          dismiss();
          break;
        }
      }
    });
    for (const dialog of dialogs) {
      observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    }

    // 预加载熄灭灯壳贴图，保证首次点击关灯零闪烁，并恢复上次记忆状态
    const preloadOff = new Image();
    preloadOff.src = lampOffSrc;
    applyLampState();
    applyCrystalTint();
  };

  return { hotspots, mount };
}
