// кузница, прокачка, скины, рейтинг
const WEAPONS = [['Ржавый клинок', 0, '#000000'], ['Железный меч', 150, '#333a44'], ['Стальной меч', 400, '#2a5a9a'], ['Рунный меч', 900, '#7a30d0'], ['Меч Великого древа', 2000, '#d08a00']];
const UPS = { hp: 'Здоровье +15', spd: 'Скорость +3%', dmg: 'Сила удара' };
const SKINS = [['Обычный', 0], ['Золотой страж', 500, '#ffd24a', '#6a4300'], ['Призрак', 800, '#8ff6ff', '#0b6a78'], ['Повелитель пламени', 1200, '#ff6a3a', '#7a1500']];
const fix = () => { save.w ||= 0; save.ups ||= { hp: 0, spd: 0, dmg: 0 }; save.skins ||= [0]; save.skin ||= 0; };
const aura = new T.Group(); scene.add(aura);
for (let i = 0; i < 10; i++) { const m = new T.Mesh(new T.OctahedronGeometry(.11), new T.MeshBasicMaterial()); m.position.set(Math.cos(i * .628) * 1.1, .3 + (i % 3) * .6, Math.sin(i * .628) * 1.1); aura.add(m); }
function dress() {
  fix(); if (!hero) return; const s = SKINS[save.skin];
  hero.o.traverse(m => {
    if (!m.isMesh) return;
    if (!m.userData.own) { m.material = m.material.clone(); m.userData.own = m.material.color.clone(); }
    const weapon = /Sword|Axe|Staff|Wand|Knife/i.test(m.name + m.parent.name);
    m.material.color.copy(m.userData.own); m.material.emissive.set('#000000');
    if (weapon) m.material.emissive.set(WEAPONS[save.w][2]);
    else if (s[2]) { m.material.color.set(s[2]); m.material.emissive.set(s[3]); }
  });
  aura.children.forEach(m => m.material.color.set(s[2] || '#ffffff'));
}
(function spin() { requestAnimationFrame(spin); aura.visible = !!hero && save.skin > 0; if (aura.visible) { aura.position.copy(hero.o.position); aura.rotation.y = performance.now() / 700; } })();
const baseChoose = choose; choose = i => { baseChoose(i); dress(); };
const baseRaid = raid; raid = () => { fix(); const h = HEROES[pick]; H = { ...h, hp: h.hp + 15 * save.ups.hp, speed: h.speed * (1 + .03 * save.ups.spd) }; baseRaid(); };
const btn = (act, n, text) => `<div class="row"><button data-s="${act}" data-n="${n}">${text}</button></div>`;
const sheet = html => { camp(); $('ui').insertAdjacentHTML('beforeend', `<div class="card mid" style="top:70px;max-height:55vh;overflow:auto;line-height:22px">${html}${btn('close', 0, 'Закрыть')}</div>`); };
function forge() {
  fix(); const next = WEAPONS[save.w + 1];
  sheet(`<h2>Кузница · ◆ ${save.bank}</h2>${WEAPONS[save.w][0]}` + (next ? btn('weapon', 0, `${next[0]} — ◆ ${next[1]}`) : '<br>Лучшее оружие куплено')
    + '<b>Прокачка</b>' + Object.entries(UPS).map(([k, t]) => { const l = save.ups[k]; return btn('up', k, `${t} (${l}/5)` + (l < 5 ? ` — ◆ ${100 * (l + 1)}` : '')); }).join('')
    + '<b>Скины</b>' + SKINS.map(([t, c], i) => btn('skin', i, t + (save.skin === i ? ' ✓' : save.skins.includes(i) ? '' : ` — ◆ ${c}`))).join(''));
}
async function rating() {
  let list = []; try { list = await (await fetch('/top')).json(); } catch {}
  if (mode !== 'camp') return;
  sheet('<h2>Рейтинг</h2>Удачные вылазки<br>');
  const card = $('ui').lastChild;
  list.forEach((p, i) => { const d = document.createElement('div'); d.textContent = `${i + 1}. ${p.name} — ${p.won}`; card.insertBefore(d, card.lastChild); });
}
const pay = c => { if (save.bank < c) return false; save.bank -= c; return true; };
const baseClick = $('ui').onclick;
$('ui').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.a === 'forge') return forge();
  if (b.dataset.a === 'top') return rating();
  const s = b.dataset.s, n = b.dataset.n; if (!s) return baseClick(e);
  if (s === 'close') return camp();
  fix();
  if (s === 'weapon' && pay(WEAPONS[save.w + 1][1])) save.w++;
  if (s === 'up' && save.ups[n] < 5 && pay(100 * (save.ups[n] + 1))) save.ups[n]++;
  if (s === 'skin') { if (!save.skins.includes(+n) && pay(SKINS[n][1])) save.skins.push(+n); if (save.skins.includes(+n)) save.skin = +n; }
  store(); dress(); forge();
};
