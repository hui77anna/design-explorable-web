// Replay input against the shipped orbit and helm, with a small open-water
// rudder model. Testing actual shorelines, the HUD and hit targets needs WebGL.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'
import '../../skills/design-explorable-web/assets/orbit.js'
import {createHelm, helmInput, sailingPose, sailStep} from '../../skills/design-explorable-web/assets/helm.mjs'
import {withViewCourse} from '../../skills/design-explorable-web/assets/view-course.mjs'

const {sin, cos, abs, PI} = Math
const wrap = angle => Math.atan2(sin(angle), cos(angle))
const key = (...codes) => helmInput(new Set(codes))
const stick = (x, y) => helmInput(new Set(), {x, y})
const forward = key('KeyW')
const idle = key()
const initial = 3.11 // close to the ±π seam

function rig(hz = 60, reduced = false) {
  const orbit = createExplorableOrbit({...sailingPose(initial), reduced})
  orbit.resize(1180, 720)
  let phase = 'idle', now = 0
  const helm = withViewCourse(createHelm(orbit), orbit, {
    onPhase: value => { phase = value },
    turnLimit: state => 1 + .4 * Math.max(0, 1 - Math.abs(state.speed) / 5)
  })
  const d = {heading:initial, steer:0, speed:0, x:0, z:0}
  const driver = { d, step(dt, {turn, thrust, brake}) {
    const damping = !turn ? .019 : turn * d.steer < 0 ? .016 : .036
    d.steer += (turn - d.steer) * (reduced ? 1 : 1 - 2 ** (-dt / damping))
    d.heading = wrap(d.heading + 1.6 * d.steer * dt)
    d.speed += ((brake ? 0 : thrust * 9) - d.speed) * (1 - 2 ** (-dt / (brake ? .063 : .276)))
    d.x += d.speed * sin(d.heading) * dt
    d.z += d.speed * cos(d.heading) * dt
  }}
  function play(input, duration = 1 / hz) {
    const steps = Math.ceil(120 / hz)
    // Key and stick listeners request camera follow before the next frame.
    helm.request(d.heading, !!(input.thrust || input.turn || input.brake || input.pilot))
    for (let f = 0; f < Math.round(hz * duration); f++) {
      for (let i = 0; i < steps; i++) {
        sailStep(driver, helm, helm.resolve(d, input), 1 / hz / steps, now, reduced)
      }
      orbit.tick(1 / hz)
      now += 1 / hz
    }
  }
  function drag(angle, input = idle, fling = false, kind = 'mouse') {
    helm.down(1, 590, 300, now * 1000, kind)
    for (let i = 1; i <= 12; i++) {
      helm.move(1, 590 - angle / .005 * i / 12, 300, now * 1000)
      play(input)
    }
    helm.up(1, now * 1000 + (fling ? 0 : 90))
  }
  return {d, orbit, helm, play, drag, view:() => wrap(orbit.pose.yaw + PI), phase:() => phase}
}

let runs = 0
for (const hz of [20, 30, 60, 90, 120, 144, 240]) {
  for (const reduced of [true, false]) {
    for (const angle of [PI / 2, -PI / 2, PI, -PI, 2.9, -2.9, .35, -.35]) {
      for (const input of [forward, key('ArrowUp'), stick(0, -1), key('KeyS'), stick(0, 1)]) {
        for (const moving of [true, false]) {
          const r = rig(hz, reduced)
          const {d, orbit, play, drag, view, phase} = r
          const target = wrap(initial + angle)
          if (moving) play(input, .6)
          drag(angle, moving ? input : idle, false, moving ? 'touch' : 'mouse')
          assert.equal(phase(), 'ready')
          assert.equal(d.heading, initial)
          if (!moving) play(idle, 1.7)
          orbit.zoomTo(1.4)
          const {x, z} = d
          const before = abs(wrap(view() - target))
          play(input)
          assert.ok(wrap(d.heading - initial) * angle > 0, 'turn in the selected direction')
          assert.ok(abs(wrap(view() - target)) <= before + .0001, 'never move back toward the old stern')
          play(input, .28)
          assert.ok(abs(wrap(view() - target)) < .035, 'settle on the selected view')
          play(input, 2.5)
          const distance = (d.x - x) * sin(target) + (d.z - z) * cos(target)
          assert.ok(distance * input.thrust > 2, 'check displacement, not just camera pose')
          assert.ok(abs(wrap(d.heading - target)) < .005)
          assert.ok(abs(wrap(view() - d.heading)) < .001)
          assert.equal(orbit.target.zoom, 1.4)
          assert.equal(phase(), 'idle')
          runs++
        }
      }
    }
  }
}

for (const mode of ['look', 'hold']) {
  const r = rig()
  r.helm.setMode(mode)
  r.drag(1.8, forward)
  r.play(forward, 3.5)
  assert.equal(r.d.heading, initial)
  const gap = abs(wrap(r.view() - initial))
  assert.ok(mode === 'look' ? gap < .001 : gap > 1.7)
}
for (const input of [key('KeyD'), key('KeyA'), stick(.8, -.5),
                     {...idle, brake:true}, {...forward, pilot:true}]) {
  const r = rig()
  r.drag(-2.5)
  r.play(forward, .4)
  assert.equal(r.phase(), 'turn')
  assert.equal(r.helm.resolve(r.d, input), input)
  assert.equal(r.phase(), 'idle')
}
{
  const r = rig()
  r.drag(1.2, idle, true)
  r.play(idle, .25)
  const visible = r.view()
  r.play(forward, 2)
  assert.ok(abs(wrap(visible - r.d.heading)) < .005, 'capture visible bearing after a flick')
  r.drag(-2.1)
  r.play(forward, .3)
  r.play(idle, .4)
  const paused = r.d.heading
  r.play(idle, 1.5)
  assert.ok(abs(wrap(paused - r.d.heading)) < .001)
  r.drag(1.3)
  r.play(idle, .5)
  const revised = r.view()
  r.play(stick(.16, -1), .4)
  r.play(forward, 2)
  assert.ok(abs(wrap(revised - r.d.heading)) < .005)
}
{
  const r = rig()
  const {helm, orbit, play} = r
  helm.down(1, 100, 100, 0, 'touch')
  helm.move(1, 101, 200, 60)
  helm.up(1, 200)
  assert.equal(r.phase(), 'idle')
  helm.down(1, 100, 300, 250, 'touch')
  helm.down(2, 200, 300, 250, 'touch')
  helm.move(2, 380, 335, 350)
  helm.up(2, 400)
  helm.up(1, 410)
  assert.equal(r.phase(), 'idle')
  assert.ok(orbit.target.zoom > 1.5)
  helm.down(1, 100, 180, 600)
  assert.equal(helm.up(1, 625), 'tap')
  assert.equal(r.phase(), 'idle')
  play(forward, 2)
  assert.equal(r.d.heading, initial)
}
for (const exit of ['center', 'teleport', 'cancelGesture', 'resize']) {
  const r = rig()
  r.drag(1.5)
  r.play(idle, .6)
  const visible = r.view()
  if (exit === 'center') r.helm.center(initial)
  if (exit === 'cancelGesture') r.helm.cancelGesture()
  if (exit === 'teleport') {
    r.helm.cancel(true)
    r.d.heading = .75
    r.orbit.restore(sailingPose(.75))
  }
  if (exit === 'resize') {
    r.orbit.resize(390, 844)
    r.helm.cancel()
  }
  const expected = exit === 'resize' ? visible : r.d.heading
  r.play(forward, 2)
  assert.ok(abs(wrap(r.d.heading - expected)) < .005, exit)
}
console.log('Wind Isle steering OK:', runs, 'departures, plus overrides, pinch, flick, resize and reset.')

// Replay the actual scene adapter, its pointer routing and its boat physics.
// A generic helm test alone would also pass if the water still went to a pan.
const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const source = html.split('<script id="runtime">')[1].split('</script>')[0]
for (const stale of ['id="camMode"', 'id="cameraMode"', 'nextCamera(', 'n==="KeyV"', 'Wi.camera'])
  assert.ok(!html.includes(stale), stale)
assert.ok(source.includes('Li.down(e)') && source.includes('Li=islandCamera(Se)'))
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end,a)
  assert.ok(a >= 0 && b > a, start)
  return source.slice(a,b)
}
const runtime = new Script([
  section('(function(s){"use strict";let t=(r,o,a)=>', 'var F0='),
  section('function Rg(', 'var{sin:Ug'),
  section('var Se=createExplorableOrbit(', ',ra=ae()') + ';',
  section('function x6(', 'function _6(')
].join('\n'))

const flatWater = {heightAt:()=>0, clearWake(){}}
const hull = {root:{position:{set(){}}, rotation:{}}, body:{rotation:{set(){}}}}
function actual(hz = 60, touch = false, reduced = false, turn = .76) {
  const cue = {classList:{toggle(){},remove(){}}, querySelector:()=>({})}
  const env = {
    vt:sin, Nt:cos, oi:abs, Kn:(a,b,t)=>a+(b-a)*t, gs:wrap,
    Ht:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),
    xs:(a,b,h,t)=>h===0?b:b+(a-b)*2**(-t/h), Je:[], Or:()=>1e5, Sl:()=>0,
    ee:'drive', Ve:reduced, Iu:0, on:null, Cs:null, Bn(){},
    Ce:{visible:false,scale:{setScalar(){}}}, m0:{command:()=>({turn:.5,thrust:1})},
    Ts:touch?7:null, Gi:{x:0,y:0}, clearTimeout(){}, setTimeout(){},
    document:{getElementById:()=>cue, body:{classList:{contains:()=>touch}}}
  }
  runtime.runInNewContext(env)
  const {Se:orbit, Li:helm, Dn:keys} = env
  env.$e = env.Rg(hull,[],flatWater,null)
  const d = env.Ot = env.$e.d
  env.$e.park(0,0,initial)
  d.turn = turn
  orbit.resize(1180,720)
  const view = () => wrap(orbit.pose.yaw + PI)
  function power(on) {
    if (touch) env.Gi.y = on ? -1 : 0
    else if (on) keys.add('KeyW')
    else keys.delete('KeyW')
  }
  function play(time=1/hz) {
    const count = Math.ceil(120/hz)
    for (let f=0; f<Math.round(time*hz); f++) {
      for (let k=0;k<count;k++) env.x6(1/hz/count)
      orbit.tick(1/hz)
      env.Iu+=1/hz
    }
  }
  const down = (id,x=180,y=304) => helm.down({
    pointerId:id,clientX:x,clientY:y,timeStamp:env.Iu*1000,
    pointerType:touch?'touch':'mouse',button:0
  })
  const move = (id,x,y) => helm.move(id,x,y,env.Iu*1000)
  const up = id => helm.up(id,env.Iu*1000+92)
  return {env,d,orbit,helm,keys,play,power,view,down,move,up}
}

let releases = 0
for (const hz of [20,30,60,90,120,144,240]) for (const touch of [false,true]) {
  for (const reduced of [false,true]) for (const turn of [.76,1,1.36]) {
    for (const held of ['stopped','underway','coasting']) for (const dx of [-269,310]) {
      const r = actual(hz,touch,reduced,turn)
      const {d,orbit,play,power,view,down,move,up} = r
      const chosen = wrap(view()-dx*.005)
      power(held!=='stopped')
      play(.6)
      // Start well outside the hull at a non-stern angle.
      assert.ok(down(1,820,280))
      for (let i=1;i<=6;i++) {
        move(1,820+dx*i/6,280-130*i/6)
        play()
        assert.ok(abs(wrap(d.heading-initial))<1e-6,'the drag must preview only')
      }
      if (held==='coasting') power(false)
      assert.equal(up(1),'orbit')
      const before = [d.x,d.z]
      if (held==='stopped') {
        play(.65)
        assert.deepEqual([d.x,d.z],before)
        assert.equal(d.heading,initial)
        power(true)
      }
      play()
      assert.ok(abs(wrap(d.heading-initial))<.23,'no instant hull rotation')
      play(3)
      assert.ok(abs(wrap(d.heading-chosen))<.005,'align with selected bearing')
      assert.ok(abs(wrap(view()-chosen))<.001,'no orbit back to the old heading')
      assert.ok(abs(orbit.pose.pitch-.174)<.001,'keep low elevation')
      if (held==='coasting') assert.ok(abs(d.speed)<.02,'never add propulsion')
      else assert.ok((d.x-before[0])*sin(chosen)+(d.z-before[1])*cos(chosen)>5)
      releases++
    }
  }
}
{
  const {env,down,move,up,orbit,view,d,play,power} = actual(60,true)
  const start = view(), tilt = orbit.pose.pitch
  env.on = {}
  down(1); move(1,340,304)
  assert.ok(env.on)
  down(2,460,304); move(2,604,319); up(1); move(2,590,254)
  assert.equal(up(2),'pinch')
  assert.ok(env.on && orbit.target.zoom > 1.5)
  env.on = null
  power(true)
  play(.5)
  assert.ok(abs(orbit.pose.pitch-tilt)<.001 && abs(wrap(d.heading-initial))<.001)
  const yaw = view()
  down(1); move(1,181,435); up(1); play(.75)
  assert.ok(abs(wrap(d.heading-initial))<.001 && abs(wrap(view()-yaw))<.02)
  power(false)
  env.on = {}
  down(1); move(1,369,304); play(.12); up(1)
  assert.equal(env.on,null)
  play(3)
  assert.ok(abs(wrap(view()-d.heading))<.005 && abs(wrap(view()-start))>.2)
}
for (const override of ['KeyA','KeyD','KeyB','cancel','replace']) {
  const {helm,down,move,up,view,play,power,d,keys} = actual()
  power(true)
  play(.6)
  down(1); move(1,441,304)
  if (override==='cancel') {
    helm.cancelGesture()
    play(.7)
    assert.equal(d.heading,initial)
    continue
  }
  up(1); play(.1)
  if (override==='replace') {
    down(1); move(1,55,304); up(1)
    play(3)
    assert.ok(abs(wrap(d.heading-view()))<.005)
  } else {
    keys.add(override); play(.19); keys.delete(override)
    play(.5)
    const manual = d.heading
    play(1)
    assert.ok(abs(wrap(manual-d.heading))<.001 && abs(wrap(view()-d.heading))>.2)
  }
}
console.log('Wind Isle HTML OK:',releases,'water drags, plus steering, route takeover, pinch and cancellation.')
