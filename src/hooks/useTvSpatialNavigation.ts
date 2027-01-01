import { useEffect } from 'react';

const SMART_TV_UA_REGEX =
  /VIDAA|Hisense|Vewd|Opera TV|Presto|Tizen|Web0S|webOS|SMART-TV|SmartTV|NetCast|HbbTV|Maple|Toshiba|Philips|BRAVIA|AFT|CrKey|Turbo|Seraphic|NetRange|Android TV|GoogleTV|Roku|PlayStation|Xbox|Nintendo|DTV|SmartHub|InettvBrowser|Aquos|Viera|Bada|SmartCast/i;

export function detectSmartTvBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tv') === '1' || params.get('legacy') === '1') return true;
    if (params.get('tv') === '0') return false;
  } catch {
    // ignore URLSearchParams errors on old browsers
  }

  try {
    const ua = typeof navigator !== 'undefined' && navigator.userAgent ? navigator.userAgent : '';
    if (SMART_TV_UA_REGEX.test(ua)) return true;
    if (/Opera/i.test(ua) && /TV|CE-HTML|Linux/i.test(ua)) return true;
  } catch {
    // ignore
  }
  return false;
}

type Direction = 'up' | 'down' | 'left' | 'right';
export type TvNavAction = Direction | 'ok';

let activeTvNavHandler: ((action: TvNavAction) => void) | null = null;

export function triggerTvNav(action: TvNavAction) {
  if (activeTvNavHandler) {
    activeTvNavHandler(action);
  }
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [role="button"]:not([aria-disabled="true"]), [role="switch"]:not([aria-disabled="true"]), [tabindex]:not([tabindex="-1"])';

function isElementVisible(el: HTMLElement): boolean {
  if (!el || el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return false;
  const style = window.getComputedStyle ? window.getComputedStyle(el) : null;
  if (style && (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0)) {
    return false;
  }
  // Ignore elements clipped entirely outside an overflow-hidden parent (except scrollable containers)
  return true;
}

function getActiveScope(): HTMLElement {
  const dialogs = document.querySelectorAll('[role="dialog"]');
  for (let i = dialogs.length - 1; i >= 0; i--) {
    const d = dialogs[i] as HTMLElement;
    if (isElementVisible(d)) return d;
  }
  return document.body;
}

function getFocusableElements(scope: HTMLElement): HTMLElement[] {
  const nodes = scope.querySelectorAll(FOCUSABLE_SELECTOR);
  const result: HTMLElement[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i] as HTMLElement;
    if (el.getAttribute('data-tv-skip') === 'true') continue;
    if (isElementVisible(el)) {
      result.push(el);
    }
  }
  return result;
}

function setTvFocusedElement(el: HTMLElement | null) {
  const prev = document.querySelectorAll('.tv-focused');
  for (let i = 0; i < prev.length; i++) {
    prev[i].classList.remove('tv-focused');
  }
  if (!el) return;
  el.classList.add('tv-focused');
  try {
    el.focus({ preventScroll: true });
  } catch {
    try {
      el.focus();
    } catch {
      // ignore
    }
  }
  scrollElementSafelyIntoView(el);
}

function scrollElementSafelyIntoView(el: HTMLElement) {
  // First manually adjust any scrollable ancestor container (great for channel sidebar on old TVs)
  let parent: HTMLElement | null = el.parentElement;
  while (parent && parent !== document.body) {
    const style = window.getComputedStyle ? window.getComputedStyle(parent) : null;
    const overflowY = style ? style.overflowY : '';
    const overflowX = style ? style.overflowX : '';
    const isScrollableY =
      (overflowY === 'auto' || overflowY === 'scroll') && parent.scrollHeight > parent.clientHeight + 2;
    const isScrollableX =
      (overflowX === 'auto' || overflowX === 'scroll') && parent.scrollWidth > parent.clientWidth + 2;

    if (isScrollableY) {
      const parentRect = parent.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const pad = 28;
      if (elRect.top < parentRect.top + pad) {
        parent.scrollTop -= parentRect.top + pad - elRect.top;
      } else if (elRect.bottom > parentRect.bottom - pad) {
        parent.scrollTop += elRect.bottom - (parentRect.bottom - pad);
      }
    }
    if (isScrollableX) {
      const parentRect = parent.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const pad = 24;
      if (elRect.left < parentRect.left + pad) {
        parent.scrollLeft -= parentRect.left + pad - elRect.left;
      } else if (elRect.right > parentRect.right - pad) {
        parent.scrollLeft += elRect.right - (parentRect.right - pad);
      }
    }
    parent = parent.parentElement;
  }

  // Also ensure element is visible in the main viewport
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const topMargin = 88;
  const bottomMargin = 80;
  if (rect.top < topMargin || rect.bottom > vh - bottomMargin) {
    try {
      const targetY =
        (window.pageYOffset || document.documentElement.scrollTop || 0) +
        rect.top -
        Math.max(topMargin, Math.round((vh - rect.height) / 2));
      window.scrollTo(0, Math.max(0, targetY));
    } catch {
      try {
        el.scrollIntoView(false);
      } catch {
        // ignore
      }
    }
  }
}

function findNextElement(
  current: HTMLElement,
  candidates: HTMLElement[],
  dir: Direction
): HTMLElement | null {
  const curRect = current.getBoundingClientRect();
  const curCx = curRect.left + curRect.width / 2;
  const curCy = curRect.top + curRect.height / 2;

  let bestEl: HTMLElement | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    if (cand === current) continue;

    const r = cand.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const dx = cx - curCx;
    const dy = cy - curCy;

    let primaryDist = 0;
    let secondaryDist = 0;
    let overlapsOrtho = false;

    if (dir === 'up') {
      if (dy >= -4 && r.bottom > curRect.top + 4) continue;
      if (cy >= curCy - 2) continue;
      primaryDist = curCy - cy;
      secondaryDist = Math.abs(dx);
      overlapsOrtho = r.right > curRect.left - 4 && r.left < curRect.right + 4;
    } else if (dir === 'down') {
      if (dy <= 4 && r.top < curRect.bottom - 4) continue;
      if (cy <= curCy + 2) continue;
      primaryDist = cy - curCy;
      secondaryDist = Math.abs(dx);
      overlapsOrtho = r.right > curRect.left - 4 && r.left < curRect.right + 4;
    } else if (dir === 'left') {
      if (dx >= -4 && r.right > curRect.left + 4) continue;
      if (cx >= curCx - 2) continue;
      primaryDist = curCx - cx;
      secondaryDist = Math.abs(dy);
      overlapsOrtho = r.bottom > curRect.top - 4 && r.top < curRect.bottom + 4;
    } else {
      if (dx <= 4 && r.left < curRect.right - 4) continue;
      if (cx <= curCx + 2) continue;
      primaryDist = cx - curCx;
      secondaryDist = Math.abs(dy);
      overlapsOrtho = r.bottom > curRect.top - 4 && r.top < curRect.bottom + 4;
    }

    // Strongly favor elements aligned on the same row/column for crisp step-by-step remote movement
    const orthoPenalty = overlapsOrtho ? secondaryDist * 0.45 : secondaryDist * 2.8 + 180;
    const score = primaryDist + orthoPenalty;

    if (score < bestScore) {
      bestScore = score;
      bestEl = cand;
    }
  }

  return bestEl;
}

function findAncestorWithAttr(el: HTMLElement, attr: string, value: string): HTMLElement | null {
  let cur: HTMLElement | null = el;
  while (cur && cur !== document.body) {
    if (cur.getAttribute && cur.getAttribute(attr) === value) return cur;
    cur = cur.parentElement;
  }
  return null;
}

function stepChannelListRow(current: HTMLElement, dir: 'up' | 'down'): HTMLElement | null {
  const list = findAncestorWithAttr(current, 'data-tv-channel-list', 'true');
  if (!list) return null;

  const isRow = current.getAttribute('data-tv-channel-row') === 'true';
  if (!isRow) return null;

  const rows = list.querySelectorAll('[data-tv-channel-row="true"]');
  if (rows.length === 0) return null;

  let idx = -1;
  for (let i = 0; i < rows.length; i++) {
    if (rows[i] === current) {
      idx = i;
      break;
    }
  }
  if (idx === -1) return null;

  if (dir === 'down') {
    if (idx + 1 < rows.length) {
      return rows[idx + 1] as HTMLElement;
    }
    // Check if there is a "load more" button inside the channel list and click it so user can keep stepping
    const loadMoreBtn = list.querySelector('[data-tv-load-more="true"]') as HTMLElement | null;
    if (loadMoreBtn) {
      loadMoreBtn.click();
      return null;
    }
    return current;
  }

  if (dir === 'up') {
    if (idx - 1 >= 0) {
      return rows[idx - 1] as HTMLElement;
    }
    // At top channel row -> allow falling back to normal spatial nav (moves up to category tabs / search)
    return null;
  }

  return null;
}

function focusInitialInScope(scope: HTMLElement) {
  const auto = scope.querySelector('[data-tv-autofocus="true"]') as HTMLElement | null;
  if (auto && isElementVisible(auto)) {
    setTvFocusedElement(auto);
    return;
  }
  const activeChannel = scope.querySelector('[data-tv-active-channel="true"]') as HTMLElement | null;
  if (activeChannel && isElementVisible(activeChannel)) {
    setTvFocusedElement(activeChannel);
    return;
  }
  const all = getFocusableElements(scope);
  if (all.length > 0) {
    setTvFocusedElement(all[0]);
  }
}

interface UseTvSpatialNavigationOptions {
  isTvMode: boolean;
  viewKey: string;
  isFullscreen: boolean;
  onStepChannel?: (delta: -1 | 1) => void;
  onYellowButton?: () => void;
}

export function useTvSpatialNavigation({
  isTvMode,
  viewKey,
  isFullscreen,
  onStepChannel,
  onYellowButton,
}: UseTvSpatialNavigationOptions) {
  // Auto-focus first item when TV Mode turns on or view changes
  useEffect(() => {
    if (!isTvMode || isFullscreen) {
      if (!isTvMode) {
        const prev = document.querySelectorAll('.tv-focused');
        for (let i = 0; i < prev.length; i++) {
          prev[i].classList.remove('tv-focused');
        }
      }
      return;
    }

    const timer = window.setTimeout(() => {
      const scope = getActiveScope();
      const active = document.activeElement as HTMLElement | null;
      if (!active || active === document.body || !scope.contains(active) || !isElementVisible(active)) {
        focusInitialInScope(scope);
      } else {
        setTvFocusedElement(active);
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [isTvMode, viewKey, isFullscreen]);

  useEffect(() => {
    const stepFocusDirection = (dir: Direction, targetEl?: HTMLElement | null) => {
      const scope = getActiveScope();
      const candidates = getFocusableElements(scope);
      if (candidates.length === 0) return false;

      const current =
        (targetEl && scope.contains(targetEl) && isElementVisible(targetEl) ? targetEl : null) ||
        (document.querySelector('.tv-focused') as HTMLElement | null);

      if (!current || !scope.contains(current)) {
        focusInitialInScope(scope);
        return true;
      }

      // Satellite-receiver exact 1-by-1 channel stepping when inside the channel list
      if (dir === 'up' || dir === 'down') {
        const steppedRow = stepChannelListRow(current, dir);
        if (steppedRow) {
          setTvFocusedElement(steppedRow);
          return true;
        }
      }

      const next = findNextElement(current, candidates, dir);
      if (next) {
        setTvFocusedElement(next);
        return true;
      }
      return false;
    };

    const activateFocusedElement = () => {
      const scope = getActiveScope();
      const focused =
        (document.querySelector('.tv-focused') as HTMLElement | null) ||
        (document.activeElement as HTMLElement | null);
      if (focused && focused !== document.body && scope.contains(focused) && isElementVisible(focused)) {
        focused.click();
      } else {
        focusInitialInScope(scope);
      }
    };

    activeTvNavHandler = (action: TvNavAction) => {
      if (!isTvMode || isFullscreen) return;
      if (action === 'ok') {
        activateFocusedElement();
        return;
      }
      stepFocusDirection(action);
    };

    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!isTvMode || !target || target === document.body) return;
      if (target.getAttribute('data-tv-skip') === 'true') return;
      const prev = document.querySelectorAll('.tv-focused');
      for (let i = 0; i < prev.length; i++) {
        if (prev[i] !== target) prev[i].classList.remove('tv-focused');
      }
      target.classList.add('tv-focused');
    };

    // Gentle hover-to-focus sync for Smart TV firmware virtual cursors (e.g., VIDAA 2018 / Vewd)
    const onMouseOver = (e: MouseEvent) => {
      if (!isTvMode || isFullscreen) return;
      let node = e.target as HTMLElement | null;
      const scope = getActiveScope();
      while (node && node !== document.body && node !== scope) {
        if (node.getAttribute && node.getAttribute('data-tv-remote-bar') === 'true') return;
        if (node.getAttribute && node.getAttribute('data-tv-skip') === 'true') return;
        const tag = node.tagName;
        const role = node.getAttribute ? node.getAttribute('role') : null;
        if (
          (tag === 'BUTTON' ||
            tag === 'A' ||
            tag === 'SELECT' ||
            role === 'button' ||
            role === 'switch') &&
          !node.hasAttribute('disabled')
        ) {
          if (!node.classList.contains('tv-focused')) {
            const prev = document.querySelectorAll('.tv-focused');
            for (let i = 0; i < prev.length; i++) {
              prev[i].classList.remove('tv-focused');
            }
            node.classList.add('tv-focused');
          }
          return;
        }
        node = node.parentElement;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const rawKey = typeof e.key === 'string' ? e.key : '';
      const keyCode = e.keyCode || 0;

      // Yellow button on Smart TV remotes (Samsung/LG/VIDAA/Philips/HbbTV) toggles Favorite
      if (keyCode === 405 && onYellowButton && !isTypingInEditable(e.target as HTMLElement | null)) {
        e.preventDefault();
        onYellowButton();
        return;
      }

      // Ignore other color buttons safely on older TV remotes (Red/Green/Blue)
      if (keyCode >= 403 && keyCode <= 406) return;

      // Always support hardware CH+ / CH- buttons on TV remotes
      if (keyCode === 427 || keyCode === 33 || rawKey === 'ChannelUp' || rawKey === 'PageUp') {
        if (onStepChannel && !isTypingInEditable(e.target as HTMLElement | null)) {
          e.preventDefault();
          onStepChannel(-1);
          return;
        }
      }
      if (keyCode === 428 || keyCode === 34 || rawKey === 'ChannelDown' || rawKey === 'PageDown') {
        if (onStepChannel && !isTypingInEditable(e.target as HTMLElement | null)) {
          e.preventDefault();
          onStepChannel(1);
          return;
        }
      }

      // Skip spatial navigation when video is in fullscreen (player controls arrows)
      if (isFullscreen) return;

      let dir: Direction | null = null;
      if (rawKey === 'ArrowUp' || keyCode === 38 || keyCode === 19) dir = 'up';
      else if (rawKey === 'ArrowDown' || keyCode === 40 || keyCode === 20) dir = 'down';
      else if (rawKey === 'ArrowLeft' || keyCode === 37 || keyCode === 21) dir = 'left';
      else if (rawKey === 'ArrowRight' || keyCode === 39 || keyCode === 22) dir = 'right';

      // Support Enter/OK/DPAD_CENTER (23, 66, 13) & Media Play (415) on TV remotes
      if (
        !dir &&
        (rawKey === 'Enter' ||
          rawKey === 'OK' ||
          rawKey === 'Select' ||
          keyCode === 13 ||
          keyCode === 23 ||
          keyCode === 66 ||
          keyCode === 415)
      ) {
        const focused =
          (document.activeElement as HTMLElement | null) ||
          (document.querySelector('.tv-focused') as HTMLElement | null);
        if (
          focused &&
          focused.tagName !== 'BUTTON' &&
          focused.tagName !== 'A' &&
          focused.tagName !== 'INPUT' &&
          focused.tagName !== 'SELECT' &&
          focused.tagName !== 'TEXTAREA'
        ) {
          e.preventDefault();
          focused.click();
        } else if (keyCode === 23 && focused) {
          e.preventDefault();
          focused.click();
        }
        return;
      }

      if (!dir) return;

      // Only engage full spatial navigation when TV Mode is active
      if (!isTvMode) return;

      const target = (e.target as HTMLElement | null) || (document.activeElement as HTMLElement | null);
      const isTextInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      const isSelect = target && target.tagName === 'SELECT';

      // Allow Left/Right cursor editing inside text inputs and Up/Down option picking inside native selects
      if (isTextInput && (dir === 'left' || dir === 'right')) return;
      if (isSelect && (dir === 'up' || dir === 'down')) return;

      e.preventDefault();
      e.stopPropagation();

      stepFocusDirection(dir, target);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('mouseover', onMouseOver, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      activeTvNavHandler = null;
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('mouseover', onMouseOver, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isTvMode, isFullscreen, onStepChannel, onYellowButton]);
}

function isTypingInEditable(target: HTMLElement | null): boolean {
  if (!target) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  );
}
