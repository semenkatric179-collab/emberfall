// красота: тропы, трава, кусты, пни, светлячки, сундуки
const paint = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true, ...o });
function ribbon(at, width, color, y) {
  const v = [], idx = [];
  for (let i = 0; i <= 120; i++) {
    const [x, z] = at(i / 120), [nx, nz] = at(i / 120 + .004), l = Math.hypot(nx - x, nz - z), sx = -(nz - z) / l, sz = (nx - x) / l, w = width * (1 + Math.sin(i * 1.7) * .08 + Math.sin(i * .6) * .12);
    v.push(x - sx * w, y, z - sz * w, x + sx * w, y, z + sz * w); if (i < 120) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, paint(color, { side: T.DoubleSide, flatShading: false })); m.receiveShadow = true; W.add(m);
}
for (const at of [t => [Math.sin((HOME.z - t * 248) / 6), HOME.z - t * 248], t => [t * 200 - 100, 8 + Math.sin((t * 200 - 100) / 7)]]) { ribbon(at, 2.1, '#8a7047', .03); ribbon(at, 1.5, '#c2a06a', .05); }
function scatter(geo, material, n, fn) {
  const cells = new Map(), d = new T.Object3D(), c = new T.Color(); let k = 0;
  while (k < n * 4) { const x = rnd() * 312 - 156, z = rnd() * 312 - 156; if (Math.abs(x) < 3 || Math.abs(z - 8) < 3) continue; const color = fn(d, x, z, biome(x, z)); d.updateMatrix(); const key = Math.floor(x / 40) + ',' + Math.floor(z / 40); if (!cells.has(key)) cells.set(key, []); cells.get(key).push([d.matrix.clone(), color && c.set(color).multiplyScalar(.85 + rnd() * .3).clone()]); k++; }
  cells.forEach((list, key) => { const m = new T.InstancedMesh(geo, material, list.length); list.forEach(([mx, col], i) => { m.setMatrixAt(i, mx); if (col) m.setColorAt(i, col); }); m.frustumCulled = false; chunk(m, ...key.split(',').map(Number)); });
}
scatter(new T.ConeGeometry(.09, .6, 3), paint('#fff'), 2500, (d, x, z, b) => { const s = .5 + rnd(); d.position.set(x, .25 * s, z); d.scale.set(1, s, 1); d.rotation.set(rnd() * .5 - .25, 0, rnd() * .5 - .25); return ['#8cc653', '#4a7a47', '#8b8f45', '#8d7fa3'][b]; });
scatter(new T.IcosahedronGeometry(.6, 1), paint('#fff'), 500, (d, x, z, b) => { const s = .5 + rnd() * .8; d.position.set(x, .2 * s, z); d.scale.set(s, s * .7, s); return ['#63a843', '#33603f', '#6f7c35', '#776a88'][b]; });
scatter(new T.CylinderGeometry(.35, .45, .5, 8), paint('#80603c'), 90, (d, x, z) => { d.position.set(x, .25, z); });
const flies = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 1500 }, (_, i) => i % 3 === 1 ? .5 + rnd() * 2.5 : rnd() * 150 - 75), 3)), new T.PointsMaterial({ color: '#f4ff9a', size: .18, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
W.add(flies);
function makeChest() {
  const wood = paint('#8a4f27'), gold = paint('#ffcf4a', { emissive: '#7a5200' });
  const part = (g, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const build = open => {
    const g = new T.Group(); part(g, new T.BoxGeometry(1.5, .7, 1), wood, 0, .35, 0);
    for (const x of [-.55, .55]) part(g, new T.BoxGeometry(.14, .74, 1.04), gold, x, .36, 0);
    const lid = new T.Group(); lid.position.set(0, .7, -.5); g.add(lid);
    part(lid, new T.CylinderGeometry(.5, .5, 1.5, 12, 1, false, 0, Math.PI), wood, 0, 0, .5).rotation.z = Math.PI / 2;
    part(lid, new T.BoxGeometry(.24, .28, .08), gold, 0, .02, 1.02);
    if (open) { lid.rotation.x = -1.9; for (let i = 0; i < 14; i++) part(g, new T.CylinderGeometry(.14, .14, .05, 10), gold, Math.sin(i * 2.4) * .55, .73 + (i % 3) * .05, Math.cos(i * 2.4) * .33); }
    return g;
  };
  const c = build(false), o = build(true);
  part(c, new T.CylinderGeometry(.5, .9, 5, 16, 1, true), new T.MeshBasicMaterial({ color: '#ffd86b', transparent: true, opacity: .18, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, 2.5, 0).castShadow = false;
  o.visible = false; c.open = o; return c;
}
// болото, всплески и пещеры
const CAVES = [[-100, -110], [-36, -132], [40, -104], [104, -124], [-70, -144], [2, -112], [70, -140], [134, -102]];
const inBog = p => biome(p.x - OX, p.z) === 2 && Math.abs(p.z - 8 - Math.sin((p.x - OX) / 7)) > 2.2;
const splashes = [], splashGeo = new T.RingGeometry(.7, 1, 24).rotateX(-Math.PI / 2);
function splash(x, z, size = 1) {
  const m = new T.Mesh(splashGeo, new T.MeshBasicMaterial({ color: '#c9e0a0', transparent: true, depthWrite: false })); m.position.set(x, .12, z); scene.add(m); splashes.push({ m, size, age: 0 });
}
function splashTick(dt) {
  for (let i = splashes.length - 1; i >= 0; i--) { const s = splashes[i]; s.age += dt; s.m.scale.setScalar(s.size * (.4 + s.age * 1.6)); s.m.material.opacity = .8 - s.age; if (s.age > .8) { scene.remove(s.m); s.m.material.dispose(); splashes.splice(i, 1); } }
}
for (const [x, z] of CAVES) {
  const stone = paint('#5d5468'), put3 = (geo, m, dx, y, dz, sx, sy, sz) => { const o = new T.Mesh(geo, m); o.position.set(x + dx, y, z + dz); o.scale.set(sx, sy, sz); o.castShadow = true; W.add(o); };
  const rock = new T.DodecahedronGeometry(1);
  put3(rock, stone, -2.6, 1.6, 0, 1.7, 2.6, 1.8); put3(rock, stone, 2.6, 1.6, 0, 1.7, 2.4, 1.8); put3(rock, stone, 0, 4, -.3, 3.4, 1.5, 2); put3(rock, stone, 0, 2, -2.4, 3.2, 2.8, 1.4);
  put3(new T.CircleGeometry(1, 20), new T.MeshBasicMaterial({ color: '#0d0812' }), 0, 1.2, -.9, 1.8, 2.3, 1);
  for (const dx of [-.5, .5]) put3(new T.SphereGeometry(.09), new T.MeshBasicMaterial({ color: '#ff5cf0' }), dx, 1.7, -.75, 1, 1, 1);
  solids.push([x - 2.6, z, 1.7], [x + 2.6, z, 1.7], [x, z - 2.4, 2.6]);
}
