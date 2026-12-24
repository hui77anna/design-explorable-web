// Wind Isle has one sailing gesture. Orbit while held, latch a world
// bearing on release, then let the rudder turn under the chosen view.
function islandOpening() {
  return {yaw: .14, pitch: .69, zoom: 1.065}
}

function islandCourseOptions() {
  return {
    followHeading: false,
    // Carry speed through a gentle turn. Pivot before accelerating away
    // from a destination behind the hull.
    turnPower: facing => facing,
    turnLimit: state => 1 + .34 * Math.max(0, Math.min(1, 1 - Math.abs(state.speed) / 5))
  }
}

function sailingNow() {
  return !!on || Math.abs(Ot.speed) > .2 || !!s0(Dn,Ts === null ? null : Gi).thrust
}

function islandCamera(orbit) {
  const frame = createTravelFrame(orbit, {homePitch: Pg, elevation: () => Sl(Ot.x, Ot.z)})
  let phase = 'idle', align = false, pair = false, tail = false, right = null

  function changed(next) {
    phase = next
    if (next === 'ready') {
      // Drag takes over from tap navigation on release. A pinch or a
      // cancelled drag must leave the route intact.
      align = sailingNow()
      if (on) { on = null; Ce.visible = false }
    } else align = next === 'turn'
    showCourseCue(next, align)
  }
  const helm = withViewCourse(Ig(orbit, frame.elevation), orbit,
    {...islandCourseOptions(), frame, onPhase:changed})

  function down(e) {
    const {pointerId:id, clientX:x, clientY:y, timeStamp:t, pointerType:kind} = e
    if (ee === 'flight') return orbit.down(id,x,y,t,kind)
    const another = orbit.held
    if (!helm.down(id,x,y,t,kind)) return false
    if (e.button === 2) right = id
    pair = another
    tail = false
    return true
  }
  function move(id,x,y,t) {
    if (ee === 'flight') return orbit.move(id,x,y,t)
    if (!pair) return helm.move(id,x,y,t)
    // A pinch only changes distance. Ignore the remaining finger until
    // it lifts so a two-finger release cannot start a turn or a tap.
    if (tail) return 'pinch'
    const {yaw,pitch} = orbit.target
    const action = helm.move(id,x,y,t)
    orbit.target.yaw = yaw
    orbit.target.pitch = pitch
    return action
  }
  function up(id,t) {
    if (ee === 'flight') return orbit.up(id,t)
    const action = helm.up(id,t)
    if (pair) {
      pair = orbit.held
      tail = pair
      right = null
      return 'pinch'
    }
    if (right === id) { right = null; return 'orbit' }
    return action
  }
  function clearPointers() {
    pair = tail = false
    right = null
  }
  return Object.assign(Object.create(helm), {
    down, move, up,
    cancelGesture() { clearPointers(); helm.cancelGesture() },
    cancel(reset) { clearPointers(); helm.clear(); helm.cancel(reset) },
    center(h) { clearPointers(); helm.center(h) },
    resolve(state, input) {
      if (input.pilot && phase === 'drag') return {...input, turn:0}
      return helm.resolve(state, align && !input.thrust ? {...input, align:true} : input)
    }
  })
}

let courseTimeout
function showCourseCue(phase, underway) {
  const cue = document.getElementById('courseCue')
  clearTimeout(courseTimeout)
  const aiming = phase === 'drag'
  const touch = document.body.classList.contains('touch')
  const moving = underway || sailingNow()
  const visible = aiming ? moving : phase === 'ready' && !moving
  cue.classList.toggle('show', visible)
  if (!visible) return
  cue.classList.toggle('aiming', aiming)
  cue.querySelector('span').textContent = aiming ? '松手转向' :
    touch ? '上推摇杆，朝这里开' : '按 W 朝这里开'
  if (!aiming) courseTimeout = setTimeout(() => cue.classList.remove('show'), 2400)
}

function refreshCourseHelp() {
  const touch = document.body.classList.contains('touch')
  const tip = '拖动海面环顾 · 松手转向'
  document.querySelector('#guide em').textContent = tip
  const move = touch ? '左手摇杆进退和转向，右手拖海面，双指缩放。' :
    '方向键或 WASD 航行，滚轮缩放，C 回到船尾，M 打开地图。'
  document.getElementById('world').setAttribute('aria-label',
    move + '拖动海面旋转视角，航行中松手转向，停船时选好方向再前进。')
  const rows = touch ? [
    ['航行', '摇杆上下进退，左右转向'], ['转向', '拖海面环顾，松手转向'],
    ['出发', '停船时选好方向，再上推摇杆'], ['缩放', '双指捏合或张开'],
    ['前往', '点海面或浮标'], ['跳伞', '点右侧降落伞']
  ] : [
    ['航行', 'W / S 进退 · A / D 转向'], ['视角', '拖海面旋转 · 滚轮缩放'],
    ['选方向', '航行中松手转向，停船时按 W 出发'], ['自动航行', '点海面或浮标'],
    ['加速 · 停船 · 跃浪', 'Shift · B · 空格'],
    ['地图 · 跳伞 · 船坞', 'M · K · G'], ['互动 · 回到船尾', 'Enter · C'],
    ['回到码头 · 退出', 'R · Esc']
  ]
  const controls = document.getElementById('controls')
  controls.replaceChildren(...rows.map(([title,description]) => {
    const row = document.createElement('div')
    const name = document.createElement('span')
    const action = document.createElement('b')
    name.textContent = title
    action.textContent = description
    row.append(name,action)
    return row
  }))
}
