const T = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path');
const Copy = require('../assets/web/js/copy.js');
const store = (o = {}, room = Infinity) => { const m = new Map(Object.entries(o)); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, removeItem: k => m.delete(k), setItem(k, v) { if ([...m].reduce((a, [q, w]) => a + (q === k ? 0 : w.length), v.length) > room) throw Error('full'); m.set(k, v); }, all: () => Object.fromEntries(m) }; };

T('every save ever made goes into a copy and comes out the same', () => {
  for (const f of fs.readdirSync(path.join(__dirname, 'saves'))) {
    const s = fs.readFileSync(path.join(__dirname, 'saves', f), 'utf8'), from = { lull: s, 'lull-2': s, 'lull-players': '{"now":2,"list":[{"id":1,"name":"Ev"},{"id":2,"name":"Sam"}]}' };
    const o = Copy.read(Copy.make(store({ ...from, other: 'x', 'lull-before': 'y', 'lull-bad': '{' }), '1', 5)); A.deepEqual(Copy.names(o), ['Ev', 'Sam']); const to = store({ lull: '{}', 'lull-3': '{}', other: 'z' }); A.ok(Copy.put(to, o, 'was')); A.deepEqual(to.all(), { ...from, other: 'z', 'lull-before': 'was' });
  }
});
T('anything else is refused', () => {
  for (const t of ['', 'null', '[]', '{}', '{oops', '{"lull":1}', '{"lull":1,"saves":{}}', '{"lull":1,"saves":{"other":"{}"}}', '{"lull":1,"saves":{"lull":"{oops"}}', '{"lull":1,"saves":{"lull":5}}', '{"lull":1,"saves":{"lull":"null"}}', '{"lull":1,"saves":{"lull":"{}"},"players":"oops"}', '{"lull":2,"saves":{"lull":"{}"}}']) A.equal(Copy.read(t), null, t);
});
T('with no room, what was here stays', () => { const from = { lull: '{"a":1}', 'lull-players': '{}' }, to = store(from, 60); A.equal(Copy.put(to, { players: null, saves: { lull: JSON.stringify({ b: 'x'.repeat(80) }) } }, '{}'), false); A.deepEqual(to.all(), from); });
T('saves cut short come back from the spare, and nothing else is touched', () => {
  const full = { lull: '{"a":1}', 'lull-2': '{"b":2}', 'lull-players': '{"now":2,"list":[{"id":1,"name":"Ev"},{"id":2,"name":"Sam"}]}' }, spare = Copy.make(store(full), '', 0), after = o => { const s = store(o), n = Copy.heal(s, spare); return [n, s.all()]; };
  A.deepEqual(after({}), [3, full]); A.deepEqual(after({ ...full, lull: '{"a":9}' }), [0, { ...full, lull: '{"a":9}' }]);
  A.deepEqual(after({ ...full, lull: '{"a":' }), [1, { ...full, 'lull-bad': '{"a":' }]); A.deepEqual(after({ ...full, 'lull-players': '{"now"' }), [1, { ...full, 'lull-players-bad': '{"now"' }]);
  const gone = { lull: '{"a":1}', 'lull-players': '{"now":1,"list":[{"id":1,"name":"Ev"}]}' }; A.deepEqual(after(gone), [0, gone], 'a removed player stays gone'); A.deepEqual(after({ lull: '{"a":5}' }), [0, { lull: '{"a":5}' }]);
  for (const t of ['', undefined, '{oops', '{}']) { const s = store({ lull: '{x' }); A.equal(Copy.heal(s, t), 0); A.deepEqual(s.all(), { lull: '{x' }); }
});
