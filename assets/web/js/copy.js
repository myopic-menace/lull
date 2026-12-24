// A copy of everything Lull has saved, for every player, as one file: to keep safe, or to go on with on a new phone.
const Copy = {
  BEFORE: 'lull-before', // what was here before a copy took its place
  MINE: /^lull(-\d{1,6})?$/, // one player's saves
  make(store, version, when, undone) {
    const saves = {}; for (let i = 0; i < store.length; i++) { const k = store.key(i); if (Copy.MINE.test(k)) saves[k] = store.getItem(k); }
    return JSON.stringify({ lull: 1, version, when, ...(undone && { undone: 1 }), players: store.getItem('lull-players'), saves });
  },
  // What a file holds, or null when it isn't a whole copy.
  read(text) {
    try {
      const o = JSON.parse(text), whole = s => { const v = typeof s === 'string' && JSON.parse(s); return !!v && typeof v === 'object' && !Array.isArray(v); };
      if (o?.lull !== 1 || !o.saves || typeof o.saves !== 'object' || !Object.keys(o.saves).length || !Object.entries(o.saves).every(([k, v]) => Copy.MINE.test(k) && whole(v)) || o.players != null && !whole(o.players)) return null;
      return { when: Number.isFinite(o.when) ? o.when : 0, players: o.players ?? null, saves: o.saves };
    } catch (e) { return null; }
  },
  // Saves that are gone or cut short, after a crash or an empty battery, come back from the spare that Android keeps in a file of its own. How many did.
  heal(store, text) {
    const o = Copy.read(text || ''), good = s => { try { const v = JSON.parse(s); return !!v && typeof v === 'object' && !Array.isArray(v); } catch (e) { return false; } }; if (!o) return 0; let n = 0;
    const fix = (k, v) => { const was = store.getItem(k); if (good(was) || v == null) return; try { if (was !== null) store.setItem(k + '-bad', was); store.setItem(k, v); n++; } catch (e) { /* no room: it stays as it is */ } };
    const list = store.getItem('lull-players'), mine = good(list) ? JSON.parse(list).list?.map?.(p => Players.slot(p?.id)) || [] : null, bare = store.getItem('lull') === null; // someone removed on purpose stays gone
    if (list !== null || bare) fix('lull-players', o.players); for (const k in o.saves) if (k === 'lull' || !mine && (list !== null || bare) || mine?.includes(k) || store.getItem(k) !== null) fix(k, o.saves[k]); return n;
  },
  names(o) { const l = { 'lull-players': o.players, ...o.saves }, k = Object.keys(l).filter(k => l[k] !== null); return Players.read({ length: k.length, key: i => k[i], getItem: q => l[q] ?? null }).list.map(p => p.name); },
  // Puts a copy in place of what is here. All of it or nothing: with no room, what was here comes back.
  put(store, o, before) {
    const was = {}, mine = () => [...Array(store.length)].map((_, i) => store.key(i)).filter(k => Copy.MINE.test(k) || k === 'lull-players' || k === Copy.BEFORE);
    for (const k of mine()) was[k] = store.getItem(k);
    const fill = l => { for (const k of mine()) store.removeItem(k); for (const k in l) if (l[k] !== null) store.setItem(k, l[k]); };
    try { fill({ ...o.saves, 'lull-players': o.players, [Copy.BEFORE]: before }); return true; } catch (e) { const last = was[Copy.BEFORE] ?? null; delete was[Copy.BEFORE]; fill(was); try { if (last !== null) store.setItem(Copy.BEFORE, last); } catch (e2) { /* the saves matter more */ } return false; }
  }
};
if (typeof module !== 'undefined') { globalThis.Players = globalThis.Players || require('./players.js'); module.exports = Copy; }
