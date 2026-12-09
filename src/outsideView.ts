import { OUTSIDE_SCENES, type OutsideSceneSpec } from './outsideScenes';
import { playSfx } from './sfx';

export function mountOutsideView(
  dialog: HTMLDialogElement,
  scenes: OutsideSceneSpec[] = OUTSIDE_SCENES,
) {
  const canvas = dialog.querySelector<HTMLElement>('.outside-canvas');
  const titleEl = dialog.querySelector<HTMLElement>('#door-title');
  const captionEl = dialog.querySelector<HTMLElement>('#door-caption');
  const closeButton = dialog.querySelector<HTMLButtonElement>('#close-door');
  const controlsEl = dialog.querySelector<HTMLElement>('#door-controls');
  if (!canvas || !titleEl || !captionEl || !closeButton || !controlsEl) {
    throw new Error('Missing outside view elements');
  }

  let currentIndex = 0;

  const renderScene = (index: number) => {
    const scene = scenes[index];
    if (!scene) return;
    currentIndex = index;
    dialog.dataset.mood = scene.mood;
    titleEl.textContent = scene.title;
    captionEl.textContent = scene.caption;
    captionEl.hidden = !scene.caption;

    const img = new Image();
    img.className = 'outside-image';
    img.src = `${import.meta.env.BASE_URL}${scene.image}`;
    img.alt = scene.caption || scene.title;
    img.decoding = 'async';
    img.draggable = false;
    img.style.objectPosition = scene.focalPoint ?? '50% 50%';
    canvas.replaceChildren(img);
  };

  // 预留阶段四多风景切换口：只要 OUTSIDE_SCENES 超过 1 张图，右下角自动长出切换按钮
  if (scenes.length > 1) {
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'outside-back';
    const syncBtn = () => {
      nextBtn.textContent = `View ${currentIndex + 1}/${scenes.length} →`;
    };
    nextBtn.addEventListener('click', () => {
      renderScene((currentIndex + 1) % scenes.length);
      syncBtn();
    });
    syncBtn();
    controlsEl.replaceChildren(nextBtn);
    controlsEl.hidden = false;
  }

  renderScene(0);

  document.querySelectorAll<HTMLButtonElement>('[data-open-door]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!dialog.open) {
        playSfx('door-open');
        dialog.showModal();
      }
    });
  });

  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    playSfx('door-close');
    // 鼠标关门后清理木门热点的聚焦态，避免 Look outside 标签粘在屏幕上
    window.setTimeout(() => {
      const active = document.activeElement;
      if (active instanceof HTMLElement && active.closest('#study-art')) active.blur();
    }, 0);
  });
}