// Run from any folder with Node. No DOM, rendering context or demo required.
import assert from 'node:assert/strict'
import '../assets/orbit.js'
import {createHelm, sailingPose, sailStep} from '../assets/helm.mjs'
import {
  courseFromView, courseVector, courseError, turnToCourse,
  createViewCourse, withViewCourse, createTravelFrame, createFocusPan, stickCourse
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

// Verify the camera independently of the steering test. A correct destination
// can still hide a regression that pulls a low view back to the default pitch.
let cameraRuns = 0
for (const hz of [20, 30, 60, 90, 120, 144, 240]) for (const reduced of [false, true]) {
  for (const mode of ['hold', 'view', 'look']) for (const moving of [false, true]) {
    for (const yaw of [0, -1.19]) for (const chosen of [.18, 1.33]) {
      const orbit = makeOrbit(.6, .75, reduced)
      const frame = createTravelFrame(orbit, {elevation:() => .09})
      const helm = withViewCourse(createHelm(orbit, frame.elevation), orbit, {frame, mode})
      const d = {heading:.6, speed:0}
      const driver = {d, step(dt, input) {
        d.heading = wrap(d.heading + input.turn * dt * 1.9)
        d.speed = input.brake ? 0 : input.thrust * 5
      }}
      function play(time, thrust = 1, turn = 0) {
        const step = 1 / hz, count = Math.ceil(120 / hz)
        for (let i = 0; i < Math.ceil(hz * time); i++) {
          helm.request(d.heading, !!(thrust || turn))
          for (let s = 0; s < count; s++) {
            sailStep(driver, helm, helm.resolve(d,{thrust,turn}), step/count, 0, reduced)
          }
          orbit.tick(step)
        }
      }
      if (moving) play(1)
      const view = wrap(orbit.pose.yaw + yaw)
      const initial = d.heading
      helm.down(1,590,320,0,'mouse')
      helm.move(1,590-yaw/.005,320+(chosen-orbit.target.pitch)/.005,120)
      play(.4,+moving)
      near(d.heading, initial)
      near(orbit.pose.pitch, chosen, .0001)
      helm.up(1,250)
      orbit.zoomTo(1.49)
      if (!moving) play(.3,0)
      play(3.5)
      near(orbit.pose.pitch, chosen, .0001)
      near(orbit.pose.zoom,1.49,.0002)
      near(wrap(d.heading-initial),mode === 'view' ? yaw : 0,.005)
      play(1.2,1,.74)
      play(1,-1)
      near(wrap(orbit.pose.yaw - (mode === 'hold' ? view : d.heading + PI)),0,.002)
      near(orbit.pose.pitch,chosen,.0001)
      helm.cancel()
      play(1)
      near(orbit.pose.pitch,chosen,.0001)
      const angle = d.heading
      helm.center(angle)
      play(3,1,.5)
      near(orbit.pose.pitch,sailingPose(0,.09).pitch,.001)
      near(orbit.pose.zoom,sailingPose(0).zoom,.0002)
      if (mode === 'hold') {
        near(wrap(orbit.pose.yaw - angle - PI),0,.001)
        helm.setMode('view')
        helm.selectView()
        play(3)
        near(wrap(d.heading-angle),0,.005)
      }
      cameraRuns++
    }
  }
}

for (const yaw of [0,.5,-1.3,PI-.04]) for (const pitch of [.18,.64,1.42]) {
  const orbit = makeOrbit(0,pitch)
  orbit.restore({...orbit.pose,yaw})
  const pan = createFocusPan(orbit)
  pan.resize(1000,500)
  pan.down(1,100,100,0)
  assert.equal(pan.move(1,102,101,22),null)
  assert.equal(pan.up(1,29),'tap')
  pan.down(1,100,110,30)
  assert.equal(pan.move(1,240,160,120),'pan')
  const {x,z} = pan.tick(.016,20,true)
  near(x*cos(yaw)-z*sin(yaw),-5.6)
  near((x*sin(yaw)+z*cos(yaw))*Math.max(.32,sin(pitch)),-2)
  pan.up(1,240)
  for(let i=0;i<120;i++)pan.tick(1/60,20,true)
  const offset = pan.tick(0,20,false)
  near(hypot(offset.x,offset.z),0,.004)
  near(orbit.pose.pitch,pitch)
  near(orbit.pose.yaw,yaw)
  pan.down(1,90,160,300,'touch')
  pan.down(2,190,160,310,'touch')
  assert.equal(pan.move(2,240,160,320),'pinch')
  assert.equal(pan.up(2,330),'pan')
  assert.equal(pan.up(1,340),'pan')
  near(orbit.target.zoom,sailingPose(0).zoom*1.5)
  near(orbit.target.yaw,yaw)
  near(orbit.target.pitch,pitch)
  pan.cancel(true)
  near(pan.tick(.01,20,false).x,0)
  assert.equal(stickCourse(orbit.pose,{x:.05,y:-.03},0),null)
  for(const [x,y] of [[0,-1],[1,0],[-1,0],[0,1],[-.5,.42],[.55,-.28]]) {
    const target=stickCourse(orbit.pose,{x,y},0)
    const v=courseVector(target,{forward:target.thrust})
    const u=v.x*cos(yaw)-v.z*sin(yaw), w=(v.x*sin(yaw)+v.z*cos(yaw))*sin(pitch)
    near(u*y-w*x,0)
    assert.ok(x*u+y*w>0)
  }
}
console.log('Framing OK:',cameraRuns,'pitch, zoom and yaw replays plus pan, pinch and screen-direction checks.')

// One gesture on the background, with a camera independent of the body.
// Use an initial side view so a false selection is immediately visible.
{
  const orbit = makeOrbit(0,.58)
  const helm = withViewCourse(createHelm(orbit),orbit,{
    followHeading:false, turnPower:cosine=>cosine
  })
  const d = {heading:1.45, speed:4}
  const robot = {d, step(dt,cmd) {
    d.heading = wrap(d.heading + cmd.turn*dt*2)
    d.speed = cmd.thrust*4
  }}
  const play = input => {
    const cmd = helm.resolve(d,input)
    sailStep(robot,helm,cmd,1/120,0,false)
    orbit.tick(1/120)
    return cmd
  }
  const drive = {thrust:1,turn:0}
  const coast = {thrust:0,turn:0,align:true}
  for (const [x,y] of [[590,320],[588,485]]) {
    helm.down(3,590,320,0)
    helm.move(3,474,320,24)
    helm.move(3,x,y,100)
    helm.up(3,200)
    for(let i=0;i<120;i++) play(drive)
    near(d.heading,1.45)
  }
  drag(helm,.65)
  const selected = courseFromView(orbit.target)
  const first = play(drive)
  near(first.thrust,cos(selected.heading-1.45))
  assert.ok(first.turn<0)
  for(let i=0;i<300;i++) near(play(coast).thrust,0)
  near(d.heading,selected.heading,.005)
  for(let i=0;i<100;i++) play({thrust:1,turn:.55})
  near(courseError(courseFromView(orbit.pose),selected),0,.001)
  assert.ok(abs(courseError(d,selected))>.5)
}
console.log('Release steering OK: side view, cancelled direction, power, coasting and manual override.')
