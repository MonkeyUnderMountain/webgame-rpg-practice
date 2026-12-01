// 讨论班独立页入口：挂载通用壳子，并按日期自动标出 NEXT TALK 与折叠过往讲次
import { mountPageShell } from './pageShell';

// 返回本地 YYYY-MM-DD 日期；支持用 ?today=2026-11-05 模拟任意日期方便预览调试
function getTodayIso(): string {
  const mock = new URLSearchParams(window.location.search).get('today');
  if (mock && /^\d{4}-\d{2}-\d{2}$/.test(mock)) return mock;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function mountSeminarSchedule(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('.talk-card[data-date]'));
  if (cards.length === 0) return;

  const today = getTodayIso();
  const pastCards: HTMLElement[] = [];
  let nextCard: HTMLElement | null = null;

  for (const card of cards) {
    const date = card.dataset.date ?? '';
    if (!date) continue;

    if (date < today) {
      card.classList.add('is-past');
      pastCards.push(card);
    } else if (!nextCard && !card.classList.contains('is-cancelled')) {
      nextCard = card;
    }
  }

  // 给最近一场未取消的报告高亮并贴上 NEXT TALK 徽章
  if (nextCard) {
    nextCard.classList.add('is-next');
    const head = nextCard.querySelector('.talk-head');
    if (head && !head.querySelector('.talk-badge')) {
      const badge = document.createElement('span');
      badge.className = 'talk-badge';
      badge.textContent = 'NEXT TALK';
      head.append(badge);
    }
  }

  // 若存在已结束讲次，启用顶部一键折展按钮
  const toggleBtn = document.querySelector<HTMLButtonElement>('[data-past-toggle]');
  if (!toggleBtn || pastCards.length === 0) return;

  let collapsed = false;
  const syncToggle = () => {
    for (const card of pastCards) card.hidden = collapsed;
    toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    toggleBtn.textContent = collapsed
      ? `Show past talks (${pastCards.length})`
      : `Hide past talks (${pastCards.length})`;
  };

  toggleBtn.hidden = false;
  syncToggle();
  toggleBtn.addEventListener('click', () => {
    collapsed = !collapsed;
    syncToggle();
  });
}

mountPageShell();
mountSeminarSchedule();