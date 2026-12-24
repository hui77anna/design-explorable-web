// World is Y-up. Heading 0 points down +Z. Positive heading turns left.
// Orbit yaw points from the focus to the eye. A positive travel pitch climbs.
export function courseFromView(pose, spatial = false) {
  const yaw = pose.yaw + Math.PI
  return {
    heading: Math.atan2(Math.sin(yaw), Math.cos(yaw)),
    pitch: spatial ? -pose.pitch : 0
  }
}

// Convert normalized intent into world velocity at unit speed. Right and up
// are relative to the selected frame. Use separate world lift for an elevator.
export function courseVector({heading, pitch = 0}, {forward = 0, right = 0, up = 0}) {
  const s = Math.sin(heading), c = Math.cos(heading)
  const v = Math.sin(pitch), h = Math.cos(pitch)
  const scale = 1 / Math.max(1, Math.hypot(forward, right, up))
  const flat = forward * h - up * v
  return {
    x: (s * flat - c * right) * scale,
    y: (v * forward + h * up) * scale,
    z: (c * flat + s * right) * scale
  }
}

// Use a bounded turn for a kinematic subject. Dynamic bodies can use the
// signed error with their own rudder, torque or path controller instead.
export function courseError(current, target) {
  const d = target.heading - current.heading
  const delta = Math.atan2(Math.sin(d), Math.cos(d))
  return target.side && Math.PI - Math.abs(delta) < 1e-6 ? Math.sign(target.side) * Math.PI : delta
}

export function turnToCourse(current, target, dt, yawRate, pitchRate = yawRate) {
  const limit = (error, rate) => Math.sign(error) * Math.min(Math.abs(error), Math.max(0, rate * dt))
  const yaw = current.heading + limit(courseError(current, target), yawRate)
  const pitch = current.pitch ?? 0
  return {
    heading: Math.atan2(Math.sin(yaw), Math.cos(yaw)),
    pitch: pitch + limit((target.pitch ?? 0) - pitch, pitchRate)
  }
}

// Pointer input goes through this adapter once. Set controls to an existing
// chase controller when it already owns the orbit's down/move/up methods.
export function createViewCourse(orbit, {
  controls = orbit, spatial = false, onPhase = () => {},
  readView = courseFromView, threshold = .034, damping = 12
} = {}) {
  const baseDamping = orbit.config.damping
  let enabled = true, phase = 'idle', aim = null, fresh = false
  let single = false, yawTravel = 0, pitchTravel = 0, side = 0

  function setPhase(next) {
    if (next === phase) return
    phase = next
    onPhase(next)
  }

  function clear() {
    aim = null
    fresh = false
    if (phase !== 'idle') orbit.config.damping = baseDamping
    setPhase('idle')
  }

  function down(...args) {
    const first = !orbit.held
    if (!controls.down(...args)) return false
    single = first
    yawTravel = pitchTravel = 0
    if (!first && phase === 'drag') clear()
    return true
  }

  function move(...args) {
    const {yaw, pitch} = orbit.target
    const action = controls.move(...args)
    if (!enabled || !single || action !== 'orbit') return action
    // Accumulate only the gesture. Follow, recoil and terrain compensation
    // can change the pose between two pointer events.
    yawTravel += orbit.target.yaw - yaw
    pitchTravel += orbit.target.pitch - pitch
    const x = Math.abs(yawTravel), y = Math.abs(pitchTravel)
    if (spatial ? Math.hypot(x, y) > threshold : x > Math.max(threshold, y * .18)) {
      aim = null
      side = Math.sign(yawTravel)
      setPhase('drag')
    } else if (phase === 'drag') {
      // A correction back to the start or a mostly vertical inspection
      // must not commit an unrelated bearing from a side-on camera.
      clear()
    }
    return action
  }

  function up(...args) {
    const action = controls.up(...args)
    if (!orbit.held && phase === 'drag') {
      fresh = true
      setPhase('ready')
      settle()
    }
    return action
  }

  function settle() {
    if (phase === 'ready') orbit.config.damping = Math.max(baseDamping, damping)
  }

  // Call once per simulation step, including at rest. A held throttle can
  // arrive before the last drag has painted. A later departure uses the
  // horizon actually visible after any coast. Latch it once in world space.
  function sample(moving) {
    if (phase === 'idle' || orbit.held || phase === 'drag') return null
    if (!moving) {
      fresh = false
      setPhase('ready')
      settle()
      return null
    }
    if (!aim) {
      const pose = fresh ? orbit.target : orbit.pose
      aim = {...readView(pose, spatial), side}
      orbit.cancel()
      orbit.target.yaw = pose.yaw
      if (spatial) orbit.target.pitch = pose.pitch
    }
    setPhase('turn')
    return aim
  }

  function cancelGesture() {
    clear()
    if (controls.cancelGesture) controls.cancelGesture()
    else orbit.cancel()
  }

  function cancel(reset = false) {
    // A resize may retain a visible, uncommitted view. Teleports, respawns
    // and changes of input owner must discard the old course.
    const retain = !reset && !orbit.held && phase === 'ready'
    if (retain) {
      aim = null
      fresh = false
    } else clear()
    controls.cancel(reset)
  }

  return {
    down, move, up, sample, clear, settle, cancelGesture, cancel,
    selectView() {
      if (!enabled || orbit.held) return
      aim = null
      fresh = false
      side = 0
      setPhase('ready')
      settle()
    },
    setEnabled(value) { clear(); enabled = !!value },
    get phase() { return phase }
  }
}

// A ground-plane stick expressed in screen coordinates. Capture this on
// stick input, not every rendered frame. Camera motion cannot steer it.
export function stickCourse(pose, {x,y}, heading, {deadZone = .135, reverseCone = Math.PI / 4} = {}) {
  const distance = Math.hypot(x,y)
  if (distance <= deadZone) return null
  const right = x * Math.max(.16, Math.abs(Math.sin(pose.pitch)))
  const yaw = pose.yaw + Math.PI + Math.atan2(-right,-y)
  const backwards = Math.abs(courseError({heading}, {heading:yaw})) > Math.PI - reverseCone
  const aim = yaw + (backwards ? Math.PI : 0)
  const amount = Math.min(1, (distance - deadZone) / (1 - deadZone))
  return {heading:Math.atan2(Math.sin(aim), Math.cos(aim)), thrust:backwards ? -amount : amount}
}

// The follow controller adds elevation() to its home pitch. Keep any chosen
// pitch on that same axis, independently of steering and speed. Sample the
// orbit target before follow takes over, including the end of a vertical flick.
export function createTravelFrame(orbit, {homePitch = .902, elevation = () => 0} = {}) {
  let chosen = null
  return {
    elevation: () => chosen === null ? elevation() : chosen - homePitch,
    select() { chosen = orbit.target.pitch },
    sample() { if (chosen !== null) chosen = orbit.target.pitch },
    reset() { chosen = null }
  }
}

// Drag the scenery under a stationary viewing direction. The focus offset
// lives in fractions of the viewport, independent of pixel density. Convert
// it to the ground plane using the actual camera span, yaw and elevation.
export function createFocusPan(orbit) {
  const points = new Map()
  const offset = {x:0, z:0}
  let width = 1, height = 1, x = 0, y = 0, vx = 0, vy = 0
  let moved = false, last = 0, age = 0, returning = false
  const limit = (v, min, max) => Math.max(min, Math.min(max, v))

  function cancel(reset = false) {
    points.clear()
    moved = false
    vx = vy = 0
    if (reset) { x = y = 0; returning = false }
  }
  function down(id, px, py, time, kind = 'mouse') {
    if (points.size === 2 || points.has(id)) return false
    points.set(id, {x:px, y:py, threshold:kind === 'touch' ? 9 : 5})
    moved = points.size === 2
    vx = vy = 0
    last = time
    return true
  }
  function shift(dx, dy) {
    x = limit(x + dx, -.36, .36)
    y = limit(y + dy, -.35, .245)
  }
  function move(id, px, py, time) {
    const p = points.get(id)
    if (!p) return null
    const dx = px - p.x, dy = py - p.y
    if (!moved && Math.hypot(dx, dy) < p.threshold) return null
    moved = true
    const n = points.size
    if (n === 2) {
      const [a,b] = points.values()
      const other = p === a ? b : a
      const length = (u,v) => Math.max(20, Math.hypot(u - other.x, v - other.y))
      orbit.zoomTo(orbit.target.zoom * length(px, py) / length(p.x, p.y))
    }
    const u = dx / width / n, v = dy / height / n
    shift(u, v)
    const dt = Math.max(.008, (time - last) * .001)
    vx = n === 2 ? 0 : limit(u / dt, -1.2, 1.2)
    vy = n === 2 ? 0 : limit(v / dt, -1.2, 1.2)
    p.x = px; p.y = py; last = time
    return n === 2 ? 'pinch' : 'pan'
  }
  function up(id, time) {
    if (!points.delete(id)) return null
    if (points.size || time - last > 70 || !orbit.config.inertia) vx = vy = 0
    if (!points.size && moved) { age = 0; returning = false }
    return moved ? 'pan' : 'tap'
  }
  function tick(seconds, span, moving) {
    const dt = limit(seconds, 0, .05)
    if (!points.size && dt > 0) {
      age += dt
      if (orbit.config.reduced) vx = vy = 0
      const decay = Math.exp(-15 * dt)
      shift(vx * (1 - decay) / 15, vy * (1 - decay) / 15)
      vx *= decay; vy *= decay
      if (moving) returning = true
      if (returning || (age > .6 && !orbit.config.reduced)) {
        // Return promptly on steering, gently at rest. Use elapsed seconds.
        const k = returning ? (orbit.config.reduced ? 0 : 2 ** (-dt / .145))
          : 1 / (1 + Math.hypot(x,y) * dt * 1.8)
        x *= k; y *= k
        if (Math.hypot(x,y) < .0001 && Math.abs(vx) + Math.abs(vy) < .001) x = y = 0
      }
    }
    const {yaw, pitch} = orbit.pose
    const u = -span * x * width / height
    const v = -span * y / Math.max(.32, Math.sin(pitch))
    offset.x = u * Math.cos(yaw) + v * Math.sin(yaw)
    offset.z = v * Math.cos(yaw) - u * Math.sin(yaw)
    return offset
  }
  return {down, move, up, cancel, tick, owns:id => points.has(id),
    resize(w,h) { width = Math.max(1,w); height = Math.max(1,h); cancel() },
    recenter() { cancel(); returning = true }}
}


// Optional steering adapter for bodies with a signed throttle, a turn axis
// and an existing damped follow controller. All contacts stay in driver.step.
export function withViewCourse(helm, orbit, {
  onPhase, readView, threshold, damping, turnGain = 6.8, counterSteer = .55,
  turnLimit = () => 1, stickTolerance = .12, mode = 'view', frame,
  followHeading = true, turnPower = null
} = {}) {
  const guide = createViewCourse(orbit, {controls: helm, onPhase, readView, threshold, damping})

  let worldView = false, centerHeading = 0
  function setMode(value) {
    if (!['view', 'look', 'hold'].includes(value)) throw new RangeError('Unknown camera mode')
    guide.setEnabled(value === 'view')
    worldView = value === 'hold' || (value === 'view' && !followHeading)
    helm.setKeep(worldView)
  }
  setMode(mode)

  function resolve(state, input) {
    if (guide.phase === 'idle') return input
    const manual = Math.abs(input.turn) > (input.thrust ? stickTolerance : 0)
    if (input.pilot || input.brake || manual) {
      guide.clear()
      return input
    }
    // A coasting body can finish a selected turn without adding thrust.
    // The caller owns that decision and clears it on interruption.
    const target = guide.sample(input.thrust || input.align)
    return target ? steerTo(state, input, target) : input
  }

  function steerTo(state, input, target) {
    const delta = courseError(state, target), steer = state.steer ?? 0
    if (Math.abs(delta) < .0035 && Math.abs(steer) < .04) {
      guide.clear()
      return input
    }
    // A pivot-capable body should slow before turning across its old path.
    // Restore power smoothly as it aligns, including in reverse.
    const facing = Math.cos(delta)
    const power = Math.max(0, Math.min(1, turnPower
      ? turnPower(facing, state) : Math.max(0, (facing - .36) / .64) ** 2))
    const limit = turnLimit(state)
    return {
      ...input,
      thrust: input.thrust * power,
      turn: Math.max(-limit, Math.min(limit, turnGain * delta - counterSteer * steer)),
      brake: power === 0
    }
  }

  return Object.assign(Object.create(helm), {
    down: guide.down, up: guide.up,
    move(...args) {
      const before = orbit.target.pitch
      const action = guide.move(...args)
      if (action && orbit.target.pitch !== before) frame?.select()
      return action
    },
    clear: guide.clear, cancelGesture: guide.cancelGesture,
    cancel(reset = false) {
      if (reset) frame?.reset()
      guide.cancel(reset)
    },
    resolve, steerTo, setMode, selectView: guide.selectView,
    request(h, active) {
      // Key listeners and physics may both request follow before rendering.
      if (!helm.following) frame?.sample()
      helm.request(h, !worldView && guide.phase === 'idle' && active)
    },
    step(h, dt, speed) {
      // A reset in world view is a one-shot turn. Driving or changing the
      // subject's heading afterwards must not reattach a chase camera.
      if (worldView) helm.step(centerHeading, dt, 0)
      else helm.step(h, dt, speed)
      guide.settle()
    },
    center(h) {
      guide.clear()
      frame?.reset()
      centerHeading = h
      helm.center(h)
    }
  })
}
