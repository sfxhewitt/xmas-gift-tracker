// Small shared helpers. Nothing here touches the page at import time, so the
// game engine can also be run under Node for tests.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const uid = (n = 12) => {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return Array.from(a, (x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
};

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// store(key) reads, store(key, value) writes, store(key, null) removes.
export function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key) || 'null');
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  return null;
}

export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const fmt = (n) => Math.round(n).toLocaleString('en-GB');

export const ordinal = (n) => {
  const v = n % 100;
  if (v >= 11 && v <= 13) return n + 'th';
  return n + (['th', 'st', 'nd', 'rd'][n % 10] || 'th');
};

// A stable short id for a piece of text (used to remember which questions
// have been asked on this TV).
export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

// One ring colour per player.
export const COLOURS = ['#ff5d73', '#4cc9f0', '#ffd166', '#7ae582', '#c77dff', '#ff9f1c', '#f15bb5', '#2ec4b6', '#a3e635', '#8ea8ff', '#ff7b54', '#e9c46a'];

export const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);

// A player is looked up by their name in lower case. A couple of names
// ("constructor", "__proto__") are also the names of things every JavaScript
// object already has, which would make that player look as if they had
// answered before they had. Those get an underscore on the end.
export const playerKey = (name) => {
  const k = String(name).toLowerCase();
  return k in {} ? k + '_' : k;
};
export const has = (obj, key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);
