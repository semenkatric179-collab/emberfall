// правила волн и баланс: все цифры вылазки меняются здесь
const FOES = {
  minion: { hp: 3, dmg: 10, speed: 2.6, scale: 1, loot: 20, tint: '#ffffff', stagger: true },
  runner: { hp: 2, dmg: 7, speed: 4.2, scale: .82, loot: 25, tint: '#ffc08a', stagger: true },
  brute: { hp: 7, dmg: 20, speed: 1.9, scale: 1.4, loot: 60, tint: '#c58cff', stagger: false }
};
const MAX_FOES = 8, BREAK_TIME = 8, HEAL = .15, CHEST_LOOT = 100;
function waveSpec(n) {
  const count = Math.min(2 + n, MAX_FOES);
  const brutes = n < 3 ? 0 : Math.min(Math.floor((n - 1) / 2), 3);
  const runners = n < 2 ? 0 : Math.min(n - 1, 3, count - brutes);
  const kinds = [...Array(brutes).fill('brute'), ...Array(runners).fill('runner')];
  while (kinds.length < count) kinds.push('minion');
  return {
    foes: kinds.map(kind => { const f = FOES[kind]; return { ...f, kind, hp: f.hp + Math.floor((n - 1) / 3), dmg: f.dmg + (n - 1), loot: Math.round(f.loot * (1 + (n - 1) * .25)) }; }),
    bonus: 30 * n
  };
}
