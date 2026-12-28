// раздаёт игру и держит общую комнату
const http = require('http'), fs = require('fs'), path = require('path'), { WebSocketServer } = require('ws');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.bin': 'application/octet-stream' };
const crypto = require('crypto');
const DB = path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH || __dirname, 'saves.json');
let saves = {}; if (fs.existsSync(DB)) saves = JSON.parse(fs.readFileSync(DB, 'utf8'));
// проверяем подпись Telegram, чтобы нельзя было назваться чужим аккаунтом
function userId(data) {
  const q = new URLSearchParams(data), hash = q.get('hash'); q.delete('hash');
  if (!process.env.BOT_TOKEN || !hash) return null;
  const key = crypto.createHmac('sha256', 'WebAppData').update(process.env.BOT_TOKEN).digest();
  const sign = crypto.createHmac('sha256', key).update([...q].map(([k, v]) => k + '=' + v).sort().join('\n')).digest('hex');
  try { return sign === hash ? JSON.parse(q.get('user')) : null; } catch { return null; }
}
function saveApi(req, res) {
  const user = userId(req.headers['x-init-data'] || ''), id = user?.id; if (!id) { res.writeHead(401); return res.end(); }
  if (req.method === 'GET') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify(saves[id] || null)); }
  let body = ''; req.on('data', c => { body += c; if (body.length > 2000) req.destroy(); });
  req.on('end', () => {
    try {
      const s = JSON.parse(body), n = v => Math.max(0, Math.floor(Number(v) || 0));
      saves[id] = { hero: [0, 1, 2, 3].includes(s.hero) ? s.hero : null, bank: n(s.bank), raids: n(s.raids), won: n(s.won), w: Math.min(4, n(s.w)), ups: { hp: Math.min(5, n(s.ups?.hp)), spd: Math.min(5, n(s.ups?.spd)), dmg: Math.min(5, n(s.ups?.dmg)) }, skins: [0, 1, 2, 3].filter(i => i === 0 || s.skins?.includes?.(i)), skin: Math.min(3, n(s.skin)), name: String(user.first_name || 'Игрок').slice(0, 24) };
      fs.writeFileSync(DB + '.tmp', JSON.stringify(saves)); fs.renameSync(DB + '.tmp', DB); res.writeHead(204);
    } catch (e) { console.error(e.message); res.writeHead(400); }
    res.end();
  });
}
const server = http.createServer((req, res) => {
  if (req.url === '/top') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(Object.values(saves).sort((a, b) => b.won - a.won).slice(0, 10).map(s => ({ name: s.name || 'Игрок', won: s.won })))); }
  if (req.url === '/save') return saveApi(req, res);
  let url = req.url.split('?')[0]; if (url === '/') url = '/index.html';
  if (!/^\/(index\.html|(game|waves|world|net|decor|sync|shop)\.js|(vendor|models)\/[\w.-]+)$/.test(url)) { res.writeHead(404); return res.end(); }
  fs.readFile(path.join(__dirname, url), (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(url)] || 'application/octet-stream' }); res.end(data); });
});
// характеристики героев против игроков: Рыцарь, Разбойник, Маг, Варвар
const PVP = [{ dmg: 18, range: 2.8, cd: 550 }, { dmg: 12, range: 2.5, cd: 350 }, { dmg: 16, range: 6.5, cd: 750 }, { dmg: 28, range: 3, cd: 850 }];
const players = new Map(), drops = new Map(); let ids = 0;
const FOES = new Function(fs.readFileSync(path.join(__dirname, 'waves.js'), 'utf8') + ';return FOES')();
function biome(x, z) { x /= 2; z /= 2; const w = Math.sin(z * .13) * 5 + Math.sin(x * .09) * 4; return z + w < -34 ? 3 : z + w > 34 ? 0 : x + w < -12 ? 1 : x + w > 12 ? 2 : 0; }
function addDrop(x, z, loot) { const id = ++ids; drops.set(id, { id, x, z, loot }); setTimeout(() => drops.delete(id), 120000); }
const anim = (f, a) => { f.a = a; f.n++; };
const revive = f => { Object.assign(f, { x: f.hx, z: f.hz, hide: f.kind > 1, hp: f.s.hp, busy: 1, wind: 0, dead: 0 }); anim(f, 'Idle'); };
const CAVES = [[-100, -110], [-36, -132], [40, -104], [104, -124], [-70, -144], [2, -112], [70, -140], [134, -102]];
const mobs = Array.from({ length: 32 }, (_, i) => {
  let x, z; do { x = Math.random() * 280 - 140; z = Math.random() * 280 - 140; } while (biome(x, z) !== i % 4 || Math.hypot(x, z - 124) < 20);
  if (i % 4 === 3) [x, z] = [CAVES[i >> 2][0], CAVES[i >> 2][1] - .5];
  const f = { s: Object.values(FOES)[i % 4], kind: i % 4, hx: x + 500, hz: z, r: 0, n: 0 }; revive(f); return f;
});
function mobTick(dt) {
  for (const f of mobs) {
    if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0) revive(f); continue; }
    f.busy -= dt; const reach = 1.3 + .5 * f.s.scale, dist = p => Math.hypot(p.x - f.x, p.z - f.z);
    const live = [...players.values()].filter(p => p.in && !safe(p)).sort((a, b) => dist(a) - dist(b));
    if (f.wind > 0) { f.wind -= dt; if (f.wind <= 0) { f.busy = 1; live.filter(p => dist(p) < reach).forEach(p => send(p.ws, { t: 'hurt', d: f.s.dmg, mob: true })); } continue; }
    if (f.busy > 0) continue;
    if (f.hide) { if (live[0] && dist(live[0]) < (f.kind === 3 ? 10 : 6)) { f.hide = false; f.busy = f.kind === 2 ? 1.4 : .2; anim(f, f.kind === 2 ? 'Spawn_Ground_Skeletons' : 'Walking_D_Skeletons'); } continue; }
    const prey = live[0] && dist(live[0]) < 11 ? live[0] : null, tx = prey ? prey.x : f.hx, tz = prey ? prey.z : f.hz, d = Math.hypot(tx - f.x, tz - f.z);
    if (d > .01) f.r = Math.atan2(tx - f.x, tz - f.z);
    if (prey && d < reach - .3) { f.wind = .8; anim(f, 'Unarmed_Melee_Attack_Punch_A'); continue; }
    if (!prey && d <= 1 && f.kind > 1) { f.hide = true; f.x = f.hx; f.z = f.hz; continue; }
    const move = d > 1 ? (f.s.speed > 3.5 ? 'Running_A' : 'Walking_D_Skeletons') : 'Idle';
    if (f.a !== move) anim(f, move);
    if (d > 1) { f.x += (tx - f.x) / d * f.s.speed * dt; f.z += (tz - f.z) / d * f.s.speed * dt; }
  }
}
const num = Number.isFinite, send = (ws, m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
const safe = p => Math.hypot(p.x - 500, p.z - 122) < 8;
new WebSocketServer({ server, maxPayload: 1024 }).on('connection', ws => {
  const me = { id: ++ids, ws, in: false, last: 0 }; players.set(me.id, me);
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m) return;
    if (m.t === 'pos' && num(m.x) && num(m.z) && num(m.r) && PVP[m.h]) Object.assign(me, { in: true, x: m.x, z: m.z, r: m.r, h: m.h, b: Math.min(9, Math.max(0, Number(m.b) || 0)), a: String(m.a).slice(0, 40) });
    else if (m.t === 'out') me.in = false;
    else if (m.t === 'hit' && me.in) {
      const s = PVP[me.h], now = Date.now(); if (now - me.last < s.cd - 60) return; me.last = now;
      const dist = p => Math.hypot(p.x - me.x, p.z - me.z);
      let near = [...players.values()].filter(p => p !== me && p.in && !safe(me) && !safe(p) && dist(p) < s.range).sort((a, b) => dist(a) - dist(b));
      let hit = mobs.filter(f => f.hp > 0 && !f.hide && dist(f) < s.range).sort((a, b) => dist(a) - dist(b));
      if (me.h === 2) { if (near[0] && (!hit[0] || dist(near[0]) < dist(hit[0]))) hit = []; else near = []; near = near.slice(0, 1); hit = hit.slice(0, 1); }
      for (const f of hit) {
        f.hp -= (me.h < 2 ? 1 : 2) + me.b * .5;
        if (f.hp <= 0) { f.hp = 0; f.wind = 0; f.dead = 30; anim(f, 'Death_C_Skeletons'); addDrop(f.x, f.z, f.s.loot); }
        else if (f.s.stagger) { f.busy = .5; f.wind = 0; anim(f, 'Hit_A'); }
      }
      near.forEach(p => send(p.ws, { t: 'hurt', d: s.dmg }));
    } else if (m.t === 'drop' && me.in && num(m.loot) && m.loot > 0) addDrop(me.x, me.z, Math.min(m.loot, 100000));
    else if (m.t === 'take' && me.in) { const d = drops.get(m.id); if (d && Math.hypot(d.x - me.x, d.z - me.z) < 3) { drops.delete(d.id); send(ws, { t: 'got', loot: d.loot }); } }
  });
  ws.on('close', () => players.delete(me.id));
});
setInterval(() => {
  mobTick(.1);
  const all = [...players.values()].filter(p => p.in);
  for (const p of all) send(p.ws, { t: 'state', players: all.filter(q => q !== p).map(({ id, x, z, r, h, a }) => ({ id, x, z, r, h, a })), drops: [...drops.values()], mobs: mobs.map(f => [f.x, f.z, f.r, f.hp, f.a, f.n, f.wind, f.hide]) });
}, 100);
server.listen(process.env.PORT || 3000, () => console.log('Emberfall запущен. Сохранения: ' + DB + (process.env.BOT_TOKEN ? '' : ' (нет BOT_TOKEN!)')));
