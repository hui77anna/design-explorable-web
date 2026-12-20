// Deterministic clock. No browser, sleep, package install or network needed.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const queue = new Map()
let now = 0, serial = 0
const context = {
  performance: {now: () => now},
  setTimeout(callback, delay) {
    queue.set(++serial, {callback, due: now + delay})
    return serial
  },
  clearTimeout: id => queue.delete(id)
}
function advance(ms) {
  now += ms
  for (const [id, job] of queue) {
    if (job.due > now) continue
    queue.delete(id)
    job.callback()
  }
}
vm.runInNewContext(fs.readFileSync(require.resolve('../assets/word-pop.js'), 'utf8'), context)
const d = context.createWordTriggers()
assert.equal(d.tap('boat'), false)
advance(850)
assert.equal(d.tap('boat'), false)
advance(850)
assert.equal(d.tap('boat'), true, 'Inclusive gap boundary')
assert.equal(d.tap('boat'), false)
assert.equal(d.tap('other'), false)
assert.equal(d.tap('boat'), false, 'Taps on other objects break the sequence')
advance(851)
assert.equal(d.tap('boat'), false)
assert.equal(d.tap('boat'), false, 'The old sequence expired')
d.turn(.1)
assert.equal(d.tap('boat'), false, 'Moving resets the combo')
d.resetView()
let shown = 0
function show() { shown++; return true }
d.turn(Math.PI * 1.9)
d.turn(-Math.PI)
d.release(show)
advance(400)
assert.equal(shown, 0, 'Reverse movement subtracts from the net angle')
d.turn(Math.PI * 1.2)
d.release(show)
advance(364)
assert.equal(shown, 0)
d.interrupt()
advance(30)
assert.equal(shown, 0, 'Interrupted timer does not fire')
d.release(() => false)
advance(365)
d.release(show)
advance(365)
assert.equal(shown, 1, 'A hidden message can be tried again')
d.resetView()
d.turn(8)
d.release(show)
advance(400)
assert.equal(shown, 1, 'Resetting the view keeps discoveries')
const another = context.createWordTriggers({count:2, gapMs:100, settleMs:200})
assert(!another.tap('bell'))
advance(100)
assert(another.tap('bell'))
another.turn(-Math.PI * 2)
another.release(show)
another.resetView()
another.release(show)
advance(200)
assert.equal(shown, 1, 'Reset cancels pending rewards and clears the angle')
another.turn(-Math.PI * 2)
another.release(show)
advance(200)
assert.equal(shown, 2, 'One manual turn in either direction counts')
assert.equal(queue.size, 0)
console.log('Discovery checks passed')
