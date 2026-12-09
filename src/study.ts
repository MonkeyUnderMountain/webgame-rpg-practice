import defaultSceneData from './study-scene.json';
import {
  contoursToPath, decodeMask, lookupMask, maskFromAlpha, stampMask, traceLabel,
  type Contour, type MaskData, type Rgb,
} from './hotspotMask';
import { playSfx } from './sfx';

type HotspotId = string;

export type SectionSpec = {
  id: string;
  label: string;
  key: number;
  color: [number, number, number];
  x: number;
  y: number;
  width: number;
  height: number;
  priority: number;
  labelBelow?: boolean;
  outline: 'all' | 'largest';
};

export type PropStateSpec = {
  id: string;
  src: string;
  frames: number;
  frameDurationMs: number;
};

export type PropActionSpec =
  | { type: 'read-note'; text?: string }
  | { type: 'cycle-prop'; target: string };

export type PropSpec = {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  interactive?: boolean;
  priority?: number;
  labelBelow?: boolean;
  outline?: 'all' | 'largest';
  action?: PropActionSpec;
  defaultState: string;
  states: PropStateSpec[];
};

export type ExtensionTileSpec = {
  src: string;
  width: number;
  height: number;
};

export type SceneExtensions = {
  top?: ExtensionTileSpec;
  bottom?: ExtensionTileSpec;
  side?: ExtensionTileSpec;
  left?: ExtensionTileSpec;
  right?: ExtensionTileSpec;
};

export type SceneManifest = {
  artBase?: string;
  baseWidth: number;
  baseHeight: number;
  exportScale: number;
  exportWidth: number;
  exportHeight: number;
  background: string;
  hotspotMask: string;
  extensions?: SceneExtensions;
  sections: SectionSpec[];
  props: PropSpec[];
};

type ExtensionLayers = {
  top: HTMLDivElement;
  bottom: HTMLDivElement;
  left: HTMLDivElement;
  right: HTMLDivElement;
};

export type ExtraHotspotSpec = {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  priority?: number;
  labelBelow?: boolean;
  /** 若指定已有 prop.id，则直接从该零件 PNG 的 Alpha 通道提取像素级精准热区与描边 */
  maskPropId?: string;
  outline?: 'all' | 'largest';
  onClick: (updateLabel: (nextLabel: string) => void) => void;
};

type HotspotItem = {
  id: HotspotId;
  label: string;
  key: number;
  priority: number;
  labelBelow?: boolean;
  outline: 'all' | 'largest';
  kind: 'section' | 'door' | 'prop' | 'extra';
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  fallbackPath: string;
  prop?: PropSpec;
  rect?: { x: number; y: number; width: number; height: number };
  maskPropId?: string;
  onClick?: (updateLabel: (nextLabel: string) => void) => void;
};

function toRectPath(x: number, y: number, width: number, height: number): string {
  return `M ${x} ${y} L ${x + width} ${y} L ${x + width} ${y + height} L ${x} ${y + height} Z`;
}

const propDebugColors: Rgb[] = [
  [255, 230, 105],
  [122, 255, 212],
  [255, 166, 77],
  [196, 255, 110],
  [140, 195, 255],
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const result = new Image();
    result.decoding = 'async';
    result.onload = () => resolve(result);
    result.onerror = () => reject(new Error(`Could not load ${src}`));
    result.src = src;
  });
}

function idle(callback: () => void) {
  const ric = (window as unknown as {
    requestIdleCallback?: (run: () => void, options?: { timeout: number }) => number;
  }).requestIdleCallback;
  if (ric) ric(callback, { timeout: 1200 });
  else window.setTimeout(callback, 120);
}

const DEFAULT_SECTION_SPECS: Array<{ key: number; color: Rgb }> = [
  { key: 1, color: [58, 215, 255] },
  { key: 2, color: [89, 226, 138] },
  { key: 3, color: [255, 210, 122] },
  { key: 4, color: [255, 154, 120] },
  { key: 5, color: [214, 140, 255] },
  { key: 6, color: [255, 122, 168] },
];

// 链接、房门与可替换像素零件叠在同一张 640×360 逻辑画布上；缩放时热点、轮廓和标签同步缩放。
export function mountStudy(
  scene: HTMLElement,
  art: HTMLElement,
  sceneData: SceneManifest = defaultSceneData as SceneManifest,
  extraHotspots: ExtraHotspotSpec[] = [],
) {
  const studyBase = { width: sceneData.baseWidth, height: sceneData.baseHeight };
  const studyExport = { width: sceneData.exportWidth, height: sceneData.exportHeight };
  const artBase = sceneData.artBase ?? 'art/study/';
  const artRoot = `${import.meta.env.BASE_URL}${artBase}`;
  const svgNs = 'http://www.w3.org/2000/svg';

  const sceneSections = sceneData.sections ?? [];
  const sceneProps = sceneData.props ?? [];
  const interactiveProps = sceneProps
    .filter((prop) => prop.interactive)
    .sort((a, b) => (a.priority ?? 10) - (b.priority ?? 10));

  const sectionHotspots: HotspotItem[] = sceneSections.map((sec) => ({
    id: sec.id,
    label: sec.label,
    key: sec.key,
    priority: sec.priority,
    labelBelow: sec.labelBelow,
    outline: sec.outline,
    kind: sec.id === 'door' ? 'door' : 'section',
    xPercent: (sec.x / studyBase.width) * 100,
    yPercent: (sec.y / studyBase.height) * 100,
    widthPercent: (sec.width / studyBase.width) * 100,
    heightPercent: (sec.height / studyBase.height) * 100,
    fallbackPath: toRectPath(sec.x, sec.y, sec.width, sec.height),
  }));

  const maxSectionKey = sceneSections.reduce((max, sec) => Math.max(max, sec.key), 6);
  const propHotspots: HotspotItem[] = interactiveProps.map((prop, index) => ({
    id: prop.id,
    label: prop.label,
    key: maxSectionKey + 1 + index,
    priority: prop.priority ?? (10 + index),
    labelBelow: prop.labelBelow,
    outline: prop.outline ?? 'all',
    kind: 'prop',
    xPercent: (prop.x / studyBase.width) * 100,
    yPercent: (prop.y / studyBase.height) * 100,
    widthPercent: (prop.width / studyBase.width) * 100,
    heightPercent: (prop.height / studyBase.height) * 100,
    fallbackPath: toRectPath(prop.x, prop.y, prop.width, prop.height),
    prop,
  }));

  const maxPropKey = maxSectionKey + propHotspots.length;
  const sortedExtras = [...extraHotspots].sort((a, b) => (a.priority ?? 14) - (b.priority ?? 14));
  const extraHotspotItems: HotspotItem[] = sortedExtras.map((extra, index) => ({
    id: extra.id,
    label: extra.label,
    key: maxPropKey + 1 + index,
    priority: extra.priority ?? (14 + index),
    labelBelow: extra.labelBelow,
    outline: extra.outline ?? 'all',
    kind: 'extra',
    xPercent: (extra.x / studyBase.width) * 100,
    yPercent: (extra.y / studyBase.height) * 100,
    widthPercent: (extra.width / studyBase.width) * 100,
    heightPercent: (extra.height / studyBase.height) * 100,
    fallbackPath: toRectPath(extra.x, extra.y, extra.width, extra.height),
    rect: { x: extra.x, y: extra.y, width: extra.width, height: extra.height },
    maskPropId: extra.maskPropId,
    onClick: extra.onClick,
  }));

  const allHotspots: HotspotItem[] = [...sectionHotspots, ...propHotspots, ...extraHotspotItems];

  const colors: Rgb[] = [[0, 0, 0]];
  for (const spec of DEFAULT_SECTION_SPECS) {
    colors[spec.key] = spec.color;
  }
  for (const sec of sceneSections) {
    colors[sec.key] = sec.color;
  }
  [...propHotspots, ...extraHotspotItems].forEach((spot, index) => {
    colors[spot.key] = propDebugColors[index % propDebugColors.length];
  });

  const labelToId = new Map<number, HotspotId>(
    allHotspots.map((spot) => [spot.key, spot.id]),
  );
  const hotspotsById = new Map<HotspotId, HotspotItem>(
    allHotspots.map((spot) => [spot.id, spot]),
  );

  scene.style.setProperty('--study-ratio', `${studyBase.width} / ${studyBase.height}`);

  // 四周同倍率 Tiled 延展带（方案 A）：挂在 #study-art 下方，非 16:9 屏幕自动无缝续铺墙/地/台基。
  const makeExt = (name: string, tile?: ExtensionTileSpec) => {
    const el = document.createElement('div');
    el.className = `study-ext study-ext-${name}`;
    el.setAttribute('aria-hidden', 'true');
    el.hidden = true;
    if (tile) el.style.backgroundImage = `url("${artRoot}${tile.src}")`;
    return el;
  };
  const extLayers: ExtensionLayers = {
    top: makeExt('top', sceneData.extensions?.top),
    bottom: makeExt('bottom', sceneData.extensions?.bottom),
    left: makeExt('left', sceneData.extensions?.left ?? sceneData.extensions?.side),
    right: makeExt('right', sceneData.extensions?.right ?? sceneData.extensions?.side),
  };
  scene.insertBefore(extLayers.top, art);
  scene.insertBefore(extLayers.bottom, art);
  scene.insertBefore(extLayers.left, art);
  scene.insertBefore(extLayers.right, art);

  const image = new Image(studyExport.width, studyExport.height);
  image.src = `${artRoot}${sceneData.background}`;
  image.alt = '';
  image.className = 'study-image';
  image.draggable = false;
  image.fetchPriority = 'high';
  image.addEventListener('error', () => {
    const notice = document.getElementById('study-art-error');
    if (notice) notice.hidden = false;
  });
  art.append(image);

  // 模块化像素零件层（静态家具、四帧壁灯和屏幕光点等独立 PNG 零件）
  const propsLayer = document.createElement('div');
  propsLayer.className = 'study-props';
  propsLayer.setAttribute('aria-hidden', 'true');
  art.append(propsLayer);

  // 挂载每个模块化零件及其状态精灵图
  type MountedProp = {
    propEl: HTMLDivElement;
    stateOrder: string[];
    currentIndex: number;
    stateImages: Map<string, HTMLImageElement>;
  };
  const mountedProps = new Map<string, MountedProp>();
  const anchors = new Map<HotspotId, HTMLAnchorElement | HTMLButtonElement>();
  const wrappers = new Map<HotspotId, HTMLElement>();

  // localStorage 工具：读写多状态零件当前停留在哪个 state（如 chalkboard-diagram -> diagram_2）
  const storageKey = (id: string) => `study.prop.${id}`;
  function readSavedState(id: string): string | null {
    try {
      return window.localStorage.getItem(storageKey(id));
    } catch {
      return null;
    }
  }
  function saveState(id: string, stateId: string) {
    try {
      window.localStorage.setItem(storageKey(id), stateId);
    } catch {
      // 浏览器隐私模式或禁用了存储时静默跳过，不影响正常切图
    }
  }

  for (const prop of sceneProps) {
    const propEl = document.createElement('div');
    propEl.className = `study-prop study-prop-${prop.id}`;
    propEl.dataset.propId = prop.id;
    Object.assign(propEl.style, {
      left: `${(prop.x / studyBase.width) * 100}%`,
      top: `${(prop.y / studyBase.height) * 100}%`,
      width: `${(prop.width / studyBase.width) * 100}%`,
      height: `${(prop.height / studyBase.height) * 100}%`,
      zIndex: String(prop.zIndex),
    });

    // 决定初始显示哪个 state：多状态零件优先读取 localStorage，找不到则回退到 defaultState
    const stateOrder = prop.states.map((st) => st.id);
    const savedId = stateOrder.length > 1 ? readSavedState(prop.id) : null;
    const initialId = savedId && stateOrder.includes(savedId) ? savedId : prop.defaultState;
    const initialIndex = Math.max(0, stateOrder.indexOf(initialId));
    const activeStateId = stateOrder[initialIndex];

    const stateImages = new Map<string, HTMLImageElement>();
    for (const st of prop.states) {
      const sprite = new Image();
      sprite.src = `${artRoot}${st.src}`;
      sprite.alt = '';
      sprite.draggable = false;
      sprite.className = `study-prop-sprite${st.frames > 1 ? ' is-animated' : ''}`;
      sprite.dataset.state = st.id;
      if (st.frames > 1) {
        sprite.style.setProperty('--frames', String(st.frames));
        sprite.style.setProperty('--anim-duration', `${st.frames * st.frameDurationMs}ms`);
      }
      sprite.hidden = st.id !== activeStateId;
      propEl.append(sprite);
      stateImages.set(st.id, sprite);
    }

    propsLayer.append(propEl);
    mountedProps.set(prop.id, { 
      propEl,
      stateOrder,
      currentIndex: initialIndex,
      stateImages,
    });
  }

  // 切换多状态零件到下一张图，写入 localStorage，并触发一次 CSS 擦除/重绘动效
  function cyclePropState(targetId: string) {
    const mounted = mountedProps.get(targetId);
    if (!mounted || mounted.stateOrder.length === 0) return;

    const total = mounted.stateOrder.length;
    const prevId = mounted.stateOrder[mounted.currentIndex];
    mounted.currentIndex = (mounted.currentIndex + 1) % total;
    const nextId = mounted.stateOrder[mounted.currentIndex];

    if (prevId !== nextId) {
      const prevImg = mounted.stateImages.get(prevId);
      if (prevImg) prevImg.hidden = true;
      const nextImg = mounted.stateImages.get(nextId);
      if (nextImg) nextImg.hidden = false;
      saveState(targetId, nextId);
    }

    // 先移除类名再读取 offsetWidth 强制浏览器重排，确保连续点击时 CSS 动画每次都能从头重播
    mounted.propEl.classList.remove('is-redrawing');
    void mounted.propEl.offsetWidth;
    mounted.propEl.classList.add('is-redrawing');
    mounted.propEl.addEventListener(
      'animationend',
      () => mounted.propEl.classList.remove('is-redrawing'),
      { once: true },
    );
  }

  // 轮廓用 SVG 路径，和 Aseprite 主工程共享 640×360 基准像素坐标。
  const outlineMap = document.createElementNS(svgNs, 'svg');
  outlineMap.setAttribute('class', 'study-outline-map');
  outlineMap.setAttribute('viewBox', `0 0 ${studyBase.width} ${studyBase.height}`);
  outlineMap.setAttribute('preserveAspectRatio', 'none');
  outlineMap.setAttribute('aria-hidden', 'true');
  const shapes = new Map<HotspotId, SVGPathElement>();

  for (const spot of allHotspots) {
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('class', `hotspot-shape hotspot-shape-${spot.id}`);
    path.setAttribute('data-hotspot', spot.id);
    path.setAttribute('fill-rule', 'evenodd');
    path.setAttribute('d', spot.fallbackPath);
    outlineMap.append(path);
    shapes.set(spot.id, path);
  }
  art.append(outlineMap);

  // 创建主栏目热点与场景内微交互零件按钮
  for (const spot of allHotspots) {
    const wrap = document.createElement('div');
    wrap.className = `hotspot-wrap hotspot-${spot.id}${spot.labelBelow ? ' label-below' : ''}`;
    Object.assign(wrap.style, {
      left: `${spot.xPercent}%`, top: `${spot.yPercent}%`,
      width: `${spot.widthPercent}%`, height: `${spot.heightPercent}%`,
      zIndex: String(spot.priority + 3),
    });

    const isLink = spot.kind === 'section';
    const hotspot = document.createElement(isLink ? 'a' : 'button');
    hotspot.className = 'study-hotspot';
    hotspot.id = spot.id === 'door' ? 'door' : `hotspot-${spot.id}`;
    hotspot.setAttribute('aria-label', spot.label);
    hotspot.setAttribute('data-hotspot', spot.id);

    if (hotspot instanceof HTMLAnchorElement) {
      hotspot.href = `#${spot.id}`;
      hotspot.dataset.section = spot.id;
    } else {
      hotspot.type = 'button';
      if (spot.kind === 'door') {
        hotspot.setAttribute('data-open-door', '');
      }
    }

    const caption = document.createElement('span');
    caption.className = 'hotspot-label';
    const centerX = spot.xPercent + spot.widthPercent / 2;
    if (centerX < 15) caption.classList.add('label-edge-left');
    else if (centerX > 85) caption.classList.add('label-edge-right');
    caption.textContent = spot.label;

    hotspot.addEventListener('focus', () => {
      focused = spot.id;
      syncActive();
    });
    hotspot.addEventListener('blur', () => {
      if (focused === spot.id) focused = undefined;
      syncActive();
    });
    hotspot.addEventListener('pointerenter', () => {
      if (art.classList.contains('has-hit-layer')) return;
      hovered = spot.id;
      syncActive();
    });
    hotspot.addEventListener('pointerleave', () => {
      if (art.classList.contains('has-hit-layer')) return;
      if (hovered === spot.id) hovered = undefined;
      syncActive();
    });

    const action = spot.prop?.action;
    if (action?.type === 'read-note' && action.text) {
      hotspot.dataset.noticeText = action.text;
      hotspot.setAttribute('aria-haspopup', 'dialog');
      hotspot.setAttribute('aria-controls', 'section-dialog');
    } else if (action?.type === 'cycle-prop') {
      const targetId = action.target;
      const updateCycleLabel = () => {
        const target = mountedProps.get(targetId);
        if (!target || target.stateOrder.length <= 1) return;
        const text = `${spot.label} (${target.currentIndex + 1}/${target.stateOrder.length})`;
        caption.textContent = text;
        hotspot.setAttribute('aria-label', text);
      };
      updateCycleLabel();

      hotspot.addEventListener('click', () => {
        cyclePropState(targetId);
        updateCycleLabel();
        playSfx('chalk-wipe');
        // 鼠标点击后清除焦点，防止移开鼠标后悬停标签还一直粘在屏幕上；
        // 用键盘 Tab + Enter 操作时 hovered 为 undefined，会保留焦点方便连续按 Enter。
        if (hovered === spot.id) hotspot.blur();
      });
    } else if (spot.onClick) {
      const updateLabel = (text: string) => {
        caption.textContent = text;
        hotspot.setAttribute('aria-label', text);
      };
      hotspot.addEventListener('click', () => {
        spot.onClick?.(updateLabel);
        if (hovered === spot.id) hotspot.blur();
      });
    }

    wrap.append(hotspot, caption);
    art.append(wrap);
    anchors.set(spot.id, hotspot);
    wrappers.set(spot.id, wrap);
  }

  let hovered: HotspotId | undefined;
  let focused: HotspotId | undefined;
  let active: HotspotId | undefined;

  function setActive(id: HotspotId | undefined) {
    if (id === active) return;
    if (active) {
      shapes.get(active)?.classList.remove('is-active');
      wrappers.get(active)?.classList.remove('is-active');
    }
    active = id;
    if (active) {
      shapes.get(active)?.classList.add('is-active');
      wrappers.get(active)?.classList.add('is-active');
    }
  }

  function syncActive() {
    setActive(hovered ?? focused);
  }

  function activate(id: HotspotId) {
    const anchor = anchors.get(id);
    if (!anchor) return;
    anchor.focus({ preventScroll: true });
    anchor.click();
  }

  const resize = () => fitStudyToScene(scene, art, studyBase, extLayers, sceneData.extensions);
  new ResizeObserver(resize).observe(scene);
  resize();

  // 初次进入书房时，用一次轻柔的微光扫过物件轮廓，提示房间里的物件可以点击。
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const playIntroHint = () => {
      const preferredOrder: HotspotId[] = ['news', 'research', 'profile', 'notes', 'quests', 'door'];
      const order = preferredOrder.filter((id) => shapes.has(id));
      order.forEach((id, index) => {
        const path = shapes.get(id);
        if (!path) return;
        path.style.animationDelay = `${450 + index * 110}ms`;
        path.classList.add('is-hint');
        path.addEventListener('animationend', () => {
          path.classList.remove('is-hint');
          path.style.animationDelay = '';
        }, { once: true });
      });
    };
    if (image.complete && image.naturalWidth > 0) playIntroHint();
    else image.addEventListener('load', playIntroHint, { once: true });
  }

  // 掩膜决定鼠标命中区域和金色轮廓：
  // 1) 主栏目从 640×360 的 hotspots.png 解码并提取完整外轮廓；
  // 2) 独立拆出的可交互零件直接读取自身 PNG 的 Alpha ≥ 16 通道自动合成命中区与 Marching Squares 金色描边。
  const contourCache = new Map<HotspotId, Contour[]>();
  const isolatedPropMasks = new Map<HotspotId, MaskData>();
  let baseMask: MaskData | undefined;
  let hitMask: MaskData | undefined;

  function ensureContours(id: HotspotId): Contour[] {
    const cached = contourCache.get(id);
    if (cached) return cached;
    const spot = hotspotsById.get(id);
    if (!spot) return [];
    const sourceMask = (spot.kind === 'prop' || spot.kind === 'extra')
      ? isolatedPropMasks.get(id)
      : baseMask;
    if (!sourceMask) return [];
    const contours = traceLabel(sourceMask, spot.key);
    contourCache.set(id, contours);
    const outline = spot.outline === 'largest' ? contours.slice(0, 1) : contours;
    if (outline.length > 0) {
      shapes.get(id)?.setAttribute('d', contoursToPath(outline));
    }
    return contours;
  }

  function hitAt(clientX: number, clientY: number): HotspotId | undefined {
    if (!hitMask) return undefined;
    const rect = art.getBoundingClientRect();
    if (!rect.width || !rect.height) return undefined;
    const x = Math.floor((clientX - rect.left) / rect.width * studyBase.width);
    const y = Math.floor((clientY - rect.top) / rect.height * studyBase.height);
    const radius = Math.min(14, Math.max(3, Math.round(5 * studyBase.width / rect.width)));
    return labelToId.get(lookupMask(hitMask, x, y, radius));
  }

  async function stampInteractiveProps(targetHitMask: MaskData) {
    const offscreen = document.createElement('canvas');
    const ctx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const stampAlphaFromProp = async (spot: HotspotItem, prop: PropSpec) => {
      const defaultSpec = prop.states.find((s) => s.id === prop.defaultState) ?? prop.states[0];
      if (!defaultSpec) return;
      try {
        const mounted = mountedProps.get(prop.id);
        const existingImg = mounted?.stateImages.get(defaultSpec.id);
        const propImg = (existingImg && existingImg.complete && existingImg.naturalWidth > 0)
          ? existingImg
          : await loadImage(`${artRoot}${defaultSpec.src}`);

        offscreen.width = prop.width;
        offscreen.height = prop.height;
        ctx.clearRect(0, 0, prop.width, prop.height);
        ctx.imageSmoothingEnabled = false;
        const frameWidth = Math.floor(propImg.naturalWidth / Math.max(1, defaultSpec.frames));
        ctx.drawImage(
          propImg,
          0, 0, frameWidth, propImg.naturalHeight,
          0, 0, prop.width, prop.height,
        );
        const propData = ctx.getImageData(0, 0, prop.width, prop.height);
        const propMask = maskFromAlpha(
          propData,
          studyBase.width,
          studyBase.height,
          prop.x,
          prop.y,
          spot.key,
          16,
        );
        isolatedPropMasks.set(spot.id, propMask);
        stampMask(targetHitMask, propMask, spot.key);
        ensureContours(spot.id);
      } catch (err) {
        console.warn(`Could not extract Alpha mask for prop ${prop.id}:`, err);
      }
    };

    for (const spot of propHotspots) {
      if (spot.prop) await stampAlphaFromProp(spot, spot.prop);
    }

    // 同步把纯前端注册的零件/矩形热区（显示器、孽刃、法杖、壁灯、水晶等）印入同一套全局命中掩膜
    const propsById = new Map(sceneProps.map((p) => [p.id, p]));
    for (const spot of extraHotspotItems) {
      if (spot.maskPropId) {
        const prop = propsById.get(spot.maskPropId);
        if (prop) {
          await stampAlphaFromProp(spot, prop);
          continue;
        }
      }
      const rect = spot.rect;
      if (!rect) continue;
      const labels = new Uint8Array(studyBase.width * studyBase.height);
      const minX = Math.max(0, rect.x);
      const minY = Math.max(0, rect.y);
      const maxX = Math.min(studyBase.width - 1, rect.x + rect.width - 1);
      const maxY = Math.min(studyBase.height - 1, rect.y + rect.height - 1);
      for (let y = minY; y <= maxY; y += 1) {
        labels.fill(spot.key, y * studyBase.width + minX, y * studyBase.width + maxX + 1);
      }
      const bounds: Array<{ minX: number; minY: number; maxX: number; maxY: number } | undefined> =
        Array.from({ length: spot.key + 1 }, () => undefined);
      if (maxX >= minX && maxY >= minY) {
        bounds[spot.key] = { minX, minY, maxX, maxY };
      }
      const rectMask: MaskData = { width: studyBase.width, height: studyBase.height, labels, bounds };
      isolatedPropMasks.set(spot.id, rectMask);
      stampMask(targetHitMask, rectMask, spot.key);
      ensureContours(spot.id);
    }
  }

  void loadImage(`${artRoot}${sceneData.hotspotMask}`).then(async (maskImage) => {
    const canvas = document.createElement('canvas');
    canvas.width = studyBase.width;
    canvas.height = studyBase.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Missing 2D context');
    context.imageSmoothingEnabled = false;
    context.drawImage(maskImage, 0, 0, studyBase.width, studyBase.height);
    const decodedBase = decodeMask(context.getImageData(0, 0, studyBase.width, studyBase.height), colors);
    baseMask = decodedBase;
    hitMask = {
      width: decodedBase.width,
      height: decodedBase.height,
      labels: new Uint8Array(decodedBase.labels),
      bounds: decodedBase.bounds.map((b) => (b ? { ...b } : undefined)),
    };

    await stampInteractiveProps(hitMask);

    art.classList.add('has-hit-layer');

    const overlay = document.createElement('div');
    overlay.className = 'study-hit-layer';
    overlay.setAttribute('aria-hidden', 'true');

    let hoverFrame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let lastPointerType = 'mouse';

    const updateHover = () => {
      hoverFrame = 0;
      const id = hitAt(pointerX, pointerY);
      if (id === hovered) return;
      hovered = id;
      syncActive();
      overlay.style.cursor = id ? 'pointer' : '';
      if (id) ensureContours(id);
    };

    overlay.addEventListener('pointermove', (event) => {
      lastPointerType = event.pointerType;
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!hoverFrame) hoverFrame = requestAnimationFrame(updateHover);
    });
    overlay.addEventListener('pointerleave', () => {
      if (hoverFrame) cancelAnimationFrame(hoverFrame);
      hoverFrame = 0;
      hovered = undefined;
      syncActive();
      overlay.style.cursor = '';
    });
    overlay.addEventListener('pointerdown', (event) => {
      lastPointerType = event.pointerType;
      if (event.pointerType !== 'touch') return;
      const id = hitAt(event.clientX, event.clientY);
      if (!id) return;
      hovered = id;
      syncActive();
      ensureContours(id);
    });
    overlay.addEventListener('click', (event) => {
      const id = hitAt(event.clientX, event.clientY);
      if (!id) return;
      ensureContours(id);
      activate(id);
      if (lastPointerType === 'touch') {
        hovered = undefined;
        syncActive();
      }
    });
    art.append(overlay);

    let warmIndex = 0;
    const warm = () => {
      if (warmIndex >= allHotspots.length) return;
      ensureContours(allHotspots[warmIndex].id);
      warmIndex += 1;
      idle(warm);
    };
    idle(warm);

    if (new URLSearchParams(location.search).get('debug') === 'hotspots') {
      const debugCanvas = document.createElement('canvas');
      debugCanvas.width = studyBase.width;
      debugCanvas.height = studyBase.height;
      const debugContext = debugCanvas.getContext('2d');
      if (debugContext && hitMask) {
        const pixels = debugContext.createImageData(studyBase.width, studyBase.height);
        for (let i = 0; i < hitMask.labels.length; i += 1) {
          const label = hitMask.labels[i];
          if (!label) continue;
          const [r, g, b] = colors[label] ?? [255, 255, 255];
          pixels.data[i * 4] = r;
          pixels.data[i * 4 + 1] = g;
          pixels.data[i * 4 + 2] = b;
          pixels.data[i * 4 + 3] = 100;
        }
        debugContext.putImageData(pixels, 0, 0);
        debugCanvas.className = 'study-debug-mask';
        art.append(debugCanvas);
      }
      art.classList.add('debug-hotspots');
    }
  }).catch((error: unknown) => {
    console.warn('Hotspot mask unavailable; using bounding-box fallback.', error);
  });
}

function fitStudyToScene(
  scene: HTMLElement,
  art: HTMLElement,
  studyBase: { width: number; height: number },
  extLayers: ExtensionLayers,
  extensions?: SceneExtensions,
) {
  const width = scene.clientWidth;
  const height = scene.clientHeight;
  if (!width || !height) return;

  // 策略 1：完整容纳 640×360 核心书房（16:9 铺满全屏），非 16:9 剩余区域由四周 Tiled 延展带无缝补齐。
  const scale = Math.min(width / studyBase.width, height / studyBase.height);
  const artWidth = Math.round(studyBase.width * scale);
  const artHeight = Math.round(studyBase.height * scale);
  const left = Math.round((width - artWidth) / 2);
  const top = Math.round((height - artHeight) / 2);
  const rightGap = width - (left + artWidth);
  const bottomGap = height - (top + artHeight);
  const scaleX = artWidth / studyBase.width;
  const scaleY = artHeight / studyBase.height;

  Object.assign(art.style, {
    width: `${artWidth}px`, height: `${artHeight}px`,
    left: `${left}px`, top: `${top}px`,
  });

  // 各延展带向 #study-art 下方多叠 1px，避免子像素舍入在接缝处漏出细缝。
  if (extensions?.top && top > 0) {
    extLayers.top.hidden = false;
    Object.assign(extLayers.top.style, {
      height: `${top + 1}px`,
      backgroundSize: `${extensions.top.width * scaleX}px ${extensions.top.height * scaleY}px`,
      backgroundPosition: `${left}px ${top}px`,
    });
  } else {
    extLayers.top.hidden = true;
  }

  if (extensions?.bottom && bottomGap > 0) {
    extLayers.bottom.hidden = false;
    Object.assign(extLayers.bottom.style, {
      top: `${top + artHeight - 1}px`,
      backgroundSize: `${extensions.bottom.width * scaleX}px ${extensions.bottom.height * scaleY}px`,
      backgroundPosition: `${left}px 1px`,
    });
  } else {
    extLayers.bottom.hidden = true;
  }

  const leftTile = extensions?.left ?? extensions?.side;
  if (leftTile && left > 0) {
    const tileW = leftTile.width * scaleX;
    extLayers.left.hidden = false;
    Object.assign(extLayers.left.style, {
      width: `${left + 1}px`,
      top: `${top}px`,
      height: `${artHeight}px`,
      backgroundSize: `${tileW}px ${artHeight}px`,
      backgroundPosition: `${left - tileW}px 0px`,
    });
  } else {
    extLayers.left.hidden = true;
  }

  const rightTile = extensions?.right ?? extensions?.side;
  if (rightTile && rightGap > 0) {
    extLayers.right.hidden = false;
    Object.assign(extLayers.right.style, {
      left: `${left + artWidth - 1}px`,
      top: `${top}px`,
      height: `${artHeight}px`,
      backgroundSize: `${rightTile.width * scaleX}px ${artHeight}px`,
      backgroundPosition: `1px 0px`,
    });
  } else {
    extLayers.right.hidden = true;
  }

  // 同步 UI 像素单位 --px 与当前场景的 640×360 逻辑像素缩放比例（对齐物理像素，防止锯齿或过小）。
  const dpr = window.devicePixelRatio || 1;
  const snappedScale = Math.round(scale * dpr) / dpr;
  const uiPixel = Math.max(2, Math.min(4, snappedScale));
  document.documentElement.style.setProperty('--px', `${uiPixel}px`);
}
