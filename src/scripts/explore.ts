import { STARS } from '@/config';

export const READ_STORAGE_KEY = 't4oist:read';
export const STARS_STORAGE_KEY = 't4oist:stars';

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function writeList(key: string, items: Iterable<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...new Set(items)]));
  } catch {}
}

export function getReadSlugs(): Set<string> {
  return new Set(readList(READ_STORAGE_KEY));
}

export function markSlugRead(slug: string): boolean {
  if (!slug) return false;
  const set = getReadSlugs();
  if (set.has(slug)) return false;
  set.add(slug);
  writeList(READ_STORAGE_KEY, set);
  window.dispatchEvent(new CustomEvent('read-state-change'));
  return true;
}

export function getCollectedStars(): Set<string> {
  const valid = new Set<string>(STARS.map(star => star.id));
  return new Set(readList(STARS_STORAGE_KEY).filter(id => valid.has(id)));
}

export function setupExplore(signal: AbortSignal, toast: (message: string) => void) {
  const totalStars = STARS.length;

  // 1. Sync reading footprint UI on /blog
  const syncReadingUI = () => {
    const read = getReadSlugs();
    const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-post-slug]'));
    let explored = 0;
    cards.forEach(card => {
      if (card.matches('article.reading-shell')) return;
      const slug = card.dataset.postSlug || '';
      const isRead = read.has(slug);
      if (isRead) explored++;
      card.classList.toggle('is-read', isRead);
      const badge = card.querySelector<HTMLElement>('[data-read-badge]');
      if (badge) badge.hidden = !isRead;
    });
    const counter = document.querySelector<HTMLElement>('[data-explored-count]');
    if (counter) {
      const total = Number(counter.dataset.totalPosts || cards.length);
      counter.textContent = `EXPLORED ${explored} / ${total}`;
    }
  };
  syncReadingUI();
  window.addEventListener('read-state-change', syncReadingUI, { signal });

  // 2. Scattered ✳ collectible system & FIELD LOG dialog
  const starDialog = document.querySelector<HTMLDialogElement>('#star-log');
  let starReturnFocus: HTMLElement | null = null;

  const syncStarsUI = () => {
    const collected = getCollectedStars();
    document.querySelectorAll<HTMLElement>('[data-star-count]').forEach(el => {
      el.textContent = String(collected.size);
    });
    document.querySelectorAll<HTMLElement>('[data-star-id]').forEach(trigger => {
      const id = trigger.dataset.starId || '';
      const found = collected.has(id);
      trigger.classList.toggle('is-collected', found);
      trigger.setAttribute('aria-pressed', String(found));
    });
    if (starDialog) {
      starDialog.querySelectorAll<HTMLElement>('[data-slot-id]').forEach(slot => {
        const id = slot.dataset.slotId || '';
        const found = collected.has(id);
        slot.classList.toggle('is-found', found);
        const stateEl = slot.querySelector<HTMLElement>('[data-slot-state]');
        const titleEl = slot.querySelector<HTMLElement>('[data-slot-title]');
        if (stateEl) stateEl.textContent = found ? '已收集 ✳' : '未发现';
        if (titleEl) titleEl.textContent = found ? (titleEl.dataset.foundText || '') : (titleEl.dataset.hintText || '');
      });
      const reward = starDialog.querySelector<HTMLElement>('[data-star-reward]');
      if (reward) reward.hidden = collected.size < totalStars;
      const resetBtn = starDialog.querySelector<HTMLElement>('[data-reset-stars]');
      if (resetBtn) resetBtn.hidden = collected.size === 0;
      const gridBtn = starDialog.querySelector<HTMLButtonElement>('[data-grid-toggle]');
      if (gridBtn) {
        const on = document.documentElement.classList.contains('grid-overlay');
        gridBtn.textContent = on ? 'GRID MODE · ON' : 'GRID MODE · OFF';
        gridBtn.setAttribute('aria-pressed', String(on));
      }
    }
  };

  const openStarLog = () => {
    if (!starDialog || starDialog.open) return;
    const explorer = document.querySelector<HTMLDialogElement>('#explorer');
    if (explorer?.open) explorer.close();
    starReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    syncStarsUI();
    starDialog.showModal();
  };

  document.querySelectorAll<HTMLElement>('[data-star-id]').forEach(trigger => {
    trigger.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      const id = trigger.dataset.starId || '';
      if (!id) return;
      const collected = getCollectedStars();
      if (collected.has(id)) {
        toast(`已收集 · ✳ ${collected.size} / ${totalStars}`);
        return;
      }
      collected.add(id);
      writeList(STARS_STORAGE_KEY, collected);
      trigger.classList.remove('just-collected');
      void trigger.offsetWidth;
      trigger.classList.add('just-collected');
      syncStarsUI();
      if (collected.size === totalStars) {
        toast(`✳ ${totalStars} / ${totalStars} — 探索图鉴已解锁`);
      } else {
        toast(`✳ ${collected.size} / ${totalStars} FOUND`);
      }
    }, { signal });
  });

  document.querySelectorAll<HTMLElement>('[data-open-star-log]').forEach(button => {
    button.addEventListener('click', openStarLog, { signal });
  });
  starDialog?.querySelector('[data-close-star-log]')?.addEventListener('click', () => starDialog.close(), { signal });
  starDialog?.addEventListener('close', () => starReturnFocus?.focus(), { signal });
  starDialog?.addEventListener('click', event => {
    const rect = starDialog.getBoundingClientRect();
    if (event.target === starDialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) {
      starDialog.close();
    }
  }, { signal });
  starDialog?.querySelector<HTMLButtonElement>('[data-grid-toggle]')?.addEventListener('click', () => {
    const next = !document.documentElement.classList.contains('grid-overlay');
    (window as unknown as { __theme?: { setGrid?: (v: boolean) => void } }).__theme?.setGrid?.(next);
    syncStarsUI();
    toast(next ? 'GRID MODE 已开启' : 'GRID MODE 已关闭');
  }, { signal });
  starDialog?.querySelector<HTMLButtonElement>('[data-reset-stars]')?.addEventListener('click', () => {
    writeList(STARS_STORAGE_KEY, []);
    (window as unknown as { __theme?: { setGrid?: (v: boolean) => void } }).__theme?.setGrid?.(false);
    syncStarsUI();
    toast('已重置 ✳ 收集进度');
  }, { signal });

  syncStarsUI();

  // 3. NOW status bar interactions & ticker
  const nowRoot = document.querySelector<HTMLElement>('[data-now-status]');
  if (nowRoot) {
    const disclosure = nowRoot.querySelector('details');
    const ticker = nowRoot.querySelector<HTMLElement>('[data-now-ticker]');
    const items: { label: string; value: string }[] = JSON.parse(nowRoot.dataset.nowItems || '[]');
    let index = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (items.length > 1 && ticker) {
      const timer = window.setInterval(() => {
        if (document.hidden || disclosure?.open || reduced.matches || document.documentElement.classList.contains('motion-paused')) return;
        index = (index + 1) % items.length;
        ticker.textContent = `· ${items[index].label}`;
      }, 6000);
      signal.addEventListener('abort', () => clearInterval(timer), { once: true });
    }
    nowRoot.addEventListener('keydown', event => {
      if (event.key === 'Escape' && disclosure?.open) {
        disclosure.open = false;
        disclosure.querySelector('summary')?.focus();
      }
    }, { signal });
    document.addEventListener('pointerdown', event => {
      if (disclosure?.open && event.target instanceof Node && !nowRoot.contains(event.target)) {
        disclosure.open = false;
      }
    }, { signal });
    signal.addEventListener('abort', () => { if (disclosure) disclosure.open = false; }, { once: true });
  }

  // 4. Bridge [data-open-music] buttons (Home/Profile J-ROCK) to header MusicPlayer
  document.querySelectorAll<HTMLElement>('[data-open-music]').forEach(button => {
    button.addEventListener('click', () => {
      const disclosure = document.querySelector<HTMLDetailsElement>('.music-disclosure');
      if (!disclosure) {
        toast('顶部音乐播放器暂不可用');
        return;
      }
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('motion-paused');
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      disclosure.open = true;
      const focusTarget = disclosure.querySelector<HTMLElement>('#music-track, .music-main-play');
      window.setTimeout(() => focusTarget?.focus(), reduced ? 0 : 250);
    }, { signal });
  });
}
