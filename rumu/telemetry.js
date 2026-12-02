// 匿名游玩数据（设计：谜题设计草案“公开发布：数据记录、Dashboard、反馈”和“游玩数据 v2：按事件记录”）。
// 不记名字、不记 IP；玩家 ID 是浏览器里存的一个随机数。发不出去的先存在浏览器里，下次能发时补发；游戏照常玩。
// v2（11-28）：玩家做一件事就记一条，没有心跳。时长靠每条事件带的“这次到现在真正在玩了几秒”（a），以及切走、发呆这些事件。
const TRACK_TO = typeof location !== 'undefined' && new URLSearchParams(location.search).get('trackto');   // testing: send to a local collector
// 12-01: when the game is served by the collector itself (paid version), send to the same address; from GitHub Pages, to the Worker
const ENDPOINT = TRACK_TO || (typeof location !== 'undefined' && location.protocol === 'https:' && !/github\.io$/.test(location.hostname) ? location.origin : 'https://rumu-stats.nx2177.workers.dev');
const OFF = !TRACK_TO && (typeof location === 'undefined' || /[?&](dev|notrack)\b/.test(location.search) || location.hostname === 'localhost' || location.hostname === '127.0.0.1');

const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
let pid = null, isNew = false;
try { pid = localStorage.getItem('rumu_pid'); if (!pid) { pid = rid(); isNew = true; localStorage.setItem('rumu_pid', pid); } } catch (e) { pid = rid(); isNew = true; }
// this browser is Nan's own: open the game once with ?me (and ?me=0 to undo); the dashboard leaves it out
let admin = false;
try {
  const me = typeof location !== 'undefined' && new URLSearchParams(location.search).get('me');
  if (me === '0') localStorage.removeItem('rumu_admin'); else if (me !== null) localStorage.setItem('rumu_admin', '1');
  admin = localStorage.getItem('rumu_admin') === '1';
} catch (e) {}
// a reload within 30 s (switching language reloads the page) stays the same visit, and its events keep counting from where they were
let sid = null, reopened = false, seq = 0, why = '', sessionActive = 0;
try { const o = JSON.parse(sessionStorage.getItem('rumu_sid') || 'null'); if (o && Date.now() - o.t < 30000) { sid = o.sid; seq = o.seq || 0; sessionActive = o.a || 0; reopened = true; } } catch (e) {}
try { why = sessionStorage.getItem('rumu_why') || ''; sessionStorage.removeItem('rumu_why'); } catch (e) {}
sid ||= rid();
const keepSid = () => { try { sessionStorage.setItem('rumu_sid', JSON.stringify({ sid, t: Date.now(), seq, a: sessionActive })); } catch (e) {} };
keepSid();
// why the page is about to reload ('lang' | 'again' | 'restart'): the next open says so
export function setWhy(w) { try { sessionStorage.setItem('rumu_why', w); } catch (e) {} keepSid(); }

let ctx = () => ({});            // the game sets this: { pt: play time (s), st: stage, room, pose, ui }
const once = new Set();

// Every event waits in an outbox kept in this browser until the collector says it got it, so a player
// whose network can't reach the collector (e.g. in mainland China) loses nothing: it all goes out on a
// later visit that can. Each event carries its own id, so sending one twice is harmless (the collector
// keeps the first).
const OUTBOX = 'rumu_outbox', MAX_KEPT = 10000, BATCH = 20;
let outbox = [];
try { outbox = JSON.parse(localStorage.getItem(OUTBOX) || '[]'); if (!Array.isArray(outbox)) outbox = []; } catch (e) { outbox = []; }
const keep = () => { if (outbox.length > MAX_KEPT) outbox.splice(0, outbox.length - MAX_KEPT); try { localStorage.setItem(OUTBOX, JSON.stringify(outbox)); } catch (e) {} };

export function setContext(fn) { ctx = fn; }
function make(n, d) {
  let c = {}; try { c = ctx() || {}; } catch (e) {}
  seq++;
  return { eid: rid(), sid, n, t: Date.now(), seq, pt: Math.round(c.pt || 0), st: c.st || '', room: c.room || '', pose: c.pose || '', ui: c.ui || '', a: sessionActive, d: d ?? null };
}
export function track(n, d) {
  if (OFF) return;
  outbox.push(make(n, d)); keep();
  if (unsentSince() >= BATCH) flush();
}
export function trackOnce(n, d) { if (once.has(n)) return; once.add(n); track(n, d); }
// events handed to the browser on the way out stay in the outbox until a later send confirms them; count only the new ones
let beaconed = 0;
const unsentSince = () => outbox.length - beaconed;

function body(events) { return JSON.stringify({ pid, sid, ev: events, ...(admin ? { admin: true } : {}) }); }
let sending = null;
// sends what is waiting; resolves true when everything that was waiting got through
export function flush(beacon = false) {
  if (OFF || !outbox.length) return Promise.resolve(true);
  if (beacon) {   // the page is going away or hidden: hand it to the browser, but keep it until a later visit confirms it
    try { navigator.sendBeacon?.(ENDPOINT + '/e', new Blob([body(outbox.slice(-200))], { type: 'text/plain' })); beaconed = outbox.length; } catch (e) {}
    return Promise.resolve(false);
  }
  if (sending) return sending;
  sending = (async () => {
    try {
      while (outbox.length) {
        const batch = outbox.slice(0, 200), ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 15000);
        let ok = false;
        try { ok = (await fetch(ENDPOINT + '/e', { method: 'POST', body: body(batch), headers: { 'Content-Type': 'text/plain' }, keepalive: batch.length < 60, signal: ctl.signal })).ok; }
        catch (e) { ok = false; } finally { clearTimeout(timer); }
        if (!ok) { unreachable = true; onReach(); return false; }
        unreachable = false;
        const sent = new Set(batch.map(e => e.eid));
        const before = outbox.length; outbox = outbox.filter(e => !sent.has(e.eid)); beaconed = Math.max(0, beaconed - (before - outbox.length)); keep();
      }
      onReach();
      return true;
    } finally { sending = null; }
  })();
  return sending;
}

// For players whose network can't reach the collector (mainland China): what is waiting can be exported
// to a file and sent to Nan by hand; she imports it on the dashboard. Exporting doesn't remove anything,
// so if the network works later it still goes out on its own (and the collector ignores what it has).
let unreachable = false, reachListener = null;
const onReach = () => { try { reachListener?.(); } catch (e) {} };
export const onReachChange = fn => { reachListener = fn; };
export const pending = () => outbox.length;
export const cantSend = () => !OFF && unreachable && outbox.length > 0;
export function exportLog() {
  return JSON.stringify({ kind: 'rumu-log', v: 1, pid, admin, exportedAt: Date.now(), ev: outbox });
}

// feedback: 'sent' when the collector has it, 'kept' when it is waiting in the outbox for a later try
export async function sendFeedback(text, contact, progress, snapshot) {
  if (OFF) { console.log('[feedback, not sent in dev]', text, contact, progress); return 'sent'; }
  const e = make('feedback', { text, contact, progress, snap: snapshot });
  outbox.push(e); keep();
  await flush();
  if (sending) await sending;
  return outbox.some(x => x.eid === e.eid) ? 'kept' : 'sent';
}

// active time: after 进入墓室, the page in front, and a key or the mouse touched in the last 60 s.
// It is counted here (a second at a time, nothing is sent for it) and rides along on every event as `a`.
const IDLE_MS = 60000;
let lastInput = Date.now(), playing = false, idle = false, hiddenAt = 0;
export const activeThisSession = () => sessionActive;
export function setPlaying(v) { playing = v; lastInput = Date.now(); }
const onInput = () => {
  const now = Date.now();
  if (idle) { idle = false; if (playing) track('active', { idle: Math.round((now - lastInput) / 1000) }); }
  lastInput = now;
};
for (const e of ['keydown', 'mousemove', 'mousedown', 'wheel', 'touchstart', 'pointermove']) addEventListener(e, onInput, { passive: true, capture: true });
setInterval(() => {
  if (!playing || document.hidden) return;
  if (Date.now() - lastInput < IDLE_MS) sessionActive++;
  else if (!idle) { idle = true; track('idle'); flush(); }   // once, when it starts; `active` says how long it lasted
}, 1000);
addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); if (playing) track('pause'); keepSid(); flush(true); }
  else if (hiddenAt) { if (playing) track('resume', { away: Math.round((Date.now() - hiddenAt) / 1000) }); hiddenAt = 0; lastInput = Date.now(); idle = false; }
});
addEventListener('pagehide', () => { track('leave', { a: sessionActive, n: seq + 1 }); keepSid(); flush(true); });

// errors on the page (at most 10 a visit)
let errs = 0;
const err = (m, f) => { if (/ResizeObserver loop/.test(m)) return; if (++errs > 10) return; track('err', { m: String(m || '').slice(0, 200), f: String(f || '').slice(0, 120) }); };
addEventListener('error', e => err(e.message, e.filename ? `${e.filename.split('/').pop()}:${e.lineno}` : ''));
addEventListener('unhandledrejection', e => err(e.reason?.message || e.reason, e.reason?.stack?.split('\n')[1]?.trim()));

export function openEvent(extra) {
  if (OFF) return;
  const ua = navigator.userAgent;
  const mobile = /Mobi|Android|iPhone|iPad/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /MicroMessenger/i.test(ua) ? 'WeChat' : /QQBrowser/i.test(ua) ? 'QQ' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  const w = why || (reopened ? 'reload' : isNew ? 'first' : 'return');
  track('open', { isNew, reopened, why: w, mobile, browser, w: screen.width, h: screen.height, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ref: document.referrer ? new URL(document.referrer).hostname : '', ...extra });
  flush();
}
