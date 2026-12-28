// большой мир: биомы, монстры, лут, мини-карта
const OX = 500, HOME = { x: 0, z: 124 }, LIM = 156;
const BIOMES = [['Луга', '#76ad4c', '#9fd0d8'], ['Тёмный лес', '#2f5438', '#35504c'], ['Болото', '#5c6638', '#8c9a70'], ['Кристальное ущелье', '#655b70', '#463a5c']];
function biome(x, z) { x /= 2; z /= 2; const w = Math.sin(z * .13) * 5 + Math.sin(x * .09) * 4; return z + w < -34 ? 3 : z + w > 34 ? 0 : x + w < -12 ? 1 : x + w > 12 ? 2 : 0; }
const W = new T.Group(); W.position.x = OX; W.visible = false; scene.add(W);
const chunks = [], chunk = (m, cx, cz) => { chunks.push({ m, x: cx * 40 + 20, z: cz * 40 + 20 }); W.add(m); };
const solids = [], mat = (color, o) => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true, ...o });
const air = i => { scene.background.lerp(new T.Color(BIOMES[i][2]), .04); scene.fog.color.copy(scene.background); };
(() => {
  const g = new T.PlaneGeometry(400, 400, 160, 160); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cols = [], c = new T.Color(), s = new T.Color();
  for (let i = 0; i < p.count; i++) {
    c.setRGB(0, 0, 0);
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { s.set(BIOMES[biome(p.getX(i) + dx, p.getZ(i) + dz)][1]); c.r += s.r / 4; c.g += s.g / 4; c.b += s.b / 4; }
    c.multiplyScalar(.9 + rnd() * .2); cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  const ground = new T.Mesh(g, mat('#fff', { vertexColors: true, flatShading: false })); ground.receiveShadow = true; W.add(ground);
  const parts = {}, d = new T.Object3D();
  const add = (key, geo, m, x, y, z, sx = 1, sy = sx, sz = sx, ry = rnd() * 6, rz = 0, rx = 0) => {
    const cx = Math.floor(x / 40), cz = Math.floor(z / 40), q = parts[key + cx + "_" + cz] ||= { key, geo, m, cx, cz, list: [] }; d.position.set(x, y, z); d.scale.set(sx, sy, sz); d.rotation.set(rx, ry, rz); d.updateMatrix(); q.list.push(d.matrix.clone());
  };
  const cyl = new T.CylinderGeometry(.25, .4, 1, 7), cone = new T.ConeGeometry(1, 1, 8), ball = new T.IcosahedronGeometry(1, 1), rock = new T.DodecahedronGeometry(1), gem = new T.OctahedronGeometry(1), pool = new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2), blade = new T.ConeGeometry(.08, 1, 4);
  const wood = mat('#6e4a2c'), dead = mat('#4a4234'), pine = mat('#1f4a36'), pine2 = mat('#2b6045'), leaf = mat('#5da03a'), leaf2 = mat('#e0b03a'), stone = mat('#8a8296'), water = mat('#2f6b60', { transparent: true, opacity: .8, roughness: .2 }), moss = mat('#8fa83c'), reed = mat('#b7a95a'), flower = mat('#ffe27a'), shroom = mat('#7ff5d0', { emissive: '#2fae90' }), crystal = mat('#c79bff', { emissive: '#7040c0' });
  for (let i = 0; i < 6000; i++) {
    const x = rnd() * 312 - 156, z = rnd() * 312 - 156, b = biome(x, z), s = .8 + rnd() * .7;
    // тропинки от портала и пространство вокруг него оставляем свободными
    if (Math.hypot(x, z - HOME.z) < 9 || Math.abs(x) < 3 || Math.abs(z - 8) < 3) continue;
    const big = rnd() < .4;
    if (b === 0) {
      if (big && rnd() < .5) { add('wood', cyl, wood, x, s, z, s, 2 * s, s); add(rnd() < .85 ? 'leaf' : 'gold', ball, rnd() < .85 ? leaf : leaf2, x, 2.7 * s, z, 1.3 * s); solids.push([x, z, .5]); }
      else add('flower', gem, flower, x, .15, z, .12);
    } else if (b === 1) {
      if (big) { add('wood', cyl, wood, x, s, z, s, 2 * s, s); add('pine', cone, pine, x, 2.8 * s, z, 1.6 * s, 2.6 * s, 1.6 * s); add('pine2', cone, pine2, x, 4.2 * s, z, 1.1 * s, 2 * s, 1.1 * s); solids.push([x, z, .6]); }
      else if (rnd() < .3) { add('stem', cyl, dead, x, .2, z, .35, .4, .35); add('shroom', ball, shroom, x, .45, z, .3 * s, .18 * s, .3 * s); }
    } else if (b === 2) {
      if (rnd() < .12) { add('water', pool, water, x, .03 + rnd() * .02, z, 2 + rnd() * 3); add('moss', pool, moss, x + 1, .07, z, .4); }
      else if (big && rnd() < .5) { add('dead', cyl, dead, x, 1.6 * s, z, s, 3.2 * s, s, 0, .15); add('branch', cyl, dead, x + .6, 2.6 * s, z, .4, 1.6 * s, .4, 0, -1); solids.push([x, z, .5]); }
      else for (let k = 0; k < 4; k++) add('reed', blade, reed, x + rnd() - .5, .6, z + rnd() - .5, 1, .8 + rnd(), 1);
    } else if (big && rnd() < .6) { add('stone', rock, stone, x, s, z, 1.2 * s, 2.4 * s, 1.2 * s); solids.push([x, z, 1.1 * s]); }
    else if (rnd() < .25) for (let k = -1; k < 2; k++) add('crystal', gem, crystal, x + k * .4, .7, z, .25, 1.1 - Math.abs(k) * .4, .25, 0, -k * .4);
  }
  for (let i = -164; i <= 164; i += 4) for (const [x, z] of [[i, -164], [i, 164], [-164, i], [164, i]]) add('wall', rock, stone, x, 1, z, 3.5, 3 + rnd() * 4, 3.5);
  for (const k in parts) { const q = parts[k], m = new T.InstancedMesh(q.geo, q.m, q.list.length); q.list.forEach((v, i) => m.setMatrixAt(i, v)); m.receiveShadow = true; m.frustumCulled = false; chunk(m, q.cx, q.cz); }
  const ring = new T.Mesh(new T.TorusGeometry(2, .32, 8, 24), mat('#cfc4ac')); ring.position.set(0, 2.1, HOME.z - 2); W.add(ring);
  const veil2 = new T.Mesh(new T.CircleGeometry(1.8, 7), mat('#8ff0dc', { emissive: '#2f8f80', side: T.DoubleSide })); veil2.position.copy(ring.position); W.add(veil2); W.userData.veil = veil2;
})();
const PX = OX, PZ = HOME.z - 2;
// мини-карта
const mini = document.createElement('canvas'); mini.id = 'mini'; mini.width = mini.height = 160; document.body.append(mini);
const mc = mini.getContext('2d'), base = document.createElement('canvas'); base.width = base.height = 160;
for (let i = 0; i < 1600; i++) { const b = base.getContext('2d'); b.fillStyle = BIOMES[biome(i % 40 * 8 - 156, (i / 40 | 0) * 8 - 156)][1]; b.fillRect(i % 40 * 4, (i / 40 | 0) * 4, 4, 4); }
function drawMini(p) {
  mc.drawImage(base, 0, 0);
  const dot = (x, z, c, r) => { mc.fillStyle = c; mc.beginPath(); mc.arc(x / 2 + 80, z / 2 + 80, r, 0, 7); mc.fill(); mc.strokeStyle = '#3b2a1c'; mc.lineWidth = 2; mc.stroke(); };
  dot(0, PZ, '#8ff0dc', 7); dot(p.x - OX, p.z, '#fff', 5);
}
// монстры, кейсы, добыча
let pool2 = [], drops = [], cases = [], calm = 0;
const dropGeo = new T.OctahedronGeometry(.35), dropMat = mat('#ffd45c', { emissive: '#a06a00' });
const ringGeo = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
const spot = b => { let x, z; do { x = rnd() * 280 - 140; z = rnd() * 280 - 140; } while (biome(x, z) !== b || Math.hypot(x, z - HOME.z) < 20); return new T.Vector3(OX + x, 0, z); };
function revive(f) { f.hp = f.stats.hp; f.busy = 1; f.wind = 0; f.dead = 0; f.o.position.copy(f.home); f.mix.stopAllAction(); f.cur = null; f.play('Idle'); }
raid = function () {
  show('raid'); ui(''); run++; bag = 0; hp = H.hp; stop = 0; born = 1.4; armed = false; save.raids++; store(); hud(); W.visible = true;
  hero.o.position.set(OX, 0, PZ + 3); hero.o.rotation.y = 0; hero.busy = 1.4; hero.play('Jump_Land', true);
  gate.position.set(OX, 1.6, PZ + 3); gate.visible = true; look.copy(hero.o.position); cam.position.set(OX, 16, PZ + 17);
  foes.forEach((f, i) => { const kind = Object.keys(FOES)[i % 4]; f.stats = { ...FOES[kind], kind }; f.home = spot(i % 4); f.o.scale.setScalar(f.stats.scale); f.mats.forEach(m => m.color.set(f.stats.tint));
    if (!f.mark) { f.mark = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: '#ff3b1f', transparent: true, opacity: .45, depthWrite: false })); scene.add(f.mark); } f.mark.visible = false; revive(f); f.o.visible = false; });
  drops.forEach(d => scene.remove(d)); drops = []; cases.forEach(c => scene.remove(c, c.open));
  cases = Array.from({ length: 36 }, (_, i) => { const b = i % 4, at = spot(b), c = makeChest(), o = c.open; c.position.copy(at); o.position.copy(at); c.visible = true; o.visible = false; c.used = false; c.loot = 40 + b * 40; scene.add(c, o); return c; });
};
$('hit').onpointerdown = e => {
  e.stopPropagation(); if (mode !== 'raid' || stop || hero.busy > 0) return;
  hero.busy = H.cd; hero.play(H.anim, true); tg?.HapticFeedback?.impactOccurred('medium'); calm = 0;
  const id = run, dist = f => f.o.position.distanceTo(hero.o.position);
  setTimeout(() => {
    if (id !== run || stop) return;
    const f = foes.filter(f => f.o.visible && f.hp && dist(f) < H.range).sort((a, b) => dist(a) - dist(b))[0];
    if (f && H.file === 'Mage') bolt(hero.o.position, f.o.position);
  }, 230);
};
function tick(dt, p, t) {
  for (const c of chunks) c.m.visible = Math.hypot(p.x - OX - c.x, p.z - c.z) < 75;
  born -= dt; calm += dt; gate.visible = born > 0; gate.rotation.z += dt * 6; hero.o.scale.setScalar(T.MathUtils.clamp((1.4 - born) * 1.6, .01, 1));
  const zone = biome(p.x - OX, p.z); air(zone); $('wave').textContent = BIOMES[zone][0]; W.userData.veil.rotation.z = t; drawMini(p);
  if (stop) return;
  const l = Math.hypot(move.x, move.y), swing = hero.busy > 0;
  if (born <= 0) {
    if (l > .15) {
      const v = H.speed * (swing ? .75 : 1) * (inBog(p) ? .6 : 1) * dt; p.x = T.MathUtils.clamp(p.x + move.x * v, OX - LIM, OX + LIM); p.z = T.MathUtils.clamp(p.z + move.y * v, -LIM, LIM);
      for (const [x, z, r] of solids) { const dx = p.x - OX - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < r + .4 && d > 0) { p.x += dx / d * (r + .4 - d); p.z += dz / d * (r + .4 - d); } }
      if (!swing) { hero.o.rotation.y = Math.atan2(move.x, move.y); hero.play('Running_A'); }
    } else if (!swing) hero.play('Idle');
  }
  if (calm > 6 && hp < H.hp) { hp = Math.min(H.hp, hp + H.hp * .03 * dt); hud(); }
  for (const c of cases) if (!c.used && p.distanceTo(c.position) < 1.8) { c.used = true; c.visible = false; c.open.visible = true; bag += c.loot; hud(); }
  const home = Math.hypot(p.x - PX, p.z - PZ);
  if (home > 5) armed = true; else if (home < 1.8 && armed) end(`Вы вернулись с добычей ◆ ${bag}`, true);
  look.lerp(p, .1); eye.set(look.x, 16, look.z + 14);
}
