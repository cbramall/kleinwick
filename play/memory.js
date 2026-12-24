/* The clues found so far, kept between visits, and a few helpers everybody uses. */
export const $ = s => document.querySelector(s), TAU = Math.PI * 2, clues = window.CLUES, voices = window.VOICES, extras = window.EXTRAS;
export const stage = $('#c'), glow = $('#glow'), g = glow.getContext('2d'), Mu = window.Music, Al = window.Alive, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tip = $('#tip'), root = document.documentElement;
export const byId = Object.fromEntries(clues.map((c, i) => [c.id, Object.assign(c, { hour: i + 1 })])), hush = new URLSearchParams(location.search).has('test');

/* ---------- memory (shared with the film version) ---------- */
export let mem = { found: [], met: [], done: false, morning: false };
try { mem = { ...mem, ...JSON.parse(localStorage.getItem('kleinwick') || '{}') }; } catch { /* private window: play without saving */ }
if (mem.story !== 3) { if (!mem.done && !mem.morning) mem.found = []; mem.story = 3; }      // half-way through the older, longer mystery: start this one from the top
mem.found = mem.found.filter(id => byId[id]);
export const nextStop = () => clues.find(c => !mem.found.includes(c.id));      // the journey: the first stop not yet visited
export const save = () => { try { localStorage.setItem('kleinwick', JSON.stringify(mem)); } catch { /* fine */ } };
