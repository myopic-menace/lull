// Several people on one phone, each with saves of their own. The first player's are kept where Lull has always kept them, so a phone with one player is as it was.
const Players = {
  KEY: 'lull-players', MAX: 6, LONG: 16,
  slot: id => id === 1 ? 'lull' : 'lull-' + id,
  name(t, id) { return [...String(t).replace(/[\s\p{C}]+/gu, ' ').trim()].slice(0, Players.LONG).join('').trim() || 'Player ' + id; },
  // { now, list: [{ id, name }] }. The first player is always there, and saves the list has lost are found again.
  read(store) {
    let o = null; try { o = JSON.parse(store.getItem(Players.KEY)); } catch (e) { /* the list is broken */ }
    const list = [], add = (id, name) => { if (Number.isInteger(id) && id > 0 && !list.some(p => p.id === id)) list.push({ id, name: Players.name(name, id) }); };
    for (const p of Array.isArray(o?.list) ? o.list : []) add(p?.id, typeof p?.name === 'string' ? p.name : '');
    for (let i = 0; i < store.length; i++) { const id = /^lull-(\d{1,6})$/.exec(store.key(i))?.[1]; if (+id > 1) add(+id, ''); }
    if (!list.some(p => p.id === 1)) list.unshift({ id: 1, name: Players.name('', 1) });
    return { now: list.some(p => p.id === o?.now) ? o.now : 1, list };
  },
  // Each of these gives a new list and changes nothing itself.
  add(w, name) { const id = Math.max(...w.list.map(p => p.id)) + 1; return { now: id, list: [...w.list, { id, name: Players.name(name, id) }] }; },
  rename: (w, id, name) => ({ ...w, list: w.list.map(p => p.id === id ? { id, name: Players.name(name, id) } : p) }),
  remove: (w, id) => id === 1 ? w : { now: w.now === id ? 1 : w.now, list: w.list.filter(p => p.id !== id) }
};
if (typeof module !== 'undefined') module.exports = Players;
