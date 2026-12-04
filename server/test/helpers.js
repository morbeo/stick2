// shared by the server tests: boot a server on a free port, fetch from it, a WebSocket client, wait for a condition
const { start, config } = require('../server');

// a quiet server on a free port; env overrides the config (moderation.test.js passes DRAIN_TIMEOUT 0)
const boot = (env = {}) => start(config({ PORT: '0', HOST: '127.0.0.1', LOG_LEVEL: 'quiet', DRAIN_TIMEOUT: '1', ...env }));
const get = (s, p, headers = {}) => fetch(`http://127.0.0.1:${s.port}${p}`, { headers });
// a client: its messages queue up; next(t) waits for the next one (of type t)
function client(s) {
  const ws = new WebSocket(`ws://127.0.0.1:${s.port}/ws`), got = [], waiting = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); const w = waiting.findIndex(x => !x.t || x.t === m.t); if (w >= 0) waiting.splice(w, 1)[0].done(m); else got.push(m); };
  return {
    ws, send: m => ws.send(JSON.stringify(m)),
    next: t => { const i = got.findIndex(m => !t || m.t === t); if (i >= 0) return Promise.resolve(got.splice(i, 1)[0]); return new Promise(done => waiting.push({ t, done })); },
    closed: new Promise(done => { ws.onclose = e => done(e); }),
  };
}
// resolves once fn() is true, checking every 5 ms; fails after ms
const until = (fn, ms = 5000) => new Promise((done, fail) => { const t0 = Date.now(), t = setInterval(() => { if (fn()) { clearInterval(t); done(); } else if (Date.now() - t0 > ms) { clearInterval(t); fail(new Error('timed out')); } }, 5); });

module.exports = { boot, get, client, until };
