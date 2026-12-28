// другие игроки и общий лут
let sock, dropped = false; const others = new Map(), loose = new Map();
const tell = m => sock?.readyState === 1 && sock.send(JSON.stringify(m));
function clearNet() { foes.forEach(f => { f.net = null; f.o.visible = false; if (f.mark) f.mark.visible = false; }); others.forEach(o => o.a && scene.remove(o.a.o)); others.clear(); loose.forEach(d => scene.remove(d)); loose.clear(); }
function connect() {
  sock = new WebSocket(location.origin.replace(/^http/, 'ws'));
  sock.onclose = () => { clearNet(); setTimeout(connect, 2000); };
  sock.onmessage = e => {
    const m = JSON.parse(e.data); if (mode !== 'raid') return;
    if (m.t === 'got' && !stop) { bag += m.loot; hud(); }
    if (m.t === 'hurt' && !stop && born <= 0) { hp -= m.d; calm = 0; hud(); if (hp <= 0) { hero.play('Death_A', true); end(m.mob ? 'Вас убил монстр. Добыча выпала' : 'Вас убил игрок. Добыча выпала'); } }
    if (m.t !== 'state') return;
    m.mobs.forEach(([x, z, r, life, a, n, wind, hide], i) => {
      const f = foes[i], fresh = !f.net || f.net.n !== n; if (hide || !f.net) f.o.position.set(x, 0, z); else if (f.net.hide && i % 4 === 2) splash(x, z, 2.2);
      f.net = { x, z, r, n, wind, hide }; f.hp = hide ? 0 : life;
      if (fresh) { if (!f.o.visible) f.o.position.set(x, 0, z); f.cur = null; f.mix.stopAllAction(); f.play(a, !/Idle|Running|Walking/.test(a)); }
    });
    const live = new Set(m.players.map(p => p.id));
    others.forEach((o, id) => { if (!live.has(id)) { if (o.a) scene.remove(o.a.o); others.delete(id); } });
    for (const p of m.players) {
      let o = others.get(p.id);
      if (!o) { o = { p }; others.set(p.id, o); const made = o; load(HEROES[p.h].file + '.glb').then(g => { if (others.get(p.id) !== made) return; g.scene.traverse(n => { if (HEROES[p.h].hide.test(n.name)) n.visible = false; }); made.a = actor(g, made.p.x, made.p.z); }); }
      o.p = p;
    }
    const left = new Set(m.drops.map(d => d.id));
    loose.forEach((d, id) => { if (!left.has(id)) { scene.remove(d); loose.delete(id); } });
    for (const d of m.drops) if (!loose.has(d.id)) { const g = new T.Mesh(dropGeo, dropMat); g.position.set(d.x, .8, d.z); g.scale.setScalar(1.8); scene.add(g); loose.set(d.id, g); }
  };
}
connect();
let was = false;
setInterval(() => {
  if (mode !== 'raid') { if (was) { tell({ t: 'out' }); clearNet(); was = false; } return; }
  was = true;
  if (!stop) { dropped = false; tell({ t: 'pos', x: hero.o.position.x, z: hero.o.position.z, r: hero.o.rotation.y, h: pick, b: (save.w || 0) + (save.ups?.dmg || 0), a: hero.cur.getClip().name }); loose.forEach((d, id) => { if (d.position.distanceTo(hero.o.position) < 2) tell({ t: 'take', id }); }); }
  else if (hp <= 0 && !dropped) { dropped = true; if (bag > 0) tell({ t: 'drop', loot: bag }); tell({ t: 'out' }); }
}, 100);
let wade = 0;
const tickClock = new T.Clock();
(function frame() {
  requestAnimationFrame(frame); const dt = Math.min(tickClock.getDelta(), .05);
  flies.position.y = Math.sin(tickClock.elapsedTime * 1.3) * .3; flies.position.x = Math.sin(tickClock.elapsedTime * .4);
  if (mode === 'raid') foes.forEach(f => {
    const s = f.net; if (!s) return; const p = f.o.position; p.x += (s.x - p.x) * .2; p.z += (s.z - p.z) * .2; f.o.rotation.y = s.r; f.o.visible = !s.hide && p.distanceTo(hero.o.position) < 34; if (f.o.visible) f.mix.update(dt);
    f.mark.visible = f.o.visible && s.wind > 0; f.mark.position.set(p.x, .1, p.z); f.mark.scale.setScalar((1.3 + .5 * f.stats.scale) * (1 - Math.max(0, s.wind) / .8 * .7));
  });
  splashTick(dt);
  if (mode === 'raid') {
    const p = hero.o.position, wet = inBog(p); p.y += ((wet ? -.45 : 0) - p.y) * .15;
    wade -= dt; if (wet && wade <= 0 && Math.hypot(move.x, move.y) > .15 && !stop) { splash(p.x, p.z); wade = .3; }
  }
  others.forEach(o => { const a = o.a; if (!a) return; a.o.position.x += (o.p.x - a.o.position.x) * .25; a.o.position.z += (o.p.z - a.o.position.z) * .25; a.o.rotation.y = o.p.r; a.o.position.y += ((inBog(a.o.position) ? -.45 : 0) - a.o.position.y) * .15; if (a.name !== o.p.a) { a.name = o.p.a; try { a.play(a.name, !/Idle|Running/.test(a.name)); } catch {} } a.mix.update(dt); });
})();
const strike = $('hit').onpointerdown;
$('hit').onpointerdown = e => { const ready = mode === 'raid' && !stop && hero.busy <= 0; strike(e); if (ready) tell({ t: 'hit' }); };

// предупреждение, если сервер не присылает мир: показывает адрес, с которого открыта игра
const warn = document.createElement('div'); warn.className = 'p';
warn.style.cssText = 'left:12px;right:12px;top:200px;text-align:center;font-size:13px;display:none;pointer-events:none';
document.body.append(warn);
let heard = 0, since = 0, code = '';
const watch = () => {
  sock.addEventListener('message', () => { heard = Date.now(); });
  sock.addEventListener('close', e => { code = e.code; });
};
let seen = null;
setInterval(() => {
  if (sock !== seen) { seen = sock; watch(); }
  const now = Date.now();
  if (mode !== 'raid') { since = 0; warn.style.display = 'none'; return; }
  since ||= now;
  const lost = now - Math.max(heard, since) > 3000;
  warn.style.display = lost ? '' : 'none';
  if (lost) warn.textContent = 'Нет связи с сервером. Адрес: ' + location.host + (code ? '. Код: ' + code : '');
}, 250);
