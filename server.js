// раздаёт игру и держит общую комнату
const http = require('http'), fs = require('fs'), path = require('path'), { WebSocketServer } = require('ws');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  let url = req.url.split('?')[0]; if (url === '/') url = '/index.html';
  if (!/^\/(index\.html|(game|waves|world|net)\.js|(vendor|models)\/[\w.-]+)$/.test(url)) { res.writeHead(404); return res.end(); }
  fs.readFile(path.join(__dirname, url), (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(url)] || 'application/octet-stream' }); res.end(data); });
});
// характеристики героев против игроков: Рыцарь, Разбойник, Маг, Варвар
const PVP = [{ dmg: 18, range: 2.8, cd: 550 }, { dmg: 12, range: 2.5, cd: 350 }, { dmg: 16, range: 6.5, cd: 750 }, { dmg: 28, range: 3, cd: 850 }];
const players = new Map(), drops = new Map(); let ids = 0;
const num = Number.isFinite, send = (ws, m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
const safe = p => Math.hypot(p.x - 500, p.z - 60) < 8;
new WebSocketServer({ server, maxPayload: 1024 }).on('connection', ws => {
  const me = { id: ++ids, ws, in: false, last: 0 }; players.set(me.id, me);
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m) return;
    if (m.t === 'pos' && num(m.x) && num(m.z) && num(m.r) && PVP[m.h]) Object.assign(me, { in: true, x: m.x, z: m.z, r: m.r, h: m.h, a: String(m.a).slice(0, 40) });
    else if (m.t === 'out') me.in = false;
    else if (m.t === 'hit' && me.in) {
      const s = PVP[me.h], now = Date.now(); if (now - me.last < s.cd - 60 || safe(me)) return; me.last = now;
      const dist = p => Math.hypot(p.x - me.x, p.z - me.z);
      let near = [...players.values()].filter(p => p !== me && p.in && !safe(p) && dist(p) < s.range).sort((a, b) => dist(a) - dist(b));
      if (me.h === 2) near = near.slice(0, 1);
      near.forEach(p => send(p.ws, { t: 'hurt', d: s.dmg }));
    } else if (m.t === 'drop' && me.in && num(m.loot) && m.loot > 0) { const id = ++ids; drops.set(id, { id, x: me.x, z: me.z, loot: Math.min(m.loot, 100000) }); setTimeout(() => drops.delete(id), 120000); }
    else if (m.t === 'take' && me.in) { const d = drops.get(m.id); if (d && Math.hypot(d.x - me.x, d.z - me.z) < 3) { drops.delete(d.id); send(ws, { t: 'got', loot: d.loot }); } }
  });
  ws.on('close', () => players.delete(me.id));
});
setInterval(() => {
  const all = [...players.values()].filter(p => p.in);
  for (const p of all) send(p.ws, { t: 'state', players: all.filter(q => q !== p).map(({ id, x, z, r, h, a }) => ({ id, x, z, r, h, a })), drops: [...drops.values()] });
}, 100);
server.listen(process.env.PORT || 3000, () => console.log('Emberfall запущен'));
