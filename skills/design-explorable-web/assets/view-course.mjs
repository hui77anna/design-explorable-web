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
    setEnabled(value) { clear(); enabled = !!value },
    get phase() { return phase }
  }
}

// Optional steering adapter for bodies with a signed throttle, a turn axis
// and an existing damped follow controller. All contacts stay in driver.step.
export function withViewCourse(helm, orbit, {
  onPhase, readView, threshold, damping, turnGain = 6.8, counterSteer = .55,
  turnLimit = () => 1, stickTolerance = .12, mode = 'view'
} = {}) {
  const guide = createViewCourse(orbit, {controls: helm, onPhase, readView, threshold, damping})

  function setMode(value) {
    if (!['view', 'look', 'hold'].includes(value)) throw new RangeError('Unknown camera mode')
    guide.setEnabled(value === 'view')
    helm.setKeep(value === 'hold')
  }
  setMode(mode)

  function resolve(state, input) {
    if (guide.phase === 'idle') return input
    const manual = Math.abs(input.turn) > (input.thrust ? stickTolerance : 0)
    if (input.pilot || input.brake || manual) {
      guide.clear()
      return input
    }
    const target = guide.sample(input.thrust)
    if (!target) return input
    const delta = courseError(state, target), steer = state.steer ?? 0
    if (Math.abs(delta) < .0035 && Math.abs(steer) < .04) {
      guide.clear()
      return input
    }
    // A pivot-capable body should slow before turning across its old path.
    // Restore power smoothly as it aligns, including in reverse.
    const power = Math.max(0, Math.min(1, (Math.cos(delta) - .36) / .64))
    const limit = turnLimit(state)
    return {
      ...input,
      thrust: input.thrust * power * power,
      turn: Math.max(-limit, Math.min(limit, turnGain * delta - counterSteer * steer)),
      brake: power === 0
    }
  }

  return Object.assign(Object.create(helm), {
    down: guide.down, move: guide.move, up: guide.up,
    clear: guide.clear, cancel: guide.cancel, cancelGesture: guide.cancelGesture,
    resolve, setMode,
    request(h, active) {
      // Key listeners and physics may both request follow before rendering.
      helm.request(h, guide.phase === 'idle' && active)
    },
    step(...args) { helm.step(...args); guide.settle() },
    center(h) { guide.clear(); helm.center(h) }
  })
}
