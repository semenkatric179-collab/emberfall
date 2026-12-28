// другие игроки и общий лут
let sock, dropped = false; const others = new Map(), loose = new Map();
const tell = m => sock?.readyState === 1 && sock.send(JSON.stringify(m));
function clearNet() { others.forEach(o => o.a && scene.remove(o.a.o)); others.clear(); loose.forEach(d => scene.remove(d)); loose.clear(); }
function connect() {
  sock = new WebSocket(location.origin.replace(/^http/, 'ws'));
  sock.onclose = () => { clearNet(); setTimeout(connect, 2000); };
  sock.onmessage = e => {
    const m = JSON.parse(e.data); if (mode !== 'raid') return;
    if (m.t === 'got' && !stop) { bag += m.loot; hud(); }
    if (m.t === 'hurt' && !stop && born <= 0) { hp -= m.d; calm = 0; hud(); if (hp <= 0) { hero.play('Death_A', true); end('Вас убил игрок. Добыча выпала'); } }
    if (m.t !== 'state') return;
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
  if (!stop) { dropped = false; tell({ t: 'pos', x: hero.o.position.x, z: hero.o.position.z, r: hero.o.rotation.y, h: pick, a: hero.cur.getClip().name }); loose.forEach((d, id) => { if (d.position.distanceTo(hero.o.position) < 2) tell({ t: 'take', id }); }); }
  else if (hp <= 0 && !dropped) { dropped = true; if (bag > 0) tell({ t: 'drop', loot: bag }); tell({ t: 'out' }); }
}, 100);
const tickClock = new T.Clock();
(function frame() {
  requestAnimationFrame(frame); const dt = Math.min(tickClock.getDelta(), .05);
  others.forEach(o => { const a = o.a; if (!a) return; a.o.position.x += (o.p.x - a.o.position.x) * .25; a.o.position.z += (o.p.z - a.o.position.z) * .25; a.o.rotation.y = o.p.r; if (a.name !== o.p.a) { a.name = o.p.a; try { a.play(a.name, !/Idle|Running/.test(a.name)); } catch {} } a.mix.update(dt); });
})();
const strike = $('hit').onpointerdown;
$('hit').onpointerdown = e => { const ready = mode === 'raid' && !stop && hero.busy <= 0; strike(e); if (ready) tell({ t: 'hit' }); };
