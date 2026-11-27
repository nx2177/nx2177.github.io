// 匿名游玩数据（设计：谜题设计草案“公开发布：数据记录、Dashboard、反馈”）。
// 不记名字、不记 IP；玩家 ID 是浏览器里存的一个随机数。发不出去就算了，游戏照常玩。
const TRACK_TO = typeof location !== 'undefined' && new URLSearchParams(location.search).get('trackto');   // testing: send to a local collector
const ENDPOINT = TRACK_TO || 'https://rumu-stats.nx2177.workers.dev';
const OFF = !TRACK_TO && (typeof location === 'undefined' || /[?&](dev|notrack)\b/.test(location.search) || location.hostname === 'localhost' || location.hostname === '127.0.0.1');

const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
let pid = null, isNew = false;
try { pid = localStorage.getItem('rumu_pid'); if (!pid) { pid = rid(); isNew = true; localStorage.setItem('rumu_pid', pid); } } catch (e) { pid = rid(); isNew = true; }
const sid = rid();

let ctx = () => ({});            // the game sets this: { pt: play time (s), st: stage }
const queue = [];
const once = new Set();

export function setContext(fn) { ctx = fn; }
export function track(n, d) {
  if (OFF) return;
  let c = {}; try { c = ctx() || {}; } catch (e) {}
  queue.push({ n, t: Date.now(), pt: Math.round(c.pt || 0), st: c.st || '', d: d ?? null });
  if (queue.length >= 40) flush();
}
export function trackOnce(n, d) { if (once.has(n)) return; once.add(n); track(n, d); }

function body(events) { return JSON.stringify({ pid, sid, ev: events }); }
export function flush(beacon = false) {
  if (OFF || !queue.length) return;
  const events = queue.splice(0, queue.length), b = body(events);
  try {
    if (beacon && navigator.sendBeacon && navigator.sendBeacon(ENDPOINT + '/e', new Blob([b], { type: 'text/plain' }))) return;
    fetch(ENDPOINT + '/e', { method: 'POST', body: b, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {});
  } catch (e) { /* offline or blocked: drop it */ }
}

// feedback goes straight out and says whether it arrived
export async function sendFeedback(text, contact, progress, snapshot) {
  if (OFF) { console.log('[feedback, not sent in dev]', text, contact, progress); return true; }
  let c = {}; try { c = ctx() || {}; } catch (e) {}
  const ev = [{ n: 'feedback', t: Date.now(), pt: Math.round(c.pt || 0), st: c.st || '', d: { text, contact, progress, snap: snapshot } }];
  try { const r = await fetch(ENDPOINT + '/e', { method: 'POST', body: body(ev), headers: { 'Content-Type': 'text/plain' } }); return r.ok; }
  catch (e) { return false; }
}

// active time: the page is in front and the player touched a key or the mouse in the last 60 s
let lastInput = Date.now(), active = 0, sessionActive = 0, playing = false;
export const activeThisSession = () => sessionActive;
export function setPlaying(v) { playing = v; }
for (const e of ['keydown', 'mousemove', 'mousedown', 'wheel', 'touchstart', 'pointermove']) addEventListener(e, () => { lastInput = Date.now(); }, { passive: true, capture: true });
setInterval(() => { if (playing && !document.hidden && Date.now() - lastInput < 60000) { active++; sessionActive++; } }, 1000);
setInterval(() => { if (active > 0) { track('hb', { a: active }); active = 0; } flush(); }, 60000);
addEventListener('visibilitychange', () => { if (document.hidden) { if (active > 0) { track('hb', { a: active }); active = 0; } flush(true); } });
addEventListener('pagehide', () => { if (active > 0) { track('hb', { a: active }); active = 0; } flush(true); });

export function openEvent(extra) {
  const ua = navigator.userAgent;
  const mobile = /Mobi|Android|iPhone|iPad/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /MicroMessenger/i.test(ua) ? 'WeChat' : /QQBrowser/i.test(ua) ? 'QQ' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  track('open', { isNew, mobile, browser, w: screen.width, h: screen.height, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ref: document.referrer ? new URL(document.referrer).hostname : '', ...extra });
  flush();
}
