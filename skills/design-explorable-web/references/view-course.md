# Move where you look

Use this when the brief says “drag to choose where I go”, “往哪看就往哪走” or “拖完视角，前进还是原来的方向”. Pick a visible landmark. Drag until it is ahead, release and press forward. The subject should close the distance to that landmark in open space. A camera that swings back to the original heading fails this check.

## Decide what a drag means

| Intent | While dragging | On release |
| --- | --- | --- |
| Follow position with a steady landscape | Pan on the background. Orbit from the subject or a second button. | Ease the focus back on movement. Keep the viewing angles while the subject turns. |
| Choose the next direction | Move the view immediately. Keep the previous travel basis under held input. | At rest, wait for movement. With forward held, start turning on release. |
| Look around while moving | Keep the current heading and follow position. | Let the view settle back or stay put until recenter. Use [look and follow](helm.md). |
| Inspect a product, interact with an object or pan a map | Give the gesture to that surface. | Keep the selection, object or map result. Leave travel alone. |

Pick the simplest action that satisfies the brief. For “look around and turn on release”, use the second row on both the subject and the open background. Leave room for taps, pinch and the movement stick. Give visitors a switch only if they ask for distinct camera behaviors. Keep the same gesture on the first visit and on return.

## Choose a motion model

Use [view-course.mjs](../assets/view-course.mjs) with [orbit.js](../assets/orbit.js), or apply the same rules to the project's controller. For an offline build, `python3 scripts/pack-scene.py path/to/scene --view-course -o preview.html` inlines the functions below alongside `createExplorableOrbit` and `createHelm`. Bind them in `interaction.js`. For an ES module project import the named functions you use. Keep one controller per active camera.

### Free movement

Use a stable travel frame for walking, skating, moving a cursor through space or flying freely. A character may face its actual velocity while strafing. Keep that animation separate from the reference for the next step.

~~~js
const orbit = createExplorableOrbit({yaw: Math.PI, pitch: .5})
const guide = createViewCourse(orbit, {onPhase: updateHint})
let basis = courseFromView(orbit.pose)

function move(dt, axes) {
  // Signed axes after dead zones. Right is positive to screen right.
  const {forward, right} = axes
  const target = guide.sample(forward !== 0 || right !== 0)
  if (target) {
    basis = target
    guide.clear()
  }
  const v = courseVector(basis, {forward, right})
  moveWithCollisions(v.x * speed * dt, 0, v.z * speed * dt)
}
~~~

Call `move` every physics step including idle steps. Keep the camera focus on the resolved position. Call `orbit.tick(dt)` once per rendered frame. Supply the scene's movement, collision and hint handlers. When the user stops, stop requesting acceleration. Apply any momentum in the existing integrator.

The helper uses a Y-up world. Heading zero faces +Z, positive yaw turns left, positive travel pitch climbs. Orbit yaw points from the focus to the eye, so travel heading is `wrap(yaw + π)`. If the engine already supplies a world-space forward vector, use `atan2(forward.x, forward.z)` directly with `readView(pose, spatial)` returning `{heading, pitch}`. Near a vertical view keep the last reliable horizontal heading. Convert model-axis offsets at the boundary. Exclude decorative shake and roll.

- **Ground or a fixed height** uses the default horizontal bearing. Keep gravity, slopes, jumping or independent lift in the movement controller. A vertical inspection drag should leave heading alone.
- **True 3D travel** uses `createViewCourse(orbit, {spatial:true})` and `courseFromView(orbit.pose, true)` for the initial basis. Allow looking both ways, e.g. `pitchLimits:[-1.45, 1.45]`. Orbit pitch is the eye's elevation, so the viewing ray has the opposite pitch. Include `up` in the axes and movement check if camera-relative lift is wanted. Integrate all three components of `courseVector`. Treat a raised chase camera as framing unless the user actually aims into depth. For a horizon offset or custom reticle, provide `readView`.
- **Smooth facing** can use `turnToCourse(current, target, dt, yawRate, pitchRate)`. Rates are radians per second. It follows the short arc and uses the gesture to break an exact half-turn tie. Apply it to orientation or the velocity basis according to the brief. Cap diagonal speed and preserve partial stick deflection.

### Drag to look, release to steer

Start a genuine drag anywhere on the scene. Keep the subject moving along its previous course while the pointer is held. On release, lock a single world bearing and turn the body toward it along the shorter arc. A vertical adjustment, a pinch, a cancelled drag or a move back to the start should leave the bearing alone. Let a new drag replace the last choice. Direct steering and braking take priority.

With `withViewCourse`, choose `mode: 'view'` and `followHeading: false` to let the subject turn under the chosen view. Keep tracking position. At rest show the next input and wait. For a pivot-capable body already coasting at release, pass `align: true` alongside the real throttle until the turn completes or is cancelled. This permits steering at zero throttle. Leave propulsion under the visitor's control. Use `turnPower(facing, state)` for a custom throttle multiplier between 0 and 1, where `facing` is the cosine of the heading error. Keep small turns fluid and slow down before a tight reversal.

See the [island adapter](../assets/island-cue.js) for an example that hands a tap route to manual steering on release, keeps the stick independent and treats a pinch as zoom only. Test a drag on empty space in the built page. A working steering helper can still be bypassed by the page's pointer handler.

### Framing a moving subject

Give the camera separate controls for the tracked position, pan offset, yaw, elevation and zoom. Following a subject can mean keeping it in frame while it turns. In `hold` mode the subject can cross the screen sideways. In `view` mode a chosen bearing can steer it. In `look` mode yaw eases back behind it. Preserve user-selected elevation in all three with `createTravelFrame`.

~~~js
const frame = createTravelFrame(orbit, {elevation: terrainLift})
const helm = withViewCourse(createHelm(orbit, frame.elevation), orbit, {
  frame, mode: 'hold', onPhase: updateHint
})
const pan = createFocusPan(orbit)
pan.resize(width, height)
~~~

Supply a function that returns a local pitch correction in radians for `terrainLift`, or omit the options. The supplied helm uses a home pitch of .902 radians. If integrating another follow controller, pass its `homePitch`. A manual tilt takes precedence over that correction until explicit reset. Preserve collision safeguards independently.

- Route a drag that starts on the subject to `helm.down/move/up`. For a background drag, route it to `pan.down(id,x,y,time,kind)`, `pan.move(id,x,y,time)` and `pan.up(id,time)`. Use CSS pixels and milliseconds. A second pan pointer controls pinch zoom. Act on a tap only when the up result is `tap`. Keep a movement stick on its own pointer.
- Advance the orbit once, then add `pan.tick(dt, span, driving)` to the fresh tracked XZ focus for this render. Use seconds and the visible **vertical** world span through the focus. For a perspective camera this is `2 * distance * tan(verticalFov / 2)` with the angle in radians. Do not add offsets to the subject or accumulate them on the last frame's focus.
- Call `pan.resize(width,height)` on layout change, `pan.cancel()` on interruption and `pan.cancel(true)` on respawn. An explicit recenter uses `pan.recenter()` and `helm.center(heading)`. In world view, this resets framing once without reattaching yaw.
- For a directional stick in world view, call `stickCourse(orbit.pose, stick, state.heading)` on stick input. Supply normalized X right and Y down. It returns null in the dead zone. Otherwise pass the captured target to `helm.steerTo(state, {...input, thrust:target.thrust, turn:0}, target)` each step. Clear it on release, brake or navigation. A stationary thumb keeps its chosen world direction through a camera drag.
- To use the current view immediately when switching modes, call `helm.setMode('view')` followed by `helm.selectView()`. Wait for propulsion. A subsequent drag replaces that choice. Keep this optional behavior separate from the direct gesture above.

### Steered movement

For a body that can turn in place and uses signed throttle and steering, wrap the [follow controller](helm.md). The adapter pauses camera recentering during selection. Keep tracking position. Once aligned, the damped camera can follow heading again if enabled.

~~~js
const frame = createTravelFrame(orbit)
const helm = withViewCourse(createHelm(orbit, frame.elevation), orbit, {
  frame, mode: 'view', onPhase: updateHint
})

function physics(dt, time, input) {
  const cmd = helm.resolve(driver.d, input)
  sailStep(driver, helm, cmd, dt, time, orbit.config.reduced)
}
~~~

Here `driver.d` supplies `heading` and optional `steer` and `speed`. The existing driver receives `thrust`, `turn`, `brake` and its other inputs. Call `resolve` on raw input every substep. Do not feed the assisted command into the next step. For a different driver, use `guide.sample(moving)` to get the locked target, `courseError(current, target)` for signed radians and `guide.clear()` when aligned. Use the existing steering limits, acceleration and contacts. A wheeled vehicle that needs forward motion to turn should take a feasible arc. Keep a safe reverse path and test it near obstacles. Do not use a pivot brake on a vehicle that cannot pivot.

The adapter supports `helm.setMode('view')`, `'look'` and `'hold'`. The last two retain the original heading with a delayed return or a fixed view. Direct steering, braking and navigation commands take priority. Fit `turnGain`, `counterSteer`, `turnLimit(state)` and `stickTolerance` to the physical controls. A shift in a camera's follow angle must never steer the next frame.

## Input, cues and recovery

1. Size the orbit with `orbit.resize(width, height)`. Route scene pointers through `guide.down / move / up` or the wrapped helm, once. Use [the orbit arguments](orbit.md). Capture the pointer and skip clicks after a real drag. Keep the movement stick on its own pointer. A second camera finger, pinch, wheel or cancelled drag must not choose a new course.
2. `onPhase` reports `drag → ready → turn → idle`. At rest show a brief nearby arrow and the current input, such as “W · Walk this way” or “上推摇杆，向这里飞”. With movement already held, let the turn itself confirm the action. Hide the cue on use, interruption or timeout. Never cover the subject or stick.
3. While held, preview the view only. For a release with movement already held, take the last gesture target. For a later departure, take the visible direction after any coast. Capture once. A second deliberate drag can replace it. Leave the selected zoom in place. Respect reduced motion.
4. Use `cancelGesture()` on cancellation of an owned pointer. On blur, menus, route changes and respawn, clear held inputs, timers and stale intent. `cancel(true)` drops even an unstarted course. `cancel()` can retain a resting view through resize. On recenter call `helm.center(heading)` or clear the guide and restore the intended orbit. After teleport rebuild the movement basis from the arrival pose.

Run `node scripts/check-view-course.mjs`. Then [check the result in a browser](acceptance.md) from both sides and from behind. Measure the subject's displacement toward the selected landmark. Separately record camera yaw, pitch and zoom after a diagonal drag and a vertical-only drag. Start, steer, stop, reverse and start again. Check that a low horizon stays visible until the visitor intentionally resets the view.
