// баланс монстров по зонам: луга, тёмный лес, болото, ущелье
const FOES = {
  minion: { hp: 3, dmg: 9, speed: 2.8, scale: 1, loot: 15, tint: '#ffffff', stagger: true },
  stalker: { hp: 4, dmg: 12, speed: 4.3, scale: .9, loot: 35, tint: '#6fd9b0', stagger: true },
  bogger: { hp: 7, dmg: 18, speed: 2.2, scale: 1.25, loot: 60, tint: '#a8b83c', stagger: true },
  golem: { hp: 12, dmg: 28, speed: 1.9, scale: 1.6, loot: 120, tint: '#c58cff', stagger: false }
};
const MAX_FOES = 32;
