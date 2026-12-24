const test = require('node:test'), A = require('node:assert'), P = require('../assets/web/js/players.js');
const store = o => ({ o, get length() { return Object.keys(o).length; }, key: i => Object.keys(o)[i], getItem: k => k in o ? o[k] : null });

test('a phone from before players has one, and its saves stay where they are', () => {
  A.deepEqual(P.read(store({ lull: '{}' })), { now: 1, list: [{ id: 1, name: 'Player 1' }] }); A.equal(P.slot(1), 'lull');
});
test('players can be added, renamed and removed', () => {
  const a = P.read(store({})), b = P.add(a, '  Megan \n B '), c = P.add(b, ''); A.equal(a.list.length, 1);
  A.deepEqual(b, { now: 2, list: [{ id: 1, name: 'Player 1' }, { id: 2, name: 'Megan B' }] }); A.deepEqual(c.list[2], { id: 3, name: 'Player 3' });
  A.equal(P.rename(c, 2, 'x'.repeat(40)).list[1].name.length, P.LONG); A.equal(P.rename(c, 2, '   ').list[1].name, 'Player 2');
  A.deepEqual(P.remove(c, 3), { now: 1, list: b.list }); A.equal(P.remove(c, 2).now, 3); A.equal(P.remove(c, 1), c); // the first player stays
});
test('a broken list loses nobody', () => {
  for (const bad of ['{oops', 'null', '5', '{"list":7}', '{"now":9,"list":[null,{"id":"2"},{"id":-1},{"id":1.5}]}']) {
    A.deepEqual(P.read(store({ [P.KEY]: bad, lull: '{}', 'lull-2': '{}', 'lull-x': '1' })), { now: 1, list: [{ id: 1, name: 'Player 1' }, { id: 2, name: 'Player 2' }] }, bad);
  }
  A.deepEqual(P.read(store({ [P.KEY]: '{"now":2,"list":[{"id":2,"name":"Sam"},{"id":2,"name":"Twice"}]}' })), { now: 2, list: [{ id: 1, name: 'Player 1' }, { id: 2, name: 'Sam' }] });
});
