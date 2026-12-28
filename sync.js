// прогресс хранится на сервере и привязан к аккаунту Telegram
let synced = false;
const api = (method, body) => fetch('/save', { method, headers: { 'X-Init-Data': tg?.initData || '', 'Content-Type': 'application/json' }, body });
window.onSave = () => { if (synced) api('POST', JSON.stringify(save)).catch(() => {}); };
async function pull() {
  if (!tg?.initData) return;
  try {
    const r = await api('GET'); if (!r.ok) return; const remote = await r.json(); synced = true;
    if (!remote) return window.onSave();
    Object.assign(save, remote); try { localStorage.emberfall = JSON.stringify(save); } catch {}
    if ((mode === 'title' || mode === 'camp') && save.hero !== null) { choose(save.hero); camp(); }
  } catch {}
}
pull(); document.addEventListener('visibilitychange', () => { if (!document.hidden && mode !== 'raid') pull(); });
