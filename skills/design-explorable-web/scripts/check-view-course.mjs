// Run from any folder with Node. No DOM, rendering context or demo required.
import assert from 'node:assert/strict'
import '../assets/orbit.js'
import {createHelm, sailingPose, sailStep} from '../assets/helm.mjs'
import {
  courseFromView, courseVector, courseError, turnToCourse,
  createViewCourse, withViewCourse
} from '../assets/view-course.mjs'

const {sin, cos, abs, PI, hypot} = Math
const near = (a, b, epsilon = 1e-7) => assert.ok(abs(a - b) <= epsilon, [a, b].join(' vs '))
const wrap = a => Math.atan2(sin(a), cos(a))
const length = v => hypot(v.x, v.y, v.z)
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z
const unit = {forward:1}

function makeOrbit(heading = PI - .08, pitch = .3, reduced = false) {
  const orbit = createExplorableOrbit({...sailingPose(heading), pitch, pitchLimits:[-1.48, 1.48], reduced})
  orbit.resize(1180, 640) // .005 radians per CSS pixel on both axes
  return orbit
}

function drag(control, yaw, pitch = 0, fling = false) {
  assert.ok(control.down(1, 590, 320, 0, 'touch'))
  assert.equal(control.move(1, 590 - yaw / .005, 320 + pitch / .005, 120), 'orbit')
  assert.equal(control.up(1, fling ? 124 : 220), 'orbit')
}

// Check handedness against the world axes, independent of the camera helpers.
const front = courseFromView({yaw:0, pitch:.7})
near(courseVector(front, unit).z, -1)
near(courseVector(front, {right:1}).x, 1)
near(courseVector(front, {forward:-1}).z, 1)
near(length(courseVector(front, {forward:.3, right:.4})), .5)
near(length(courseVector(front, {forward:1, right:1, up:1})), 1)
near(courseError({heading:PI - .02}, {heading:-PI + .02}), .04)

let runs = 0
for (const hz of [20, 30, 60, 90, 120, 144, 240]) {
  for (const reduced of [false, true]) {
    for (const spatial of [false, true]) {
      for (const moving of [false, true]) {
        for (const angle of [-PI, -PI / 2, -.35, .35, PI / 2, PI]) {
          const dt = 1 / hz, yaw = PI - .08, pitch = angle < 0 ? -.56 : .48
          const orbit = makeOrbit(yaw, 0, reduced)
          const guide = createViewCourse(orbit, {spatial})
          drag(guide, angle, pitch)
          assert.equal(guide.phase, 'ready')
          if (!moving) {
            for (let frame = 0; frame < 2 * hz; frame++) {
              assert.equal(guide.sample(false), null)
              orbit.tick(dt)
            }
          }
          const target = guide.sample(true)
          near(wrap(target.heading - yaw - angle), 0)
          near(target.pitch, spatial ? -pitch : 0)
          // Once aiming, a moving chase camera cannot rewrite this bearing.
          orbit.rotate(.45, .12)
          orbit.tick(dt)
          assert.equal(guide.sample(true), target)
          const direction = courseVector(target, unit)
          const horizontal = spatial ? cos(pitch) : 1
          near(direction.x, sin(yaw + angle) * horizontal)
          near(direction.y, spatial ? -sin(pitch) : 0)
          near(direction.z, cos(yaw + angle) * horizontal)
          near(dot(direction, courseVector(target, {right:1})), 0)
          near(dot(direction, courseVector(target, {up:1})), 0)
          near(dot(direction, courseVector(target, {forward:-1})), -1)
          let body = {heading:yaw, pitch:0}
          for (let step = 0; step < hz * 2; step++) {
            const next = turnToCourse(body, target, dt, 2, 1)
            const turn = wrap(next.heading - body.heading)
            assert.ok(turn * angle >= -1e-8 && abs(turn) <= 2 * dt + 1e-8)
            assert.ok(abs(next.pitch - body.pitch) <= dt + 1e-8)
            body = next
          }
          near(dot(courseVector(body, unit), direction), 1)
          guide.clear()
          assert.equal(guide.sample(true), null)
          runs++
        }
      }
    }
  }
}

for (const spatial of [false, true]) {
  const orbit = makeOrbit(0, 0)
  const guide = createViewCourse(orbit, {spatial})
  drag(guide, 0, -.6)
  const aim = guide.sample(true)
  if (spatial) near(courseVector(aim, unit).y, sin(.6))
  else assert.equal(aim, null)
}
{
  const orbit = makeOrbit()
  const guide = createViewCourse(orbit)
  guide.down(1, 50, 50, 0)
  guide.move(1, 51, 51, 20)
  assert.equal(guide.up(1, 40), 'tap')
  assert.equal(guide.sample(true), null)
  guide.down(1, 50, 50, 60, 'touch')
  guide.move(1, 130, 50, 80)
  assert.equal(guide.sample(true), null)
  guide.down(2, 190, 50, 100, 'touch')
  guide.move(2, 240, 80, 120)
  guide.up(2, 125)
  guide.move(1, 300, 50, 145)
  guide.up(1, 155)
  assert.ok(orbit.target.zoom > 1)
  assert.equal(guide.sample(true), null)
  orbit.wheel(30, 0)
  assert.equal(guide.sample(true), null)
  drag(guide, 1, 0, true)
  guide.sample(false)
  for (let i = 0; i < 12; i++) orbit.tick(1 / 60)
  const visible = courseFromView(orbit.pose)
  near(courseError(visible, guide.sample(true)), 0)
  guide.cancel(true)
  assert.equal(guide.sample(true), null)
  drag(guide, -1.3)
  guide.cancelGesture()
  assert.equal(guide.sample(true), null)
}

// A differential-drive robot can pivot. Approach an actual world landmark
// from both sides with throttle already held and with a later departure.
for (const mode of ['view', 'look', 'hold']) for (const active of [false, true]) {
  const orbit = makeOrbit(0)
  const helm = withViewCourse(createHelm(orbit), orbit, {mode})
  const d = {heading:0, x:0, z:0, speed:0}
  const robot = {d, step(dt, cmd) {
    d.heading = wrap(d.heading + cmd.turn * dt * 2.4)
    d.speed = cmd.brake ? 0 : cmd.thrust * 3
    d.x += d.speed * sin(d.heading) * dt
    d.z += d.speed * cos(d.heading) * dt
  }}
  const frame = thrust => {
    const raw = {thrust, turn:0}
    helm.request(d.heading, !!thrust)
    sailStep(robot, helm, helm.resolve(d, raw), 1 / 120, 0, false)
    orbit.tick(1 / 120)
  }
  const sign = active ? -1 : 1
  helm.down(1, 590, 320, 0, 'mouse')
  helm.move(1, 590 - sign * PI * 100, 320, 100)
  for (let i = 0; i < 60; i++) frame(+active)
  near(d.heading, 0)
  helm.up(1, 240)
  if (!active) for (let i = 0; i < 120; i++) frame(0)
  const before = hypot(12 * sign - d.x, d.z)
  for (let i = 0; i < 360; i++) frame(1)
  if (mode === 'view') {
    near(d.heading, sign * PI / 2, .005)
    assert.ok(hypot(12 * sign - d.x, d.z) < before - 5)
    drag(helm, -.9)
    frame(1)
    for (const override of [{turn:1}, {brake:true}, {pilot:true}]) {
      drag(helm, .8)
      const raw = {thrust:1, turn:0, ...override}
      assert.equal(helm.resolve(d, raw), raw)
      const resume = {thrust:1, turn:0}
      assert.equal(helm.resolve(d, resume), resume)
    }
  } else {
    near(d.heading, 0)
    near(d.x, 0)
    near(wrap(orbit.pose.yaw + PI), mode === 'look' ? 0 : sign * PI / 2, .002)
  }
}
console.log('View course OK:', runs, 'ground and spatial cases, plus gestures, overrides and robot travel.')
