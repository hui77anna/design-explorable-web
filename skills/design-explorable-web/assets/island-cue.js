// Wind Isle uses a world-oriented camera, view-guided travel or a trailing
// camera. Keeping the gesture owner until release prevents a pan from picking
// a destination or steering when the pointer crosses the hull.
const islandCameraModes = ['hold', 'view', 'look']
const islandCameraLabels = ['自由镜头', '视角引航', '船尾跟随']
function islandCourseOptions() {
  return {
    mode: 'hold', onPhase: showCourseCue,
    turnLimit: state => 1 + .4 * Math.max(0, Math.min(1, 1 - Math.abs(state.speed) / 5))
  }
}

function islandOpening() {
  return {yaw: .14, pitch: .69, zoom: 1.065}
}

function islandCamera(orbit) {
  const frame = createTravelFrame(orbit, {homePitch: Pg, elevation: () => Sl(Ot.x, Ot.z)})
  const pan = createFocusPan(orbit)
  pan.resize(innerWidth,innerHeight)
  const helm = withViewCourse(Ig(orbit, frame.elevation), orbit, {...islandCourseOptions(), frame})
  const gestures = new Map()
  let driving = false, stickAim = null
  // Project the visible hull and sail at the current pitch and zoom. A ray
  // hitting the sea misses the top of the mast at low viewing angles.
  function onBoat(x, y, touch) {
    const p = ae(Ot.x, Ot.y || 0, Ot.z)
    const pad = touch ? 14 : 6
    const project = (side, height, length) => {
      const c = Math.cos(Ot.heading), s = Math.sin(Ot.heading)
      p.set(Ot.x + side*c + length*s, (Ot.y || 0) + height, Ot.z - side*s + length*c).project(Ke)
      return [(1+p.x)*we*.5, (1-p.y)*ge*.5]
    }
    const points = []
    for (const side of [-1, 1]) {
      points.push(project(side,.35,-1.9), project(side,.8,1.35))
    }
    points.push(project(0,.8,2.45), project(0,5.4,.28))
    const xs = points.map(a => a[0]), ys = points.map(a => a[1])
    return x >= Math.min(...xs)-pad && x <= Math.max(...xs)+pad &&
      y >= Math.min(...ys)-pad && y <= Math.max(...ys)+pad
  }
  function down(e, pin) {
    const {pointerId:id, clientX:x, clientY:y, timeStamp:t, pointerType:kind} = e
    const right = e.button === 2
    if (ee === 'flight') return orbit.down(id,x,y,t,kind)
    if (!helm.down(id,x,y,t,kind)) return false
    if (ee !== 'drive' || Wi.camera !== 0) return true
    if (gestures.size) {
      // A second scene finger owns pan + pinch, never the joystick.
      const first = gestures.values().next().value
      if (!pan.owns(first.id)) pan.down(first.id,first.x,first.y,t,first.kind)
      pan.down(id,x,y,t,kind)
    } else if (!right && (pin || !onBoat(x,y,kind === 'touch'))) {
      pan.down(id,x,y,t,kind)
    }
    gestures.set(id,{id,x,y,kind,right})
    return true
  }
  function move(id,x,y,t) {
    if (ee === 'flight') return orbit.move(id,x,y,t)
    const g = gestures.get(id)
    if (g) { g.x = x; g.y = y }
    if (pan.owns(id)) return pan.move(id,x,y,t)
    const action = helm.move(id,x,y,t)
    if (g && action) pan.recenter()
    return action
  }
  function up(id,t) {
    if (ee === 'flight') return orbit.up(id,t)
    const right = gestures.get(id)?.right
    gestures.delete(id)
    const action = pan.up(id,t)
    const result = helm.up(id,t)
    if (right) return 'orbit'
    return action || result
  }
  function cancelGesture() {
    gestures.clear()
    pan.cancel()
    helm.cancelGesture()
  }
  function cancel(reset) {
    gestures.clear()
    pan.cancel(reset)
    driving = false
    stickAim = null
    helm.cancel(reset)
  }
  function focus(point,dt,span) {
    const offset = pan.tick(dt,span,driving)
    point.x += offset.x
    point.z += offset.z
    return point
  }
  function setMode(mode) {
    cancelGesture()
    pan.recenter()
    frame.select()
    stickAim = null
    helm.setMode(mode)
    if (mode === 'view') helm.selectView()
  }
  return Object.assign(Object.create(helm), {
    down, move, up, cancel, cancelGesture, focus, setMode,
    resize:(w,h) => pan.resize(w,h),
    pointStick(stick) {
      stickAim = stick && Wi.camera === 0 && ee === 'drive'
        ? stickCourse(orbit.pose, stick, Ot.heading) : null
    },
    resolve(state, input) {
      if (stickAim && !input.brake && !input.pilot) {
        return helm.steerTo(state, {...input, thrust:stickAim.thrust, turn:0}, stickAim)
      }
      return helm.resolve(state, input)
    },
    center(h) { gestures.clear(); pan.recenter(); helm.center(h) },
    request(h,active) { driving = !!active; helm.request(h,active) }
  })
}

let courseTimeout, updateModeButtons
function showCourseCue(phase) {
  const cue = document.getElementById('courseCue')
  clearTimeout(courseTimeout)
  const visible = phase === 'ready' || phase === 'mode'
  cue.classList.toggle('show', visible)
  if (!visible) return
  const touch = document.body.classList.contains('touch')
  cue.classList.toggle('mode', phase === 'mode')
  cue.querySelector('span').textContent = phase === 'mode' ? cameraTip(touch) :
    touch ? '上推摇杆，朝这里开' : '按 W 朝这里开'
  courseTimeout = setTimeout(() => cue.classList.remove('show'), 2500)
}
function cameraTip(touch) {
  if (Wi.camera === 0) return touch ? '拖海面平移 · 拖船旋转' : '拖海面平移 · 拖帆船旋转'
  if (Wi.camera === 1) return touch ? '拖动选方向 · 上推摇杆' : '拖动选方向 · W 前进'
  return touch ? '拖动环顾 · 松手跟船' : '拖动环顾 · 松手跟船 · C 回正'
}
function refreshCourseHelp() {
  const touch = document.body.classList.contains('touch')
  const tip = cameraTip(touch)
  const key = document.getElementById('cameraMode')
  const label = islandCameraLabels[Wi.camera]
  const next = islandCameraLabels[(Wi.camera+1) % islandCameraLabels.length]
  key.querySelector('span').textContent = label
  key.setAttribute('aria-label', label + '，切换为' + next)
  key.title = '切换为' + next + '  V'
  key.dataset.mode = islandCameraModes[Wi.camera]
  document.querySelector('#guide em').textContent = tip
  const detail = Wi.camera === 0 && !touch ? '右键拖动也可旋转和调整高低。' : ''
  const drive = Wi.camera === 0 ? '往想去的方向推摇杆' : '摇杆上下进退，左右转向'
  const move = touch ? drive + '，双指缩放，右下角切换镜头。' :
    '方向键或 WASD 航行，滚轮缩放，V 切换镜头，C 回到船尾，M 打开地图。'
  document.getElementById('world').setAttribute('aria-label', label + '。' + tip + '。' + detail + move)
  const rows = touch ? [
    ['航行', drive], ['镜头', tip], ['缩放', '双指捏合或张开'],
    ['切换镜头', '点右下角的镜头名称'], ['前往', '点海面或浮标'], ['跳伞', '点右侧降落伞']
  ] : [
    ['航行', 'W / S 进退 · A / D 转向'], ['自动航行', '点海面或浮标'],
    ['加速 · 停船 · 跃浪', 'Shift · B · 空格'], ['视角', tip + ' · 滚轮缩放'],
    ['切换镜头', Wi.camera === 0 ? 'V · 右键拖动也可旋转' : 'V · 船坞 G'],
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
function selectCamera(index, announce = false) {
  if (Wi.camera !== index) {
    Wi.camera = index
    Li.setMode(islandCameraModes[index])
  }
  updateModeButtons?.()
  refreshCourseHelp()
  if (announce) {
    Bn()
    showCourseCue('mode')
    Te.focus({preventScroll:true})
  }
}
function nextCamera() {
  if (ee === 'drive' && !_e.open && !ln && !ir)
    selectCamera((Wi.camera+1) % islandCameraModes.length, true)
}
