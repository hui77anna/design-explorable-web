// Adapt an existing chase camera. Only an intentional, horizontal one-finger
// drag can choose a course. The hull, water, rudder and collision solver still
// share one physics step. Never steer toward a moving follow camera.
export function withViewCourse(helm, orbit, onPhase = () => {}) {
  const { abs, atan2, sin, cos, PI } = Math
  const wrap = angle => atan2(sin(angle), cos(angle))
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
  const dragDamping = orbit.config.damping
  let enabled = true, phase = 'idle', heading = null
  let single = false, startYaw = 0, startPitch = 0, fresh = false, side = 0

  function setPhase(next) {
    if (next === phase) return
    phase = next
    onPhase(next)
  }

  function clear() {
    heading = null
    fresh = false
    if (phase !== 'idle') orbit.config.damping = dragDamping
    setPhase('idle')
  }

  function down(...args) {
    const first = !orbit.held
    if (!helm.down(...args)) return false
    single = first
    if (first) {
      startYaw = orbit.target.yaw
      startPitch = orbit.target.pitch
    } else if (phase === 'drag') {
      clear() // A second finger changes an orbit gesture into a pinch.
    }
    return true
  }

  function move(...args) {
    const action = helm.move(...args)
    if (!enabled || action !== 'orbit' || !single) return action
    const dx = abs(orbit.target.yaw - startYaw)
    const dy = abs(orbit.target.pitch - startPitch)
    if (dx > Math.max(.034, dy * .18)) {
      heading = null
      side = Math.sign(orbit.target.yaw - startYaw)
      setPhase('drag')
    }
    return action
  }

  function up(...args) {
    const action = helm.up(...args)
    if (!orbit.held && phase === 'drag') {
      fresh = true
      setPhase('ready')
    }
    return action
  }

  function resolve(state, input) {
    if (phase === 'idle') return input
    // Direct rudder, an explicit destination or braking wins immediately.
    const manual = abs(input.turn) > (input.thrust ? .12 : 0)
    if (input.pilot || input.brake || manual) {
      clear()
      return input
    }
    if (orbit.held) return input
    if (!input.thrust) {
      fresh = false
      if (phase === 'turn') setPhase('ready')
      return input
    }

    if (heading === null) {
      // A held throttle can reach this step before the last pointer move
      // has painted. At rest a flick may already have coasted, so aim along
      // the visible horizon instead. Capture exactly once in world space.
      const yaw = fresh ? orbit.target.yaw : orbit.pose.yaw
      heading = wrap(yaw + PI)
      orbit.cancel()
      orbit.target.yaw = yaw
    }
    let delta = wrap(heading - state.heading)
    // At exactly 180° either arc is shortest. Use the drag direction to
    // break the tie consistently, even across the ±π seam.
    if (PI - abs(delta) < 1e-6) delta = side * PI
    if (abs(delta) < .0035 && abs(state.steer) < .04) {
      clear()
      return input
    }
    setPhase('turn')
    // Avoid driving away from the chosen bearing during a U-turn. Apply
    // power progressively as the bow comes round, including in reverse.
    const power = clamp((cos(delta) - .36) / .64, 0, 1)
    // The default gentle helm has little authority at a standstill. Give
    // it extra travel only while pivoting, then blend back to the normal
    // rudder range as the boat accelerates.
    const limit = 1 + .4 * clamp(1 - abs(state.speed) / 5, 0, 1)
    return {
      ...input,
      thrust: input.thrust * power * power,
      turn: clamp(6.8 * delta - .55 * state.steer, -limit, limit),
      brake: power === 0
    }
  }

  return Object.assign(Object.create(helm), {
    down, move, up, resolve, clear,
    setMode(mode) {
      clear()
      enabled = mode === 0
      helm.setKeep(mode === 2)
    },
    request(h, active) {
      // The key listener and the fixed-rate physics loop both request follow.
      // Neither may recenter while the player is choosing a bearing.
      helm.request(h, phase === 'idle' && active)
    },
    step(...args) {
      helm.step(...args)
      if (phase === 'ready') orbit.config.damping = Math.max(dragDamping, 12)
    },
    center(h) { clear(); helm.center(h) },
    cancel(reset) {
      // Resizing a viewport or returning from a menu releases every input,
      // but a settled, visible view still means the same thing on departure.
      // Discard numeric bearings on every interruption, especially teleports.
      const keepView = !reset && !orbit.held && phase === 'ready'
      if (keepView) {
        heading = null
        fresh = false
      } else clear()
      helm.cancel(reset)
    },
    cancelGesture() { clear(); helm.cancelGesture() }
  })
}
