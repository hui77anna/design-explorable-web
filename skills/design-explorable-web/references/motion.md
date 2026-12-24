# Motion and input

Use the values here as starting points, in CSS pixels, seconds or world units. Tune on the target hardware, initially with effects off. For a two-axis 3D camera start with [orbit](orbit.md).

## Decide who receives input

- Prefer buttons for discrete choices and a native range for continuous values. In a scrolling page, give a horizontal gesture area `touch-action: pan-y pinch-zoom`. Reserve local `none` for surfaces that own both axes. Keep an accessible way out.
- On press, capture the pointer and store its ID, start, grab offset and original value. Show contact immediately. Try 6 px of travel to distinguish a drag from a tap, or 10 px on touch. Count the whole displacement once the threshold is crossed. Respect vertical page scrolling. Suppress activation after dragging. When a second finger takes over, invalidate the tap and rebase pinch center and distance. Rebase again when it leaves.
- On `pointercancel` or `lostpointercapture` release only the matching gesture. Another pointer may still be steering. On blur, tab suspension or a blocking modal, release keys and captures and clear velocity, hover, timers and highlights. A cancellation cannot commit. Reset the clock on return. Let text fields own their shortcuts.
- For free translation, map joystick radius with `clamp((distance - inner) / (outer - inner), 0, 1)`. Treat the center as zero. For [view-relative travel](view-course.md), capture a direction on departure and cap combined axes at unit length. Ground movement ignores pitch. For steering, pass the chosen direction through the existing [driver and follow camera](helm.md). Maintain pressed keys for continuous motion and ignore repeats for discrete actions. Switch hints on actual device use.

## Separate direct control, inertia and camera follow

Keep the grabbed point under the pointer. Exact selections stop on release. Estimate coast only for free movement, using about 80 ms of recent samples and zero velocity after a hold. Allow the camera and secondary motion to settle independently. Stacking eased input, subject and camera creates lag.

~~~js
// dt and halfLife are seconds. A half-life halves the remaining error.
const follow = (x, goal, halfLife, dt) =>
  halfLife <= 0 ? goal : goal + (x - goal) * 2 ** (-dt / halfLife)

function coast(x, v, dt, k = 9) {
  const decay = Math.exp(-k * dt)
  return [x + v * (1 - decay) / k, v * decay]
}
~~~

- In one animation loop read intent, simulate motion, update the camera, resolve targets, draw and position text. Cap `dt` near 0.05 s to avoid jumps. For collision-sensitive motion try a 1/60 s fixed step with up to three steps per frame, discard excess time and interpolate rendering. Avoid starting a tween for every move event.
- For key-driven movement try half-lives of 70 ms to start, 45 ms to brake and 30 ms to reverse. At a boundary remove outward velocity and retain tangential movement. Cancel coast on contact with a new pointer. Drive impact effects from relative normal speed, with a cooldown during sustained contact. Make impacts readable when muted.
- For follow, start at the subject position plus 0.12 s of velocity, capped at 12% of the view width, and try an 80–140 ms half-life. Suspend recentering during manual look. Hold briefly after release while driving. When stopped, keep the manual angle until movement resumes. Store user zoom separately from temporary speed effects. To reduce dizziness, first remove roll, automatic pullback and parallax.
- Use one interruptible progress value for close-ups. Interpolate position and slerp orientation. Resume from the current frame when interrupted and invalidate stale callbacks. Try 180–320 ms for an ordinary detail transition. With reduced motion, go directly to the result and preserve focus and text.

## Hotspots and return

Connect the scene, list and detail view with stable IDs. Give explicit selection and keyboard focus priority over automatic proximity. A stationary pointer must not steal keyboard focus as the camera moves. Try entering at radius R and exiting at 1.2 R. Switch when a rival is appreciably nearer, such as 0.8 times the distance, or immediately on explicit input. Show one automatic prompt at a time. Drop hits and callbacks for targets that disappear or become occluded.

Project anchors after the camera update. Reject targets behind the camera and outside the view frustum. Convert normalized device coordinates to the canvas's CSS bounds once. Avoid applying device pixel ratio twice. Flip labels around safe areas and hide occluded automatic labels. Keep the list accessible. Recalculate after camera movement, resize or teleport. Skip redundant work while still.

Before opening a detail view, save its source, selection ID, position, orientation, zoom, list scroll and focus. Move focus into the dialog and make the background inert. Share one restore function between Close and Back. Avoid duplicate history entries and provide a list destination for direct links. Restore the pose with zero velocity, recalculate targets and refocus the trigger with `preventScroll`. Store read and saved status separately. Use a generation counter to discard stale network and animation completions.
