'use strict'
const assert = require('node:assert/strict')
const T = require('../assets/world/three.min.js')
require('../assets/scene-mark.js')

// Use Three's real hierarchy and resources with a deterministic text measuring surface.
const draws = []
global.document = {createElement(type) {
  assert.equal(type, 'canvas')
  const ctx = {
    measureText(line) {
      return {actualBoundingBoxLeft: 2, actualBoundingBoxRight: Array.from(line).length * 80,
              actualBoundingBoxAscent: 85, actualBoundingBoxDescent: 19}
    },
    scale() {},
    fillText(line, x, y) { draws.push({line, x, y}) }
  }
  return {getContext: () => ctx}
}}

const lid = new T.Group()
const place = options => createSceneMark(T, lid, {width: 2, height: 1, ...options})
assert.equal(createSceneMark(T, lid, null), null)
assert.equal(place({}), null)
assert.equal(place({text: ' '}), null)
assert.throws(() => place({text: 'a', image: {width: 1, height: 1}}))
assert.throws(() => place({image: {naturalWidth: 0, naturalHeight: 0}}))
assert.equal(lid.children.length, 0)

const name = place({text: '雾松 · aB\n0042', position: [0, 1, 0]})
assert.deepEqual(draws.map(m => m.line), ['雾松 · aB', '0042'])
assert.ok(draws[1].y > draws[0].y)
assert.ok(name.mesh.visible && name.mesh.material.depthTest)
assert.equal(name.mesh.material.side, T.FrontSide)
const surface = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial())
surface.position.set(0, 1, -.01)
lid.add(surface)
lid.updateMatrixWorld(true)
const pointer = new T.Raycaster(new T.Vector3(0, 1, 2), new T.Vector3(0, 0, -1))
const hits = pointer.intersectObject(lid, true)
assert.ok(hits.length > 0 && hits.every(hit => hit.object === surface))
lid.remove(surface)
lid.rotation.x = Math.PI / 2
assert.ok(name.mesh.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(0, 0, 1)) < 1e-6)
name.dispose()

const code = place({text: 0, when: (s, shown) => s.open && s.range <= (shown ? 4 : 3)})
assert.equal(draws.at(-1).line, '0')
assert.equal(code.mesh.visible, false)
const states = [[false, 1], [true, 3.5], [true, 2], [true, 3.5], [true, 5], [true, 1], [false, 1]]
assert.deepEqual(states.map(([open, range]) => code.update({open, range})),
                 [false, false, true, true, false, true, false])
code.dispose()

const image = {width: 300, height: 100}
const logo = place({image, unlit: true})
assert.equal(logo.mesh.material.map.image, image)
assert.equal(logo.mesh.geometry.parameters.width, 2)
assert.ok(Math.abs(logo.mesh.geometry.parameters.height - 2 / 3) < 1e-6)
assert.equal(draws.length, 3)
let disposed = 0
for (const part of [logo.mesh.geometry, logo.mesh.material, logo.mesh.material.map])
  part.addEventListener('dispose', () => disposed++)
logo.dispose()
logo.dispose()
assert.equal(disposed, 3)
assert.equal(logo.update({}), false)
assert.equal(lid.children.length, 0)
console.log('Scene marks passed')
