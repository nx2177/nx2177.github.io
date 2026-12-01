// 小肖的笔记本：登记表（得出结论时自动用毛笔字填上）、推断、想起的事、笔记与日记、想法。
// 纯 DOM，不依赖 three.js。游戏状态放在外面传进来的 state 里，方便存档。
// 本子里不出滚动条：每一部分拆成一块一块，按页面大小排版，放不下就翻到下一页（设计 v3.1，笔记本加宽、不滚动）。
import { tr, trSvg, isEN, selfEN } from './lang.js';
import { PAGES, PAGE_BY_ID, REGISTER_FILLED, REGISTER_FIELDS, FILL, FILL_HAND, REG_NOTE, DEDUCTIONS, DED_HEAD, FILLED_STAMP, MEMORIES, LETTER, SHORT, SELF } from './story.js';
import TYPOLOGY from './typology.js';

const CSS = `
.nb { position: fixed; inset: 0; z-index: 30; background: rgba(6,5,4,.8); display: grid; place-items: center; overflow: hidden;
  padding-block: calc(10px + env(safe-area-inset-top, 0px)) calc(10px + env(safe-area-inset-bottom, 0px));
  padding-left: max(10px, env(safe-area-inset-left, 0px)); padding-right: max(10px, env(safe-area-inset-right, 0px)); }
.nb-book { width: min(1640px, 100%); height: min(1000px, 100%); display: grid; grid-template-rows: auto 1fr; min-height: 0; overflow: hidden; }
.nb-bar { display: flex; gap: 10px; align-items: center; padding: 0 4px 8px 126px; font: 13px var(--font-body); color: var(--dust); }
.nb-bar .tip { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nb-bar .tip.lit { white-space: normal; color: #f0c070; font-weight: 500; border: 1px solid rgba(224,162,74,.55); border-radius: 8px; padding: 6px 10px; background: rgba(34,25,14,.97); animation: tiplit 1.4s ease-in-out infinite; }
@keyframes tiplit { 50% { border-color: rgba(224,162,74,.2); } }
.nb-bar .x { font: 500 13px var(--font-body); color: var(--bone); background: rgba(26,23,20,.9); border: 1px solid var(--line); padding: 7px 14px; cursor: pointer; }
.nb-pane { min-width: 0; min-height: 0; overflow: hidden; padding: 4px 8px 8px 0; }
@media (max-width: 760px) { .nb-bar { padding-left: 4px; } }

.pen { font: 19px/1.35 var(--font-pen); color: var(--ink-pen); }
.brush { font: 22px/1.3 var(--font-brush); color: #120e0a; }
.empty-msg { color: #8a7a5e; font-size: 15px; padding: 18px 0; }

/* the register: rows are blocks so a long form can run onto the next page */
.reg { position: relative; }
.reg h3 { font: 900 22px var(--font-display); letter-spacing: .4em; text-align: center; margin: 0 0 10px; color: #1d1813; }
.reg .cont { font-size: 12px; color: #7a6a50; text-align: right; margin: 0 0 6px; }
.rrow { display: grid; grid-template-columns: 84px 1fr; border: 1px solid #6e604c; margin-top: -1px; font-size: 14px; }
.rrow > div { padding: 5px 7px; min-width: 0; }
.rrow .k { font: 600 13px var(--font-body); color: #2c241a; white-space: nowrap; background: rgba(110,96,76,.06); border-right: 1px solid #6e604c; }
.rrow .k.added { font: 18px var(--font-pen); color: var(--ink-pen); background: none; }
html[lang="en"] .rrow { grid-template-columns: 104px 1fr; } html[lang="en"] .rrow .k { white-space: normal; font-size: 12px; line-height: 1.25; } html[lang="en"] .rrow .k.added { font-size: 14px; line-height: 1.2; }
.rrow .finds { font: 16px/1.5 var(--font-pen); color: var(--ink-pen); display: grid; grid-template-columns: 1fr 1fr; column-gap: 14px; }
.rrow .blankline { display: inline-block; min-width: 5em; border-bottom: 1.2px solid #6e604c; height: 1.1em; vertical-align: bottom; }
.rrow .fillv { font: 23px/1.2 var(--font-brush); color: #120e0a; padding: 0 4px; }
.rrow .fillv.lishu { font-family: "LeiLishu", var(--font-brush); }   /* 12-01：雷的毛笔字 */
.mudph { display: inline-block; height: 1em; }
.mudlayer { position: absolute; left: 0; top: 0; z-index: 2; pointer-events: none; overflow: visible; }
.datemud { position: relative; height: 32px; }
.datemud .mudlayer { left: -10px; top: -7px; }

/* things that can be put beside something else */
[data-thing] { cursor: pointer; border-radius: 2px; transition: background .15s; }
[data-thing]:hover, [data-thing]:focus-visible { background: rgba(224,162,74,.2); outline: none; }

/* the deduction page */
.dedh { font: 26px var(--font-brush); color: #120e0a; margin: 0 0 8px; letter-spacing: .3em; }
.dl { padding: 5px 4px 6px; border-bottom: 1px dashed rgba(110,96,76,.35); }
.dl .dt { font: 21px/1.35 var(--font-brush); color: #120e0a; }
.dl.guess .dt, .dl.q .dt { color: #2a2016; }
.dl.struck .dt { text-decoration: line-through; text-decoration-thickness: 2px; color: rgba(18,14,10,.55); }
.rrow .qm { transition: opacity 1.4s; }
.rrow .qm.out { opacity: 0; }
.fillv .ch { display: inline-block; animation: ink .5s ease both; }
@keyframes ink { from { opacity: 0; filter: blur(2px); } to { opacity: 1; filter: none; } }
.blankline.hl-on { outline: 2px solid #e0a24a; outline-offset: 4px; border-radius: 2px; }   /* a guide points at an empty line of the register (11-29) */
.nb .tapon { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 8; font: 13px var(--font-body); color: #f4ecda; background: rgba(40,30,18,.8); padding: 5px 14px; border-radius: 12px; pointer-events: none; }
.dl .qm.x { text-decoration: line-through; text-decoration-thickness: 2px; color: rgba(18,14,10,.45); }
.dl .repl { font: 17px var(--font-brush); color: #3a2a1a; margin-left: 10px; }
.dl .src { margin-left: 8px; white-space: nowrap; font: 12px var(--font-body); color: #8a7a5e; }
.dl .src i { font-style: normal; display: inline-block; font: 12px var(--font-body); color: #5a4a32; border: 1px solid #b9a888; border-radius: 9px; padding: 0 6px; margin-left: 3px; background: #f4ecda; }
.dl .stamp { display: inline-block; margin-left: 8px; font: 600 11px var(--font-display); color: #a8361e; border: 1.5px solid #a8361e; padding: 0 3px; transform: rotate(-8deg); opacity: .8; }
.dl .ans { font: 18px var(--font-brush); color: #2a1d10; padding-left: 1.4em; }
.dl .ans::before { content: "——"; color: #8a7a5e; margin-right: 4px; }
.self { display: inline-block; transition: opacity 1.6s ease; }
.self.out { opacity: 0; }

/* memories */
.memh { display: flex; align-items: baseline; gap: 10px; margin: 6px 0 6px; }
.memh h5 { font: 600 19px var(--font-display); margin: 0; color: #6b4a22; }
.memh button { font: 12px var(--font-body); color: #5a4a32; background: none; border: 1px solid #b9a888; padding: 2px 8px; cursor: pointer; }
.mempic { height: 150px; background: #2a2016 center / cover no-repeat; border-radius: 2px; margin-bottom: 6px; box-shadow: inset 0 0 30px rgba(0,0,0,.5); }
.memp { font: 17px/1.75 var(--font-brush); color: #3a2614; margin: 0 0 6px; }

/* notes */
.page h5 { font: 22px/32px var(--font-pen); margin: 0; color: var(--ink-pen); }
.page p { margin: 0; font-size: 19px; }   /* 11-23: notes as big as the diary */
.page .item { font-size: 19px; }
.page .note { font: 19px var(--font-pen); color: #2a3f8a; }
.page .scrawl { font: 23px var(--font-pen); color: #23306e; }
.page .scrawl.small { font-size: 18px; color: #4a5590; }
/* 11-29: the last lines of 小肖's last page, written in fright: bigger, pressed hard, sliding off the line; the last word half written, its stroke running off the paper */
.scrawl.shake1 { transform: rotate(-1deg); transform-origin: left center; }
.scrawl.shake2 { margin-top: 4px; font-size: 26px; color: #1b2558; transform: rotate(-2.4deg) translateX(8px); transform-origin: left center; letter-spacing: 2px; }
.scrawl.shake3 { margin-top: 8px; font-size: 31px; color: #131a48; transform: rotate(-4.2deg) translateX(18px); transform-origin: left center; letter-spacing: 5px; white-space: nowrap; }
.scrawl .jc { display: inline-block; }
.halfwo { position: relative; display: inline-block; }
.halfwo .g { display: inline-block; clip-path: inset(0 50% 0 0); }
.halfwo::after { content: ''; position: absolute; left: 46%; top: 44%; width: 1400px; height: 120px; pointer-events: none;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1400' height='120'%3E%3Cpath d='M0 4 C 40 6, 90 14, 160 26 S 420 64, 1400 112' fill='none' stroke='%23131a48' stroke-width='2.6' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat; }
.page .slip { font: 600 17px var(--font-display); letter-spacing: .08em; color: #1d1813; line-height: 1.6; padding: 2px 0 4px 1em; }
.page .item { padding: 0 4px; }
.page .letter { font: 20px/1.75 var(--font-brush); color: #120e0a; white-space: pre-wrap; }
.page .figure svg { display: block; width: 100%; height: auto; }
.page .pen { color: #23306e; }

/* thoughts */
.cmpl { padding: 5px 0 6px; border-bottom: 1px dotted rgba(110,96,76,.35); }
.cmpl .pr { font: 13px/1.5 var(--font-body); color: #6b5a40; }
.cmpl .pr .by { color: #a08c6a; } .cmpl .pr .n { color: #a08c6a; font-size: 12px; }
.cmpl .ln { font: 15px/1.55 var(--font-display); color: #2c241a; }
.cmpl.no .ln { color: #8a7a62; }
.cmpl.ok .ln { font-weight: 700; }
.cmpl .to { font: 17px/1.5 var(--font-brush); color: #120e0a; }
.th { font: 15px/1.6 var(--font-display); color: #2c241a; padding: 3px 0; border-bottom: 1px dotted rgba(110,96,76,.3); }
.th .m { font-family: var(--font-brush); color: #7a4a14; }

/* ---- the book ---- */
.bk { height: 100%; display: flex; justify-content: center; }
.cover { position: relative; height: 100%; box-sizing: border-box; aspect-ratio: 1.5; max-width: calc(100% - 118px); margin-left: 118px; padding: 9px;
  background: radial-gradient(ellipse at 20% 30%, #4a4b45, transparent 60%), radial-gradient(ellipse at 80% 70%, #3d3f3a, transparent 55%), #2f302c;
  border-radius: 3px; box-shadow: 0 14px 34px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.05); }
.cover:has(.spread.one) { aspect-ratio: .72; }
.spread { position: relative; height: 100%; perspective: 2400px; z-index: 1; }
.slot { position: absolute; top: 0; bottom: 0; width: 50%; transition: filter .8s, opacity .8s; }
.slot.newpg { z-index: 4; animation: newpg 1.1s ease-in-out 3; outline: 3px solid rgba(224,162,74,.9); outline-offset: -3px; }
@keyframes newpg { 0%,100% { box-shadow: 0 0 0 0 rgba(224,162,74,0); } 50% { box-shadow: 0 0 0 6px rgba(224,162,74,.35), 0 0 40px rgba(224,162,74,.6); } }
.slot.dimpg { filter: brightness(.45) saturate(.6); }
.newtag { position: absolute; top: 10px; right: 14px; z-index: 6; font: 600 13px var(--font-body, sans-serif); color: #1a1209; background: #e0a24a; padding: 4px 10px; box-shadow: 0 2px 8px rgba(0,0,0,.35); transition: opacity 1.2s; pointer-events: none; }
.newtag.out { opacity: 0; }
.slot.L { left: 0; box-shadow: -1px 0 0 #e4dccb, -2px 1px 0 #cfc6b2, -3px 1px 0 #e4dccb, -4px 2px 0 #c4baa4; }
.slot.R { left: 50%; box-shadow: 1px 0 0 #e4dccb, 2px 1px 0 #cfc6b2, 3px 1px 0 #e4dccb, 4px 2px 0 #c4baa4; }
.spread.one .slot.L { display: none; }
.spread.one .slot.R { left: 0; width: 100%; }
.slot::after, .face::before { content: ""; position: absolute; top: 0; bottom: 0; width: 46px; pointer-events: none; z-index: 3; }
.slot.L::after, .leaf.onL .face::before { right: 0; background: linear-gradient(to left, rgba(60,45,25,.28), rgba(60,45,25,.08) 40%, transparent); }
.slot.R::after, .leaf.onR .face::before { left: 0; background: linear-gradient(to right, rgba(60,45,25,.28), rgba(60,45,25,.08) 40%, transparent); }
.spread.one .slot.R::after, .spread.one .leaf.onR .face::before { width: 14px; }
.gutter { position: absolute; left: calc(50% - 1px); top: 0; bottom: 0; width: 2px; background: rgba(40,30,18,.35); z-index: 4; pointer-events: none; }
.spread.one .gutter { display: none; }
.lf { position: absolute; inset: 0; overflow: hidden; background: #f7f3e8; color: var(--ink-print); }
.lf::before { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 2;
  background: radial-gradient(ellipse at 30% 20%, rgba(255,255,255,.35), transparent 60%), radial-gradient(ellipse at 80% 90%, rgba(150,120,70,.08), transparent 55%); }
.lf-in { position: relative; height: 100%; box-sizing: border-box; overflow: hidden; padding: 30px 30px 34px 34px; font-size: 15px; line-height: 32px; }
.lf.lined .lf-in { background: repeating-linear-gradient(to bottom, transparent 0 31px, #cdd7e6 31px 32px); background-attachment: local; }
.lf.lined .lf-in { padding-top: 32px; }
.lf.lined .page p, .lf.lined .page .pen, .lf.lined .page .scrawl, .lf.lined .page .note, .lf.lined .page .letter { line-height: 32px; }
.lf.lined .page .slip { line-height: 32px; padding: 0 0 0 1em; }
.lf.form { background: #f4efe1; }
.lf.form .lf-in { padding: 24px 22px 26px 26px; line-height: 1.5; }
.lf.ded { background: #f3ecdc; }
.lf.ded .lf-in { line-height: 1.5; }
.lf.mem { background: #efe6d2; }
.lf.mem .lf-in { line-height: 1.5; }
.lf.wet { background: #ede4cf; }
.lf.wet::after { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 2;
  background: radial-gradient(circle at 70% 78%, rgba(110,85,45,.24), transparent 42%), radial-gradient(circle at 18% 92%, rgba(110,85,45,.2), transparent 32%), radial-gradient(circle at 90% 20%, rgba(110,85,45,.12), transparent 25%); }
.lf.plain { background: #f2ede0; }
.lf.log { background: #f5f1e6; }
.lf.log .lf-in { line-height: 1.5; }
.lf .folio { position: absolute; bottom: 8px; right: 16px; font: 11px var(--font-data); color: #a49478; z-index: 3; }
.lf.measure { visibility: hidden; pointer-events: none; z-index: -1; }
.leaf { position: absolute; top: 0; bottom: 0; width: 50%; transform-style: preserve-3d; z-index: 5; will-change: transform; }
.leaf.onR { left: 50%; transform-origin: left center; }
.leaf.onL { left: 0; transform-origin: right center; }
.spread.one .leaf.onR { left: 0; width: 100%; }
.face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 0 6px rgba(0,0,0,.15); }
.face.back { transform: rotateY(180deg); }
.face::after { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 4; opacity: var(--sh, 0); background: linear-gradient(to right, rgba(30,22,12,.55), rgba(30,22,12,.15)); }
.leaf.onL .face.front::after, .leaf.onR .face.back::after { background: linear-gradient(to left, rgba(30,22,12,.55), rgba(30,22,12,.15)); }
.castshade { position: absolute; inset: 0; pointer-events: none; z-index: 3; opacity: 0; background: linear-gradient(to right, rgba(20,14,6,.55), transparent 65%); }
.slot.L .castshade { background: linear-gradient(to left, rgba(20,14,6,.55), transparent 65%); }
.spread.turning .corner { pointer-events: none; }
.corner { position: absolute; bottom: 0; width: 64px; height: 64px; z-index: 6; border: 0; padding: 0; background: none; cursor: pointer; touch-action: none; }
.corner.next { right: 0; } .corner.prev { left: 0; }
.corner::before { content: ""; position: absolute; bottom: 0; width: 26px; height: 26px; transition: width .18s, height .18s; filter: drop-shadow(-2px -2px 2px rgba(0,0,0,.18)); }
.corner.next::before { right: 0; background: linear-gradient(315deg, #2f302c 0 50%, #d8ceb6 50%, #f1ebdc 100%); }
.corner.prev::before { left: 0; background: linear-gradient(45deg, #2f302c 0 50%, #d8ceb6 50%, #f1ebdc 100%); filter: drop-shadow(2px -2px 2px rgba(0,0,0,.18)); }
.corner:hover::before, .corner:focus-visible::before { width: 44px; height: 44px; }
.stk { position: absolute; left: -118px; top: 9px; bottom: 9px; width: 132px; z-index: 0; }
.sticky { position: absolute; right: 0; height: 31px; min-width: 74px; max-width: 128px; padding: 0 18px 0 9px; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  font: 14px/31px var(--font-pen); color: #3a3022; border: 0; border-radius: 2px 0 0 2px; cursor: pointer; opacity: .93;
  box-shadow: 1px 1px 2px rgba(0,0,0,.28), inset -14px 0 10px -10px rgba(0,0,0,.12); transform: translateX(6px); transition: transform .15s; }
.sticky:hover { transform: translateX(0); }
.sticky.cur { transform: translateX(-10px); opacity: 1; font-weight: 600; }
.sticky .dot { color: #b0581c; margin-left: 3px; }
/* phones held upright (narrow): one page, laid out at a fixed size and scaled down to fit whole; the tabs become a row above it */
.nb-bar .x { flex: none; }
.nb-strip { display: none; }
.nb.narrow { background: rgba(6,5,4,.95); }
.nb.narrow .nb-book { grid-template-rows: auto auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); }
.nb.narrow .nb-bar { padding: 0 0 6px; align-items: flex-start; }
.nb.narrow .nb-bar .tip { white-space: normal; font-size: 12px; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.nb.narrow .nb-strip { display: block; overflow-x: auto; padding: 2px 0 8px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
.nb.narrow .nb-strip::-webkit-scrollbar { display: none; }
.nb.narrow .stk { position: static; display: flex; gap: 6px; width: max-content; }
.nb.narrow .sticky { position: static; transform: none; height: 30px; min-width: 0; max-width: none; padding: 0 10px; border-radius: 2px; font-size: 14px; line-height: 30px; }
.nb.narrow .sticky.cur { transform: none; box-shadow: 0 0 0 2px #f3e6c4, 1px 1px 2px rgba(0,0,0,.28); }
.nb.narrow .nb-pane { padding: 0; }
.nb.narrow .bk { position: relative; display: block; margin: 0 auto; }
.nb.narrow .cover { position: absolute; left: 0; top: 0; aspect-ratio: auto; max-width: none; margin: 0; transform-origin: 0 0; }
.nb.narrow .corner { width: 96px; height: 96px; }
.nb.narrow .corner::before { width: 44px; height: 44px; }
`;

const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
// a thing that can be put beside something else (click → the comparison table)
const thing = (el, key, title = tr('放在旁边看')) => { el.dataset.thing = key; el.tabIndex = 0; el.title = title; return el; };

// onView(pages, how): play data — the pages in view each time they change while the book is open ([{ id: section id, part: its n-th page }], how it got there)
export function createNotebook({ state, save, getArtifact, nameOf = k => k, onOpenChange, onCompare, memoryPicture, replayMemory, onView = () => {}, sfx = () => {} }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const root = h('div', { class: 'nb', hidden: true, role: 'dialog', 'aria-label': tr('笔记本') });
  const bar = h('div', { class: 'nb-bar' }, h('span', { class: 'tip' }, tr('点一条推断、登记表或笔记里的一条，可以拿去和别的东西放在一起看。')),
    h('button', { class: 'x', onclick: () => api.close() }, tr('合上 (N)')));
  const pane = h('div', { class: 'nb-pane' }), strip = h('div', { class: 'nb-strip' });
  root.append(h('div', { class: 'nb-book' }, bar, strip, pane));
  document.body.append(root);
  root.addEventListener('click', e => { const t = e.target.closest('[data-thing]'); if (t && !e.target.closest('button')) { e.preventDefault(); onCompare?.(t.dataset.thing); } });
  root.addEventListener('keydown', e => { const t = e.target.closest?.('[data-thing]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onCompare?.(t.dataset.thing); } });

  const has = id => state.deds.some(d => d.id === id);
  const selfText = t => {      // after the reveal “墓主人” becomes “我”
    if (isEN) return [state.iAm && state.iAmShown ? selfEN(t) : t];
    if (!state.iAm || !t.includes(SELF[0])) return [t];
    const out = []; t.split(SELF[0]).forEach((s, i) => { if (i) out.push(h('span', { class: 'self' }, state.iAmShown ? SELF[1] : SELF[0])); if (s) out.push(s); });
    return out;
  };

  /* ---------- mud ---------- */
  // 淤泥：一团不规则的泥，边缘用噪声扰动。被糊住的原文不放进页面。
  let mudSeq = 0;
  function mudSvg(W, H, d, drops) {
    const id = 'm' + (++mudSeq), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'mudlayer'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<defs>
<filter id="${id}e" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7"/></filter>
<filter id="${id}t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .15  0 0 0 0 .09  0 0 0 .4 -.12"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<radialGradient id="${id}g" cx="40%" cy="45%" r="70%"><stop offset="0" stop-color="#33281b"/><stop offset=".7" stop-color="#463726"/><stop offset="1" stop-color="#5e4b32"/></radialGradient></defs>
<g filter="url(#${id}e)"><path d="${d}" fill="#8a7450" opacity=".45" transform="translate(3 2)"/><path d="${d}" fill="url(#${id}g)"/><path d="${d}" filter="url(#${id}t)"/></g>${drops}`;
    return svg;
  }
  const f1 = v => v.toFixed(1);
  function smooth(pts) {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let d = 'M' + mid(pts.at(-1), pts[0]).map(f1).join(' ');
    pts.forEach((p, i) => { const m = mid(p, pts[(i + 1) % pts.length]); d += `Q${f1(p[0])} ${f1(p[1])} ${f1(m[0])} ${f1(m[1])}`; });
    return d + 'Z';
  }
  const drop = (x, y, r, o = .7) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r * 1.4)}" ry="${f1(r)}" fill="#3e3021" opacity="${f1(o)}"/>`;
  function offsetIn(el, root) {   // layout coordinates: right even while the page is turning
    let x = 0, y = 0;
    while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x, y };
  }
  // 登记表开头几栏：一整团泥，右边沿着每栏露出来的那两个字走
  function layMud(root) {
    if (!root.isConnected || !root.offsetWidth) return;
    const keeps = [...root.querySelectorAll('.keep')]; if (!keeps.length) return;
    const cells = keeps.map(k => { const td = k.closest('.v'), o = offsetIn(td, root); return { l: o.x, t: o.y, b: o.y + td.offsetHeight }; });
    const ks = keeps.map(k => offsetIn(k, root).x);
    const x0 = cells[0].l - 14, y0 = cells[0].t - 4, y1 = cells.at(-1).b + 6;
    let t = 7; const rnd = () => ((t = (t * 9301 + 49297) % 233280) / 233280);
    const right = [];
    ks.forEach((kx, i) => { const c = cells[i], e = kx - 7; right.push([e + 4 + rnd() * 6, c.t + 2], [e - rnd() * 4, (c.t + c.b) / 2], [e + rnd() * 8, c.b - 1]); });
    const span = (a, b, y, n, j) => Array.from({ length: n }, (_, i) => [a + (b - a) * (i + 1) / (n + 1), y + (rnd() - .5) * j]);
    const left = [[x0 + 6, y1 - 2], [x0 - 4, (y0 + y1) * .62], [x0 + 3, (y0 + y1) * .35], [x0 + 8, y0 + 4]];
    const pts = [...span(x0, right[0][0], y0 - 2, 4, 12), ...right, ...span(right.at(-1)[0], x0, y1 + 2, 4, 14), ...left];
    let drops = '';
    for (let i = 0; i < 9; i++) { const c = right[(rnd() * right.length) | 0]; drops += drop(c[0] + 8 + rnd() * 26, c[1] + (rnd() - .5) * 20, 1 + rnd() * 2.5, .55 + rnd() * .35); }
    for (let i = 0; i < 4; i++) drops += drop(x0 - 8 - rnd() * 12, y0 + rnd() * (y1 - y0), 1 + rnd() * 1.5, .6);
    root.querySelector(':scope > .mudlayer')?.remove();
    root.append(mudSvg(root.offsetWidth, y1 + 30, smooth(pts), drops));
  }
  const mudObs = new ResizeObserver(es => { for (const e of es) e.target.isConnected ? layMud(e.target) : mudObs.unobserve(e.target); });
  function dateMud() {   // 最后一页页首的日期也糊住了：一小团泥
    const W = 170, H = 46; let t = 3; const rnd = () => ((t = (t * 9301 + 49297) % 233280) / 233280);
    const pts = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, r = .82 + rnd() * .3; return [W * .46 + Math.cos(a) * W * .4 * r, H * .5 + Math.sin(a) * H * .36 * r]; });
    let drops = ''; for (let i = 0; i < 5; i++) drops += drop(W * .86 + rnd() * W * .1, 6 + rnd() * (H - 12), 1 + rnd() * 2);
    return h('div', { class: 'datemud' }, mudSvg(W, H, smooth(pts), drops));
  }

  // a shaking hand: every character a little off its neighbours (the same every time the page is drawn)
  function jitter(el) {
    let k = 0;
    const walk = n => { for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) { const f = document.createDocumentFragment();
        for (const ch of c.textContent) { if (ch === ' ') { f.appendChild(document.createTextNode(' ')); continue; } k++; const r = Math.sin(k * 12.9898) * 43758.5453, u = r - Math.floor(r), w = Math.sin(k * 78.233) * 9631.3, v = w - Math.floor(w);
          f.appendChild(h('span', { class: 'jc', style: `transform: translateY(${((u - .5) * 6).toFixed(1)}px) rotate(${((v - .5) * 14).toFixed(1)}deg)` }, ch)); }
        c.replaceWith(f); }
      else if (!c.classList?.contains('halfwo')) walk(c); } };
    walk(el);
  }

  /* ---------- sections, as lists of blocks ---------- */
  // A block is a function that builds a fresh element (the same block is built again for the page you turn and the one under it).
  // head(cont) builds the top of every page of a section; cont is true on the pages after the first.
  function regSection() {
    const blocks = [];
    const row = (k, v, cls = '') => h('div', { class: 'rrow' }, h('div', { class: 'k ' + cls }, k), h('div', { class: 'v' }, v));
    for (const [k, v, m] of REGISTER_FILLED) {
      if (m?.mud) blocks.push(() => row(k, h('span', { class: 'pen' }, h('span', { class: 'mudph', style: `width:${m.mud}em` }), h('span', { class: 'keep' }, m.keep))));
      else if (k === '@finds') {
        const finds = [...new Set(state.seen.map(id => getArtifact(id)).filter(a => a && !a.noFind).map(a => a.name))];
        if (!finds.length) blocks.push(() => row(tr('随葬器物'), h('span', { class: 'pen', style: 'color:#8a94b8' }, tr('（看到一件记一件）'))));
        for (let i = 0; i < finds.length; i += 6) { const chunk = finds.slice(i, i + 6);
          blocks.push(() => row(i ? '' : tr('随葬器物'), h('div', { class: 'finds' }, chunk.map(f => h('div', {}, f))))); }
      } else if (m?.key) blocks.push(() => row(k, thing(h('span', { class: 'pen' }, v), 'g:' + m.key, tr('这一栏：放在旁边看'))));   // 11-30：位置方向、形制尺寸、葬具能拿去对照
      else blocks.push(() => row(k, h('span', { class: 'pen' }, v)));
    }
    // a filled line is written in brush (with its question mark, if it rests on a guess); an empty line can be put beside something (v3.2 rule 3)
    const cell = p => {
      if (!state.fills[p.f] || hiding.has(p.f)) { const b = h('span', { class: 'blankline', 'data-fill': p.f }); return hiding.has(p.f) ? b : thing(b, 'f:' + p.f, tr('这一栏：放在旁边看')); }
      return h('span', { class: isEN ? 'fillv' : 'fillv lishu', 'data-fill': p.f }, isEN ? FILL[p.f] : FILL_HAND[p.f], state.fills[p.f] === 'q' || unq.has(p.f) ? h('span', { class: 'qm' }, '？') : null);
    };
    const field = f => { const b = () => row(f.k, h('span', {}, f.parts.map(p => typeof p === 'string' ? h('span', { class: 'pen' }, p) : cell(p))), f.printed ? '' : 'added');
      b.fields = f.parts.filter(p => p.f).map(p => p.f); blocks.push(b); };
    REGISTER_FIELDS.filter(f => f.printed).forEach(field);
    blocks.push(() => row(tr('备注'), h('span', { class: 'pen' }, REG_NOTE)));
    REGISTER_FIELDS.filter(f => !f.printed).forEach(field);
    return { id: 'reg', sticky: tr('登记表'), cls: 'form', blocks,
      head: cont => cont ? h('div', { class: 'reg' }, h('div', { class: 'cont' }, tr('（续）'))) : thing(h('h3', {}, tr('墓葬登记表')), 'r:reg', tr('登记表：放在旁边看')),
      wrap: el => { el.classList.add('reg'); mudObs.observe(el); } };
  }
  function dedLine(d) {
    if (hidingDed.has(d.id)) return h('div', { class: 'dl ' + DEDUCTIONS[d.id].kind, 'data-dedw': d.id });   // about to be written in front of the player
    const D = DEDUCTIONS[d.id], struck = state.struck[d.id], qx = D.kind === 'guess' && state.qmark.includes(d.id);
    let text = D.t, qm = null;
    if (qx && text.endsWith('？')) { text = text.slice(0, -1); qm = h('span', { class: 'qm x' }, '？'); }
    else if (state.dedQ?.[d.id]) qm = h('span', { class: 'qm' }, '？');                       // rests on a guess
    else if (D.kind !== 'guess' && state.qmark.includes(d.id)) qm = h('span', { class: 'qm x' }, '？');   // and was settled later
    const kids = [h('span', { class: 'dt' }, selfText(text), qm)];
    if (struck && DEDUCTIONS[struck]) kids.push(h('span', { class: 'repl' }, selfText(DEDUCTIONS[struck].t)));
    if (d.from?.length) kids.push(h('span', { class: 'src' }, '——', d.from.map(k => h('i', {}, short(k)))));
    if (D.fill && state.deds.some(x => x.id === d.id)) kids.push(h('span', { class: 'stamp' }, FILLED_STAMP));
    for (const a of state.answers[d.id] || []) kids.push(h('div', { class: 'ans' }, tr(a)));
    return thing(h('div', { class: 'dl ' + D.kind + (struck ? ' struck' : '') }, kids), 'd:' + d.id);
  }
  function short(k) {
    const [t, id] = [k.slice(0, 1), k.slice(2)];
    if (t === 'm') return tr('记忆·') + (MEMORIES[id]?.title || '');
    if (t === 'd') return tr('推断');
    return SHORT[id] || (t === 'a' ? getArtifact(id)?.name : PAGE_BY_ID[id]?.title) || id;
  }
  function dedSection() {
    const shown = state.deds.filter(d => !DEDUCTIONS[d.id]?.hidden);
    const blocks = shown.length ? shown.map(d => Object.assign(() => dedLine(d), { fields: ['ded:' + d.id] })) : [() => h('div', { class: 'empty-msg' }, tr('还什么也没写。'))];
    return { id: 'ded', sticky: tr('推断'), cls: 'ded', blocks,
      head: cont => thing(h('div', { class: 'dedh' }, DED_HEAD + (cont ? tr('（续）') : '')), 'r:ded', tr('推断页：放在旁边看')) };
  }
  function memSection() {
    if (!state.memories.length) return null;
    const blocks = [];
    for (const id of state.memories) {
      const m = MEMORIES[id]; if (!m) continue;
      blocks.push(() => h('div', { class: 'memh' }, h('h5', {}, tr('「') + m.title + tr('」')),   // 12-01: a memory is not something to compare
        h('button', { onclick: e => { e.stopPropagation(); replayMemory?.(id); } }, tr('重看'))));
      blocks.push(() => { const pic = h('div', { class: 'mempic' }); memoryPicture?.(id).then(url => { if (url) pic.style.backgroundImage = `url(${url})`; }); return pic; });
      m.p.forEach(t => blocks.push(() => h('p', { class: 'memp' }, t)));
    }
    return { id: 'mem', sticky: tr('想起的事'), cls: 'mem', blocks, head: cont => h('div', { class: 'dedh', style: 'font-size:20px' }, tr('想起的事') + (cont ? tr('（续）') : '')) };
  }
  function noteSection(p) {
    const blocks = [];
    for (const b of p.blocks) {
      if (b.item) blocks.push(() => thing(h('div', { class: 'item', html: b.html }), 'n:' + b.item, b.name + tr('：放在旁边看')));
      else if (b.figure) blocks.push(() => { const f = h('div', { class: 'figure', html: trSvg(TYPOLOGY) }); return thing(f, 'n:' + p.id, tr('器形图：放在旁边看')); });
      else blocks.push(() => { const el = h('div', { html: b.p }); el.querySelectorAll('.jit').forEach(jitter); return el; });
    }
    if (p.last && state.letter) LETTER.forEach(t => blocks.push(() => h('div', { class: 'letter' }, t)));
    const whole = !p.blocks.some(b => b.item || b.figure);   // a page with no separate entries is compared as a whole
    return { id: p.id, sticky: p.diary ? null : p.title, cls: 'lined' + (p.wet ? ' wet' : ''), note: true, blocks,
      head: cont => p.last ? (cont ? h('div', {}) : dateMud()) : (whole ? thing(h('h5', {}, p.title + (cont ? tr('（续）') : '')), 'n:' + p.id, p.title + tr('：放在旁边看')) : h('h5', {}, p.title + (cont ? tr('（续）') : ''))),
      wrap: el => el.classList.add('page') };
  }
  function thoughtSection() {
    return null;   // 11-21: no thoughts page any more (they wait on screen until read)
    return { id: 'thoughts', sticky: tr('想法'), cls: 'log', blocks: state.thoughts.map(x => () => h('div', { class: 'th' }, x.mem ? h('span', { class: 'm' }, tr(x.mem) + '　') : null, tr(x.t))),
      head: cont => h('div', { class: 'dedh', style: 'font-size:20px' }, tr('想法') + (cont ? tr('（续）') : '')) };
  }
  // 11-30（顺子）：比过的 —— 拿什么和什么比过、当时想到什么。最新的在最前；同一对合成一条
  function cmpSection() {
    const log = (state.cmpLog || []).slice().reverse();
    const blocks = log.length ? log.map(x => () => {
      const ok = x.d?.length > 0;
      return h('div', { class: 'cmpl' + (ok ? ' ok' : x.r === 'fail' || x.r === 'field' ? ' no' : '') },
        h('div', { class: 'pr' }, nameOf(x.a), h('span', { class: 'by' }, ' × '), nameOf(x.b), x.n > 1 ? h('span', { class: 'n' }, isEN ? ` (${x.n} times)` : `（${x.n}次）`) : null),
        x.t ? h('div', { class: 'ln' }, selfText(tr(x.t))) : null,
        ...(ok ? x.d.filter(id => DEDUCTIONS[id]).map(id => h('div', { class: 'to' }, '→ ' + selfText(DEDUCTIONS[id].t))) : []));
    }) : [() => h('div', { class: 'empty-msg' }, tr('还没比过什么。'))];
    return { id: 'cmps', sticky: tr('比过的'), cls: 'log', blocks,
      head: cont => h('div', { class: 'dedh', style: 'font-size:20px' }, tr('比过的') + (cont ? tr('（续）') : '')) };
  }
  function sections() {
    const S = [regSection(), dedSection(), memSection()];
    for (const p of PAGES) if (state.pages.includes(p.id)) S.push(noteSection(p));
    if (state.book) S.push(cmpSection());
    S.push(thoughtSection());
    return S.filter(Boolean);
  }

  /* ---------- pagination: fill each page with as many blocks as fit ---------- */
  let book = null, dirty = true;
  const hiding = new Set(), unq = new Set();   // lines being written right now / question marks about to fade
  const measure = h('div', { class: 'lf measure' });
  function pageInner(sec, cont) {
    const inn = h('div', { class: 'lf-in' }), body = h('div', {});
    inn.append(body); body.append(sec.head(cont)); sec.wrap?.(body);
    return { inn, body };
  }
  function paginate() {
    if (!dirty && book) return book;
    const two0 = two, slot = two ? slotR : slotR;
    measure.className = 'lf measure';
    slot.append(measure);
    const out = [];
    for (const sec of sections()) {
      let k = 0, cont = false;
      while (k < sec.blocks.length || (k === 0 && !sec.blocks.length)) {
        measure.className = 'lf measure ' + sec.cls;
        const { inn, body } = pageInner(sec, cont); measure.replaceChildren(inn);
        const page = { sec, from: k, to: k, cont, fields: [] };
        while (k < sec.blocks.length) {
          const el = sec.blocks[k](); body.append(el);
          if (inn.scrollHeight > inn.clientHeight + 1 && page.to > page.from) { el.remove(); break; }
          page.fields.push(...(sec.blocks[k].fields || [])); k++; page.to = k;
        }
        out.push(page); cont = true;
        if (!sec.blocks.length) break;
      }
    }
    measure.remove();
    out.forEach((p, i) => { p.n = i + 1; });
    if (out.length % 2 && two0) out.push({ blank: true });
    book = out; dirty = false; return out;
  }
  function pageEl(pg) {
    if (!pg || pg.blank) return h('div', { class: 'lf plain' });
    const el = h('div', { class: 'lf ' + pg.sec.cls });
    const { inn, body } = pageInner(pg.sec, pg.cont);
    for (let i = pg.from; i < pg.to; i++) body.append(pg.sec.blocks[i]());
    el.append(inn, h('div', { class: 'folio' }, String(pg.n)));
    return el;
  }

  /* ---------- note pages read ---------- */
  function readPage(id) {
    if (!PAGE_BY_ID[id] || state.read.includes(id)) return;
    state.read.push(id); save(); api.onRead?.(id);
  }

  /* ---------- the book: spreads, sticky tabs, page turning ---------- */
  const STICKY_COLORS = ['#e9b8b0', '#f1d9a6', '#c9dcb5', '#b6d3d6', '#c7c4e2', '#e8c6d9', '#d9ccb0', '#bcd4c2', '#f0c9a8', '#c1cde0', '#e3d3a8', '#cfe0c4'];
  let at = 0, two = true, gotoId = 'reg', flipping = null; const hidingDed = new Set();
  let viewHow = 'open', viewKey = '';   // how the pages in view got there: open | corner | drag | key | sticky | write | resize
  const bk = h('div', { class: 'bk' }), stk = h('div', { class: 'stk' }), spread = h('div', { class: 'spread' });
  const slotL = h('div', { class: 'slot L' }), slotR = h('div', { class: 'slot R' });
  const cornerN = h('button', { class: 'corner next', title: tr('翻到下一页（→）'), 'aria-label': tr('下一页') });
  const cornerP = h('button', { class: 'corner prev', title: tr('翻回上一页（←）'), 'aria-label': tr('上一页') });
  spread.append(slotL, slotR, h('div', { class: 'gutter' }), cornerP, cornerN);
  const cover = h('div', { class: 'cover' }, stk, spread); bk.append(cover);
  // narrow screens: a single page of a fixed size (the same layout a desktop single page gets), scaled to fit whole
  const NARROW_W = 640, CW = 478, CH = 664;
  function layout() {
    const narrow = root.clientWidth < NARROW_W;
    root.classList.toggle('narrow', narrow);
    if (narrow) {
      if (stk.parentNode !== strip) strip.append(stk);
      two = false;
      const s = Math.min(1, pane.clientWidth / CW, pane.clientHeight / CH);
      cover.style.width = CW + 'px'; cover.style.height = CH + 'px'; cover.style.transform = `scale(${s})`;
      bk.style.width = CW * s + 'px'; bk.style.height = CH * s + 'px';
    } else {
      if (stk.parentNode !== cover) cover.prepend(stk);
      for (const k of ['width', 'height', 'transform']) cover.style[k] = '';
      bk.style.width = bk.style.height = '';
      two = pane.clientWidth >= 820;
    }
  }

  let animateSelf = false;
  function drawBook() {
    const n = two ? 2 : 1;
    spread.classList.toggle('one', !two);
    pane.replaceChildren(bk);
    const P = paginate();
    if (gotoId) { const i = gotoId.startsWith('f:') ? P.findIndex(d => d.fields?.includes(gotoId.slice(2))) : P.findIndex(d => d.sec?.id === gotoId); if (i >= 0) at = i - (i % n); gotoId = null; }
    at = Math.max(0, Math.min(at - (at % n), P.length - 1 - ((P.length - 1) % n)));
    if (two) { slotL.replaceChildren(pageEl(P[at])); slotR.replaceChildren(pageEl(P[at + 1])); }
    else { slotL.replaceChildren(); slotR.replaceChildren(pageEl(P[at])); }
    for (const d of P.slice(at, at + n)) if (d.sec?.note) readPage(d.sec.id);
    { const pages = P.slice(at, at + n).filter(d => d && !d.blank).map(d => ({ id: d.sec.id, part: P.slice(0, P.indexOf(d) + 1).filter(x => x.sec?.id === d.sec.id).length }));
      const key = pages.map(p => p.id + '#' + p.part).join(' ');
      if (!root.hidden && key !== viewKey) { viewKey = key; onView(pages, viewHow); } viewHow = 'resize'; }
    drawStickies(P);
    cornerP.hidden = at === 0; cornerN.hidden = at + n >= P.length;
    // after the reveal, the first time the deduction page is open: “墓主人” fades and becomes “我”
    if (state.iAm && !state.iAmShown && P.slice(at, at + n).some(d => d.sec?.id === 'ded')) {
      const spans = [...spread.querySelectorAll('.self')];
      state.iAmShown = true; save();
      setTimeout(() => { spans.forEach(s => s.classList.add('out')); setTimeout(() => { spans.forEach(s => { s.textContent = SELF[1]; s.classList.remove('out'); }); dirty = true; }, 1700); }, 900);
    }
    if (api.hlKey) spread.querySelectorAll(`[data-thing="${api.hlKey}"]`).forEach(el => el.classList.add('hl-on'));   // a tutorial points at this entry
    // 11-22: a page just picked up: it glows, the facing page dims, a slip says so (once)
    if (api.flash) { const shown = P.slice(at, at + n), i = shown.findIndex(d => d.sec?.id === api.flash);
      if (i >= 0) { const s = two ? (i ? slotR : slotL) : slotR, o = two ? (i ? slotL : slotR) : null; api.flash = null;
        s.classList.add('newpg'); o?.classList.add('dimpg'); s.append(h('div', { class: 'newtag' }, tr('刚捡到的一页')));
        setTimeout(() => { s.classList.remove('newpg'); o?.classList.remove('dimpg'); s.querySelector('.newtag')?.classList.add('out'); }, 3200); } }
  }
  function drawStickies(P) {
    const n = two ? 2 : 1, seen = new Set();
    const tabs = []; P.forEach((d, i) => { if (d.sec?.sticky && !seen.has(d.sec.id)) { seen.add(d.sec.id); tabs.push([d, i]); } });
    const gap = Math.min(38, ((spread.clientHeight || 700) - 40) / Math.max(1, tabs.length));
    stk.replaceChildren(...tabs.map(([d, i], k) => {
      const last = P.findLastIndex(x => x.sec?.id === d.sec.id);
      return h('button', { class: 'sticky' + (last >= at && i < at + n ? ' cur' : ''), style: `top:${14 + k * gap}px;background:${STICKY_COLORS[k % STICKY_COLORS.length]}`,
        onclick: () => { viewHow = 'sticky'; flipTo(i - (i % n)); } }, d.sec.sticky, d.sec.note && !state.read.includes(d.sec.id) ? h('span', { class: 'dot' }, '•') : null); }));
  }

  // 一张纸翻过去：front 是翻起来的这一面，back 是它的背面，under 是露出来的下面一页。k 从 0 到 1。
  function prepare(t) {
    const P = paginate(), fwd = t > at;
    const leaf = h('div', { class: 'leaf' }), fF = h('div', { class: 'face front' }), fB = h('div', { class: 'face back' });
    const shade = h('div', { class: 'castshade' });
    leaf.append(fF, fB);
    let angle, commit, abort;
    if (two && fwd) {
      const front = slotR.firstChild, back = pageEl(P[t]), under = pageEl(P[t + 1]);
      fF.append(front); fB.append(back); slotR.replaceChildren(under, shade); leaf.classList.add('onR');
      angle = k => -180 * k;
      commit = () => { slotL.replaceChildren(back); slotR.replaceChildren(under); };
      abort = () => { slotR.replaceChildren(front); };
    } else if (two) {
      const front = slotL.firstChild, back = pageEl(P[t + 1]), under = pageEl(P[t]);
      fF.append(front); fB.append(back); slotL.replaceChildren(under, shade); leaf.classList.add('onL');
      angle = k => 180 * k;
      commit = () => { slotR.replaceChildren(back); slotL.replaceChildren(under); };
      abort = () => { slotL.replaceChildren(front); };
    } else if (fwd) {
      const front = slotR.firstChild, under = pageEl(P[t]);
      fF.append(front); fB.append(h('div', { class: 'lf plain' })); slotR.replaceChildren(under, shade); leaf.classList.add('onR');
      angle = k => -180 * k;
      commit = () => { slotR.replaceChildren(under); };
      abort = () => { slotR.replaceChildren(front); };
    } else {
      const page = pageEl(P[t]);
      fF.append(page); fB.append(h('div', { class: 'lf plain' })); slotR.append(shade); leaf.classList.add('onR');
      angle = k => -180 * (1 - k);
      commit = () => { slotR.replaceChildren(page); };
      abort = () => { shade.remove(); };
    }
    spread.append(leaf); spread.classList.add('turning');
    const set = k => {
      const a = angle(k), s = Math.abs(Math.sin(a * Math.PI / 180)), turned = Math.abs(a) > 90;
      leaf.style.transform = `rotateY(${a}deg)`;
      fF.style.setProperty('--sh', (turned ? 0 : Math.abs(a) / 90 * .45).toFixed(3));
      fB.style.setProperty('--sh', (turned ? (180 - Math.abs(a)) / 90 * .45 : 0).toFixed(3));
      shade.style.opacity = (s * .5).toFixed(3);
    };
    set(0);
    const end = ok => { leaf.remove(); spread.classList.remove('turning'); if (ok) { commit(); at = t; sfx('paper'); drawBook(); } else abort(); flipping = null; };
    return { set, end };
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animate(f, k0, k1, ms) {
    return new Promise(res => {
      if (reduced) { f.set(k1); res(); return; }
      const t0 = performance.now(), dur = ms * Math.abs(k1 - k0);
      const step = now => { const u = Math.min(1, (now - t0) / Math.max(1, dur)), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
        f.set(k0 + (k1 - k0) * e); u < 1 ? requestAnimationFrame(step) : res(); };
      requestAnimationFrame(step);
    });
  }
  async function flipTo(t) {
    const P = paginate(), n = two ? 2 : 1;
    t = Math.max(0, Math.min(t, P.length - 1)); t -= t % n;
    if (flipping || t === at || root.hidden) return;
    const f = flipping = prepare(t);
    await animate(f, 0, 1, 720); f.end(true);
  }
  const flipBy = d => flipTo(at + d * (two ? 2 : 1));
  // 拖着页角翻：松手时翻过一半就翻过去，不然落回来；没怎么拖就当点了一下
  function cornerDrag(btn, dir) {
    btn.onpointerdown = e => {
      if (flipping) return;
      e.preventDefault(); btn.setPointerCapture(e.pointerId);
      const P = paginate(), n = two ? 2 : 1, t = at + dir * n;
      if (t < 0 || t >= P.length) return;
      const r = spread.getBoundingClientRect(), x0 = e.clientX;
      const hinge = two ? r.left + r.width / 2 : r.left, w = two ? r.width / 2 : r.width;
      let f = null, k = 0;
      btn.onpointermove = ev => {
        if (!f && Math.abs(ev.clientX - x0) < 6) return;
        if (!f) f = flipping = prepare(t);
        const c = Math.max(-1, Math.min(1, (ev.clientX - hinge) / w));      // where the corner is, relative to the spine
        k = dir > 0 || !two ? Math.acos(c) / Math.PI : 1 - Math.acos(c) / Math.PI;
        if (!two && dir < 0) k = 1 - Math.acos(c) / Math.PI;
        f.set(Math.max(0, Math.min(1, k)));
      };
      btn.onpointerup = btn.onpointercancel = async () => {
        btn.onpointermove = btn.onpointerup = btn.onpointercancel = null;
        if (!f) { viewHow = 'corner'; flipTo(t); return; }
        viewHow = 'drag';
        const go = k > .4; await animate(f, k, go ? 1 : 0, 520); f.end(go);
      };
    };
  }
  cornerDrag(cornerN, 1); cornerDrag(cornerP, -1);
  addEventListener('keydown', e => {
    if (root.hidden) return;
    if (e.code === 'ArrowRight' || e.code === 'PageDown') { e.preventDefault(); viewHow = 'key'; flipBy(1); }
    if (e.code === 'ArrowLeft' || e.code === 'PageUp') { e.preventDefault(); viewHow = 'key'; flipBy(-1); }
  });
  let lastSize = '';
  new ResizeObserver(() => {
    if (root.hidden || flipping) return;
    const w = root.clientWidth, hh = root.clientHeight; if (!w) return;
    const size = w + 'x' + hh; if (size === lastSize) return; lastSize = size;
    layout(); dirty = true; drawBook();
  }).observe(root);

  function draw() {
    if (root.hidden) return;
    if (pane.clientWidth) layout();
    dirty = true;
    if (!flipping) drawBook();
  }

  const api = {
    get isOpen() { return !root.hidden; },
    // open('reg' | 'ded' | 'mem' | 'thoughts' | 页 id)：翻到那一部分
    // how (play data): key | btn | slip | pickup | back | auto | write
    open(where, how = 'auto') {
      if (where) gotoId = where;
      const was = !root.hidden;
      viewHow = was ? how : 'open'; root.hidden = false; if (!was) viewKey = ''; onOpenChange?.(true, how, was); draw();
    },
    close() { if (root.hidden) return; root.hidden = true; viewKey = ''; onOpenChange?.(false); },
    toggle() { api.isOpen ? api.close() : api.open(); },
    // write register lines in front of the player: open at the line, a character every 0.4 s, wait for a click, close.
    // unq: the line is already written; its question mark fades.
    writeFields(fields, unqMode = false) {
      return new Promise(async res => {
        const wasOpen = !root.hidden;
        if (unqMode) fields.forEach(f => unq.add(f)); else fields.forEach(f => hiding.add(f));
        api.open('f:' + fields[0], 'write');
        await new Promise(r => setTimeout(r, 650));
        if (unqMode) { spread.querySelectorAll('.qm').forEach(q => { if (fields.includes(q.parentElement?.dataset.fill)) q.classList.add('out'); }); await new Promise(r => setTimeout(r, 1500)); }
        else for (const f of fields) {
          if (!isEN) await document.fonts?.load?.('23px "LeiLishu"', FILL_HAND[f]).catch(() => {});   // 12-01: never write it in the fallback first
          hiding.delete(f);
          const blank = spread.querySelector(`[data-fill="${f}"]`); if (!blank) continue;
          const span = h('span', { class: isEN ? 'fillv' : 'fillv lishu', 'data-fill': f }); blank.replaceWith(span);   // English: a word at a time
          for (const ch of (isEN ? FILL[f].split(/(?<= )/) : FILL_HAND[f])) { span.append(h('span', { class: 'ch' }, ch)); sfx('brush'); await new Promise(r => setTimeout(r, 400)); }
          if (state.fills[f] === 'q') { span.append(h('span', { class: 'qm ch' }, '？')); await new Promise(r => setTimeout(r, 400)); }
          await new Promise(r => setTimeout(r, 250));
        }
        unq.clear(); hiding.clear(); dirty = true;
        const tip = h('div', { class: 'tapon' }, tr('点一下，回去')); spread.append(tip);
        const done = e => { e?.preventDefault?.(); e?.stopPropagation?.(); removeEventListener('keydown', done, true); root.removeEventListener('pointerdown', done, true); tip.remove();
          { const eat = ev => { ev.stopPropagation(); ev.preventDefault(); }; root.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => root.removeEventListener('click', eat, true), 400); }   // 11-29: only the click of this same tap; left on, it ate the first click when the book was opened again
          if (!wasOpen) api.close(); res(); };
        setTimeout(() => { addEventListener('keydown', done, true); root.addEventListener('pointerdown', done, true); }, 200);
      });
    },
    // a new deduction: open the deduction page at that line and write it in brush, then a click to go back (11-21)
    writeDeds(ids) {
      return new Promise(async res => {
        const wasOpen = !root.hidden;
        ids.forEach(id => hidingDed.add(id)); dirty = true;
        api.open('f:ded:' + ids[0], 'write');
        await new Promise(r => setTimeout(r, 600));
        for (const id of ids) {
          const slot = spread.querySelector(`[data-dedw="${id}"]`); hidingDed.delete(id); if (!slot) continue;
          const span = h('span', { class: 'dt fillv' }); slot.append(span);
          const text = DEDUCTIONS[id].t;
          for (const ch of (isEN ? text.split(/(?<= )/) : text)) { span.append(h('span', { class: 'ch' }, ch)); sfx('brush'); await new Promise(r => setTimeout(r, isEN ? 120 : 160)); }
          await new Promise(r => setTimeout(r, 250));
        }
        hidingDed.clear(); dirty = true; draw();
        const tip = h('div', { class: 'tapon' }, tr('点一下，回去')); spread.append(tip);
        const done = e => { e?.preventDefault?.(); e?.stopPropagation?.(); removeEventListener('keydown', done, true); root.removeEventListener('pointerdown', done, true); tip.remove();
          { const eat = ev => { ev.stopPropagation(); ev.preventDefault(); }; root.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => root.removeEventListener('click', eat, true), 400); }   // 11-29: only the click of this same tap; left on, it ate the first click when the book was opened again
          if (!wasOpen) api.close(); res(); };
        setTimeout(() => { addEventListener('keydown', done, true); root.addEventListener('pointerdown', done, true); }, 200);
      });
    },
    addPage(id) { if (!state.pages.includes(id)) { state.pages.push(id); save(); dirty = true; } },
    refresh: draw,
    invalidate() { dirty = true; },
    onRead: null,
    hlKey: null,
    flash: null,   // id of a page just picked up
  };
  return api;
}
