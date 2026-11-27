// 语言：中文 / English。默认跟浏览器语言；右上角可以切换（存在 localStorage，切换后重新载入）。
// 翻译的办法：en.js 是一张“中文原句 → 英文”的表。游戏里所有给玩家看的字，在显示前过一遍 tr()；
// story.js 的数据在载入时整体过一遍 deepTr()。表里没有的句子照原样显示中文（开发时 ?dev 会在控制台列出来）。
import { EN, SELF_EN, GLOSS } from './en.js';

const KEY = 'rumu-lang';
function detect() {
  try {
    const q = new URLSearchParams(location.search).get('lang'); if (q === 'zh' || q === 'en') return q;
    const s = localStorage.getItem(KEY); if (s === 'zh' || s === 'en') return s;
  } catch (e) { /* no storage */ }
  const nav = (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'zh';
  return /^zh/i.test(nav) ? 'zh' : 'en';
}
export const LANG = (typeof globalThis !== 'undefined' && globalThis.__RUMU_LANG) || (typeof location !== 'undefined' ? detect() : 'zh');
export const isEN = LANG === 'en';
export function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) {} const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString(); }

const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
export const missing = new Set();
// one string: the English for it, or the Chinese as it was
export function tr(s) {
  if (!isEN || typeof s !== 'string' || !CJK.test(s)) return s;
  if (Object.prototype.hasOwnProperty.call(EN, s)) return EN[s];
  missing.add(s); return s;
}
// every string inside an object or array, in place (keys stay as they are). skip: objects to leave alone (words written on the slips)
export function deepTr(o, skip = new Set(), seen = new Set()) {
  if (!isEN || !o || typeof o !== 'object' || seen.has(o) || skip.has(o)) return o; seen.add(o);
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') { const t = tr(v); if (t !== v) o[k] = t; }
    else if (v && typeof v === 'object') deepTr(v, skip, seen);
  }
  return o;
}
// after the reveal, “the tomb owner …” on the deductions page becomes “I …”
export const selfEN = t => SELF_EN[t] || t.replace(/\bThe tomb owner's\b/g, 'My').replace(/\bthe tomb owner's\b/g, 'my').replace(/\bThe tomb owner\b/g, 'I').replace(/\bthe tomb owner\b/g, 'me');
// the little English gloss under words written in Chinese (the slips, the coin)
export const gloss = w => (isEN && GLOSS[w]) || '';
// the vessel chart (an SVG made by scripts/draw_typology.py): its few labels
export const trSvg = svg => isEN ? svg.replace(/>([^<>]*[\u4e00-\u9fff][^<>]*)</g, (m, t) => '>' + tr(t) + '<') : svg;
// the Chinese behind an English string (for the play log, so the dashboard reads in one language)
let REV = null;
export function zh(s) {
  if (!isEN || typeof s !== 'string') return s;
  REV ||= Object.fromEntries(Object.entries(EN).map(([k, v]) => [v, k]));
  if (REV[s]) return REV[s];
  for (const sep of [': ', ' · ', '：']) { const i = s.indexOf(sep); if (i > 0) { const a = s.slice(0, i + sep.length), b = s.slice(i + sep.length); if (REV[b]) return (REV[a] || REV[a.trim()] || a) + REV[b]; } }
  return s;
}
