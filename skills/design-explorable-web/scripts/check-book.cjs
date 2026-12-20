// No browser, network or external packages. All storage is local to this test.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const src = fs.readFileSync(require.resolve('../assets/discovery-book.js'), 'utf8')
const values = new Map()
let writes = 0
const disk = {
  getItem: k => values.get(k) ?? null,
  setItem(k, v) { writes++; values.set(k, v) }
}
const context = {localStorage: disk}
vm.runInNewContext(src, context)
const create = context.createDiscoveryBook
const key = 'lighthouse.discoveries.v1'
const entries = [
  {id: 'bridge', title: '夜航', line: '驶过桥洞', hint: '水上有两个月亮', glyph: 'moon'},
  {id: 'bell', kind: 'count', goal: 2},
  {id: 'lamp', kind: 'unique', goal: 3}
]
const open = options => create({key, entries, ...options})
const counts = book => Array.from(book.rows(), row => row.current)
assert.throws(() => open({entries: [...entries, entries[0]]}), /distinct ID/)
assert.throws(() => open({entries: [{id: 'x', kind: 'once', goal: 2}]}), /Invalid discovery/)
assert.throws(() => open({entries: [{id: 'x', kind: 'count', goal: -1}]}), /Invalid discovery/)
let book = open()
assert.equal(book.persistent, true)
assert.equal(book.next(), null)
assert.equal(book.record('unknown'), false)
assert.equal(book.record('lamp'), false)
assert.equal(book.record('lamp', ' '), false)
assert.equal(writes, 0)
assert.equal(book.record('lamp', 'port'), false)
assert.equal(book.record('lamp', 'port'), false)
assert.equal(book.record('bell'), false)
assert.equal(writes, 2)
assert.deepEqual(counts(book), [0, 1, 1])
assert.equal(book.next(), null)
assert.deepEqual(counts(open({key: 'other'})), [0, 0, 0])
assert.ok(!values.get(key).includes('夜航'), 'Text belongs to the scene')

book = open()
assert.deepEqual(counts(book), [0, 1, 1])
assert.equal(book.record('lamp', 'port'), false, 'Remember object IDs after reload')
assert.equal(book.record('lamp', 'pier'), false)
assert.equal(book.record('bell'), true)
assert.equal(book.record('bridge'), true)
assert.equal(book.record('lamp', 'cape'), true)
assert.equal(book.record('lamp', 'bay'), false)
assert.equal(book.record('bell'), false)
assert.equal(book.record('bridge'), false)
assert.equal(writes, 6)
assert.deepEqual(counts(book), [1, 2, 3], 'Rows stay in definition order')
assert.ok(book.rows().every(row => row.done))
book.rows()[0].current = 0
assert.equal(book.rows()[0].current, 1)
assert.equal(book.next().id, 'bell')
const note = book.next()
assert.deepEqual({...note}, {...entries[0], kind: 'once', goal: 1, current: 1, done: true})
assert.equal(book.next().id, 'lamp')
assert.equal(book.next(), null)
book = open({entries: [entries[2], {...entries[0], title: 'New'}, entries[1]]})
assert.deepEqual(counts(book), [3, 1, 2], 'Lookup uses stable IDs')
assert.equal(book.rows()[1].title, 'New')
assert.equal(book.record('bridge'), false)
assert.equal(book.next(), null, 'Silent restore')
assert.equal(writes, 6)

for (const bad of ['{', 'null', '{"version":2,"progress":[]}']) {
  values.set('bad', bad)
  const fresh = open({key: 'bad'})
  assert.equal(fresh.persistent, false)
  assert.equal(fresh.record('bridge'), true)
  assert.equal(values.get('bad'), bad)
}
values.set('partial', JSON.stringify({version: 1, progress: [
  null, {id: 'bridge', kind: 'once', goal: 1, value: 1},
  {id: 'bell', kind: 'count', goal: 2, value: 15},
  {id: 'bell', kind: 'count', goal: 1, value: 1},
  {id: 'lamp', kind: 'unique', goal: 3, value: ['a', 'b', 'a']}
]}))
assert.deepEqual(counts(open({key: 'partial'})), [1, 0, 2])
for (const storage of [
  null,
  {getItem() { throw Error('Blocked') }},
  {getItem: () => null, setItem() { throw Error('Quota') }}
]) {
  const memory = open({storage})
  assert.equal(memory.record('bridge'), true)
  assert.equal(memory.persistent, false)
  assert.equal(memory.record('bridge'), false)
  assert.equal(memory.next().id, 'bridge')
  assert.equal(memory.next(), null)
}
Object.defineProperty(context, 'localStorage', {get() { throw Error('Security') }})
assert.equal(open().persistent, false)
assert.deepEqual(counts(open({storage: disk})), [1, 2, 3])
console.log('Discovery book checks passed')
