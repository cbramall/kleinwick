/* What kind of device this is, and which look was asked for in the address. */
export const canvas = document.querySelector('#c'), Q = new URLSearchParams(location.search);
/* Phones and tablets have little memory to spare, so they get a lighter village: 0 = computer, 1 = touch device, 2 = one that ran out of puff last time. */
export const LITE = (() => {
  const ask = Q.get('lite'); if (ask) return +ask; if (!matchMedia('(hover: none) and (pointer: coarse)').matches && !(navigator.maxTouchPoints > 2 && /Mac|iPad|iPhone|Android/.test(navigator.userAgent))) return 0;
  try {      // the flag is only still up at the start if the page was cut off while someone was playing
    const S = sessionStorage, up = () => S.setItem('kleinwick-awake', 1), down = () => S.removeItem('kleinwick-awake'); if (S.getItem('kleinwick-awake')) S.setItem('kleinwick-lite', 2); up(); addEventListener('pagehide', down); addEventListener('pageshow', up); document.addEventListener('visibilitychange', () => document.hidden ? down() : up()); return +S.getItem('kleinwick-lite') || 1;
  } catch { return 1; }
})();
export const LOOK = +(Q.get('look') ?? 4);      // ?look=0 old facets, 1 smooth light, 2 rounder shapes, 3 knit and grain, 4 the rebuilt cast
