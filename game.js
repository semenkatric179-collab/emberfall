const $ = id => document.getElementById(id), T = THREE, tg = window.Telegram?.WebApp;
T.ColorManagement.legacyMode = false;
tg?.ready(); tg?.expand(); tg?.disableVerticalSwipes?.();
const R = new T.WebGLRenderer({ antialias: false }); R.setPixelRatio(Math.min(devicePixelRatio, 1.25)); R.outputEncoding = T.sRGBEncoding;
R.shadowMap.enabled = false; R.shadowMap.type = T.PCFShadowMap; document.body.prepend(R.domElement);
const scene = new T.Scene(); scene.background = new T.Color('#9fd0d8'); scene.fog = new T.Fog('#9fd0d8', 34, 60);
const cam = new T.PerspectiveCamera(42, 1, .1, 100);
const fit = () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
scene.add(new T.HemisphereLight('#fff4dc', '#4f6b3a', .7));
const sun = new T.DirectionalLight('#ffe0a8', .85); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 }); scene.add(sun, sun.target);
const flat = (geo, color, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
const disc = (r, color, x, z, y) => { flat(new T.CircleGeometry(r, 40), color, x, y, z).rotation.x = -Math.PI / 2; };
// поляна, тропинка и трава
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
flat(new T.PlaneGeometry(120, 120), '#5f9e3e').rotation.x = -Math.PI / 2;
for (let i = 0; i < 40; i++) disc(1 + rnd() * 2.5, rnd() < .5 ? '#6cab46' : '#568f36', rnd() * 40 - 20, rnd() * 40 - 20, .005 + i * .0001);
for (let z = 8; z > -15; z -= 1.2) disc(1.6, '#c9a56b', Math.sin(z / 4) * 2.5, z, .02);
for (let i = 0; i < 260; i++) flat(new T.ConeGeometry(.07, .35, 4), rnd() < .9 ? '#3f7f2c' : '#ffd45c', rnd() * 34 - 17, .17, rnd() * 34 - 17);
// костёр и портал
for (let i = 0; i < 6; i++) flat(new T.DodecahedronGeometry(.2), '#8d8578', 3 + Math.cos(i) * .6, .12, 5 + Math.sin(i) * .6);
const fire = flat(new T.ConeGeometry(.32, .9, 7), '#ff8a2a', 3, .5, 5); fire.material.emissive.set('#c24a00');
const glow = new T.PointLight('#ff8a2a', 1.2, 9); glow.position.set(3, 1.2, 5); scene.add(glow);
const PORTAL = new T.Vector3(-.8, 0, -14);
flat(new T.TorusGeometry(1.8, .3, 8, 24), '#b9ae98', PORTAL.x, 1.9, PORTAL.z).castShadow = true;
const veil = flat(new T.CircleGeometry(1.6, 7), '#8ff0dc', PORTAL.x, 1.9, PORTAL.z); veil.material.emissive.set('#2f8f80'); veil.material.side = T.DoubleSide;

const loader = new T.GLTFLoader(), load = n => new Promise((ok, no) => loader.load('models/' + n, ok, undefined, no));
function shade(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); return o; }
function put(g, x, z, s) { const o = shade(g.scene.clone()); o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = rnd() * 6; scene.add(o); return o; }
function actor(g, x, z) {
  const o = shade(g.scene); o.position.set(x, 0, z); scene.add(o);
  const mix = new T.AnimationMixer(o), a = { o, mix, hp: 3, cur: null, busy: 0 };
  a.play = (name, once) => {
    const next = mix.clipAction(g.animations.find(c => c.name === name));
    if (next === a.cur && !once) return;
    a.cur?.fadeOut(.12); next.reset().fadeIn(.12); next.setLoop(once ? T.LoopOnce : T.LoopRepeat); next.clampWhenFinished = !!once; next.play(); a.cur = next;
  };
  a.play('Idle'); return a;
}
const HEROES = [
  { file: 'Knight', name: 'Рыцарь', text: 'Крепкий и надёжный', hp: 130, dmg: 1, speed: 5.6, range: 2.8, cd: .55, anim: '1H_Melee_Attack_Slice_Diagonal', hide: /Offhand|Badge|Rectangle|Spike|2H_Sword/ },
  { file: 'Rogue', name: 'Разбойник', text: 'Быстрые ноги и удары', hp: 90, dmg: 1, speed: 7.2, range: 2.5, cd: .35, anim: '1H_Melee_Attack_Stab', hide: /Offhand|Crossbow|Throwable/ },
  { file: 'Mage', name: 'Маг', text: 'Бьёт издалека', hp: 80, dmg: 2, speed: 5.8, range: 6.5, cd: .75, anim: 'Spellcast_Shoot', hide: /Spellbook|2H_Staff/ },
  { file: 'Barbarian', name: 'Варвар', text: 'Медленный, но сокрушает', hp: 120, dmg: 2, speed: 5, range: 3, cd: .85, anim: '2H_Melee_Attack_Chop', hide: /1H_Axe|Shield|Mug/ }
];
const CAMP = new T.Vector3(0, 0, 44);
let hero, H, heroes = [], foes = [], chest, gate, mode = 'load', pick = 0, bag = 0, hp = 100, stop = 0, wave = 0, rest = 0, run = 0, armed = false, born = 0, move = { x: 0, y: 0 }, start = null;
let save = { hero: null, bank: 0, raids: 0, won: 0, best: 0 };
try { save = { ...save, ...JSON.parse(localStorage.emberfall || '{}') }; } catch {}
const store = () => { try { localStorage.emberfall = JSON.stringify(save); } catch {} window.onSave?.(); };
const say = s => { $('msg').textContent = s; $('msg').style.display = s ? '' : 'none'; };
function hud() { $('bag').textContent = '◆ ' + bag; $('hp').lastChild.style.width = Math.max(0, hp / H.hp * 100) + '%'; }
const face = (a, to) => { a.o.rotation.y = Math.atan2(to.x - a.o.position.x, to.z - a.o.position.z); };

async function init() {
  const names = ['tree_single_A', 'tree_single_B', 'trees_A_medium', 'trees_B_medium', 'rock_single_A', 'rock_single_C', 'crate_A_big', 'crate_open'];
  const [models, props] = await Promise.all([Promise.all(HEROES.map(h => load(h.file + '.glb'))), Promise.all(names.map(n => load(n + '.gltf')))]);
  for (let i = 0; i < 190; i++) {
    const a = i * 2.4, r = 9 + rnd() * 12, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 9.5 && z > -12 && z < 19 || Math.hypot(x + .8, z + 14) < 5) continue;
    put(props[i % 4], x, z, 4 + rnd() * 1.5);
  }
  for (let i = 0; i < 16; i++) put(props[4 + i % 2], rnd() * 22 - 11, rnd() * 22 - 11, 2.5);
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.28, r = 12 + rnd() * 4; if (Math.sin(a) < .75) put(props[i % 4], CAMP.x + Math.cos(a) * r, CAMP.z + Math.sin(a) * r, 4 + rnd()); }
  greatTree(CAMP.x, CAMP.z - 9);
  chest = put(props[6], -5, -5, 4); chest.open = put(props[7], -5, -5, 4);
  heroes = models.map((g, i) => { g.scene.traverse(m => { if (HEROES[i].hide.test(m.name)) m.visible = false; }); return actor(g, CAMP.x, CAMP.z); });
  const sk = await Promise.all(Array.from({ length: MAX_FOES }, () => load('Skeleton_Minion.glb')));
  foes = sk.map(g => { const f = actor(g, 0, -9); f.mats = []; f.o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); f.mats.push(m.material); } }); f.o.visible = false; f.hp = 0; return f; });
  gate = new T.Mesh(new T.TorusGeometry(1.3, .18, 8, 32), new T.MeshBasicMaterial({ color: '#ffd86b' })); gate.visible = false; scene.add(gate);
  save.hero === null ? title() : (choose(save.hero), camp());
}
function greatTree(x, z) {
  flat(new T.CylinderGeometry(.9, 1.7, 6, 9), '#7a4f2e', x, 3, z).castShadow = true;
  for (const [dx, y, dz, r] of [[0, 7.4, 0, 3], [-2.6, 6, .3, 1.9], [2.6, 6.2, -.2, 2], [0, 9.4, -.5, 1.8]]) {
    const leaf = flat(new T.IcosahedronGeometry(r, 1), '#e8b23c', x + dx, y, z + dz); leaf.material.emissive.set('#5a3500'); leaf.material.flatShading = true; leaf.castShadow = true;
  }
}
// ---------- экраны ----------
function ui(html) { $('ui').innerHTML = html; }
function show(m) { mode = m; document.body.dataset.mode = m; say(''); move = { x: 0, y: 0 }; }
function choose(i) {
  pick = i; H = HEROES[i]; hero = heroes[i];
  heroes.forEach((h, n) => { h.o.visible = n === i; h.o.position.copy(CAMP); h.o.rotation.y = .25; h.play('Idle'); });
}
function title() {
  show('title'); choose(0);
  ui('<div class="logo">EMBERFALL<small>Собери осколки Великого древа</small></div><div class="bottom"><button class="big" data-a="heroes">Начать путь</button></div>');
}
function picker(i) {
  show('pick'); choose(i); hero.play('Cheer');
  ui(`<div class="card top"><h2>${H.name}</h2>${H.text}<br><small>Здоровье ${H.hp} · Урон ${H.dmg} · Скорость ${H.speed}</small></div><div class="bottom"><div class="row">${HEROES.map((h, n) => `<button data-a="pick" data-n="${n}" class="${n === i ? 'on' : ''}">${h.name}</button>`).join('')}</div><button class="big" data-a="take">Выбрать</button></div>`);
}
function camp(panel) {
  if (mode !== 'camp') { show('camp'); choose(pick); }
  const info = { profile: `<h2>${H.name}</h2>Вылазок: ${save.raids}<br>Вернулся с добычей: ${save.won}<br>Добыча в лагере: ◆ ${save.bank}`, bag: `<h2>Инвентарь</h2>Осколки ◆ ${save.bank}`, soon: '<h2>Скоро</h2>Это появится в следующих обновлениях.' };
  ui(`<div class="card top"><b>Лагерь</b> · ◆ ${save.bank}</div>${panel ? `<div class="card mid">${info[panel]}<br><button data-a="close">Закрыть</button></div>` : ''}<div class="bottom"><button class="big" data-a="raid">В вылазку</button><div class="row">${[['forge', 'Кузница'], ['bag', 'Инвентарь'], ['profile', 'Профиль'], ['top', 'Рейтинг'], ['heroes', 'Герой']].map(([a, t]) => `<button data-a="${a}">${t}</button>`).join('')}</div></div>`);
}
function raid() {} // в world.js
$('ui').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
  tg?.HapticFeedback?.impactOccurred('light');
  if (a === 'heroes') picker(pick); else if (a === 'pick') picker(+b.dataset.n);
  else if (a === 'take') { save.hero = pick; store(); camp(); }
  else if (a === 'raid') raid(); else camp(a === 'close' ? null : a);
};
const boltGeo = new T.CylinderGeometry(.1, .1, 1, 6), boltMat = new T.MeshBasicMaterial({ color: '#9fe8ff' });
function bolt(a, b) {
  const l = new T.Mesh(boltGeo, boltMat);
  l.position.copy(a).lerp(b, .5).setY(1.4); l.lookAt(b.x, 1.4, b.z); l.rotateX(Math.PI / 2); l.scale.y = a.distanceTo(b); scene.add(l); setTimeout(() => scene.remove(l), 130);
}
R.domElement.onpointerdown = e => { if (mode !== 'raid') return; start = { x: e.clientX, y: e.clientY, id: e.pointerId }; Object.assign($('joy').style, { display: 'block', left: e.clientX + 'px', top: e.clientY + 'px' }); };
addEventListener('pointermove', e => {
  if (e.pointerId !== start?.id) return;
  let x = (e.clientX - start.x) / 50, y = (e.clientY - start.y) / 50; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l;
  move = { x, y }; $('joy').firstChild.style.transform = `translate(${x * 34}px,${y * 34}px)`;
});
const release = e => { if (e.pointerId !== start?.id) return; start = null; move = { x: 0, y: 0 }; $('joy').style.display = 'none'; $('joy').firstChild.style.transform = ''; };
addEventListener('pointerup', release); addEventListener('pointercancel', release);
function end(text, won) {
  stop = 1; say(text); if (won) { save.bank += bag; save.won++; store(); }
  const id = run; setTimeout(() => { if (id === run) camp(); }, 2800);
}

const clock = new T.Clock(), look = new T.Vector3().copy(CAMP), eye = new T.Vector3();
R.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  fire.scale.y = 1 + Math.sin(t * 12) * .15; veil.rotation.z = t; glow.intensity = 1.1 + Math.sin(t * 9) * .2;
  if (mode !== 'load') {
    const p = hero.o.position; hero.busy -= dt; hero.mix.update(dt);
    fire.position.set(mode === 'raid' ? 3 : 2.2, .5, mode === 'raid' ? 5 : CAMP.z + .5); glow.position.set(fire.position.x, 1.2, fire.position.z);
    if (mode === 'raid') tick(dt, p, t); else {
      W.visible = false; air(0); foes.forEach(f => { f.o.visible = false; if (f.mark) f.mark.visible = false; }); drops.forEach(d => d.visible = false); cases.forEach(c => c.visible = c.open.visible = false);
      if (hero.busy <= 0) { if (mode === 'pick' && !hero.cur.isRunning()) hero.play('Idle'); }
      const far = mode === 'title';
      look.set(CAMP.x, far ? 3.5 : 1.3, CAMP.z - (far ? 4 : 0));
      eye.set(CAMP.x + (far ? Math.sin(t * .2) * 5 : 0), far ? 7 : 3.6, CAMP.z + (far ? 17 : 9));
    }
  } else eye.set(0, 16, 14);
  cam.position.lerp(eye, mode === 'raid' ? .12 : .06); cam.lookAt(look.x, look.y + (mode === 'raid' ? 1 : 0), look.z - (mode === 'raid' ? 1 : 0));
  sun.position.set(look.x + 8, 16, look.z + 6); sun.target.position.copy(look);
  R.render(scene, cam);
});
init().catch(e => { console.error(e); say('Не удалось загрузить мир'); });
