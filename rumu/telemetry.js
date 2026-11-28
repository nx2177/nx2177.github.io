// 匿名游玩数据（设计：谜题设计草案“公开发布：数据记录、Dashboard、反馈”）。
// 不记名字、不记 IP；玩家 ID 是浏览器里存的一个随机数。发不出去的先存在浏览器里，下次能发时补发；游戏照常玩。
const TRACK_TO = typeof location !== 'undefined' && new URLSearchParams(location.search).get('trackto');   // testing: send to a local collector
const ENDPOINT = TRACK_TO || 'https://rumu-stats.nx2177.workers.dev';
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
// a reload within 30 s (switching language reloads the page) stays the same visit
let sid = null, reopened = false;
try { const o = JSON.parse(sessionStorage.getItem('rumu_sid') || 'null'); if (o && Date.now() - o.t < 30000) { sid = o.sid; reopened = true; } } catch (e) {}
sid ||= rid();
const keepSid = () => { try { sessionStorage.setItem('rumu_sid', JSON.stringify({ sid, t: Date.now() })); } catch (e) {} };
keepSid();

let ctx = () => ({});            // the game sets this: { pt: play time (s), st: stage }
const once = new Set();

// Every event waits in an outbox kept in this browser until the collector says it got it, so a player
// whose network can't reach the collector (e.g. in mainland China) loses nothing: it all goes out on a
// later visit that can. Each event carries its own id, so sending one twice is harmless (the collector
// keeps the first).
const OUTBOX = 'rumu_outbox', MAX_KEPT = 3000;
let outbox = [];
try { outbox = JSON.parse(localStorage.getItem(OUTBOX) || '[]'); if (!Array.isArray(outbox)) outbox = []; } catch (e) { outbox = []; }
const keep = () => { if (outbox.length > MAX_KEPT) outbox.splice(0, outbox.length - MAX_KEPT); try { localStorage.setItem(OUTBOX, JSON.stringify(outbox)); } catch (e) {} };

export function setContext(fn) { ctx = fn; }
function make(n, d) {
  let c = {}; try { c = ctx() || {}; } catch (e) {}
  return { eid: rid(), sid, n, t: Date.now(), pt: Math.round(c.pt || 0), st: c.st || '', d: d ?? null };
}
export function track(n, d) {
  if (OFF) return;
  outbox.push(make(n, d)); keep();
  if (outbox.length >= 40) flush();
}
export function trackOnce(n, d) { if (once.has(n)) return; once.add(n); track(n, d); }

function body(events) { return JSON.stringify({ pid, sid, ev: events, ...(admin ? { admin: true } : {}) }); }
let sending = null;
// sends what is waiting; resolves true when everything that was waiting got through
export function flush(beacon = false) {
  if (OFF || !outbox.length) return Promise.resolve(true);
  if (beacon) {   // the page is going away: hand it to the browser, but keep it until a later visit confirms it
    try { navigator.sendBeacon?.(ENDPOINT + '/e', new Blob([body(outbox.slice(-200))], { type: 'text/plain' })); } catch (e) {}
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
        if (!ok) return false;
        const sent = new Set(batch.map(e => e.eid));
        outbox = outbox.filter(e => !sent.has(e.eid)); keep();
      }
      return true;
    } finally { sending = null; }
  })();
  return sending;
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

// active time: the page is in front and the player touched a key or the mouse in the last 60 s
let lastInput = Date.now(), active = 0, sessionActive = 0, playing = false;
export const activeThisSession = () => sessionActive;
export function setPlaying(v) { playing = v; }
for (const e of ['keydown', 'mousemove', 'mousedown', 'wheel', 'touchstart', 'pointermove']) addEventListener(e, () => { lastInput = Date.now(); }, { passive: true, capture: true });
setInterval(() => { if (playing && !document.hidden && Date.now() - lastInput < 60000) { active++; sessionActive++; } }, 1000);
setInterval(() => { if (active > 0) { track('hb', { a: active }); active = 0; } flush(); }, 60000);
addEventListener('visibilitychange', () => { if (document.hidden) { if (active > 0) { track('hb', { a: active }); active = 0; } flush(true); } });
addEventListener('pagehide', () => { keepSid(); if (active > 0) { track('hb', { a: active }); active = 0; } flush(true); });

export function openEvent(extra) {
  if (OFF) return;
  const ua = navigator.userAgent;
  const mobile = /Mobi|Android|iPhone|iPad/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /MicroMessenger/i.test(ua) ? 'WeChat' : /QQBrowser/i.test(ua) ? 'QQ' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  track('open', { isNew, reopened, mobile, browser, w: screen.width, h: screen.height, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ref: document.referrer ? new URL(document.referrer).hostname : '', ...extra });
  flush();
}
