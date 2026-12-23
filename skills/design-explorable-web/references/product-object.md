# One object, one useful action

Start with the value that should change. Share that value across the model, standard controls, keyboard input and accessible feedback. For a visual adjustment, preserve the rest of the page, routing and data flow. A theme can live in the materials, a small detail and a single cue.

## Decide what happens on release

| Intent | During the gesture | On release | Equivalent control |
| --- | --- | --- | --- |
| Find a passage in a song | The disc follows the finger and previews the time. | Commit the time once. Let the surface coast independently. Resume only if it was playing. | Seek bar and keyboard |
| Set a lamp's brightness | The dial, value and pool of light agree. | Hold the exact value. A reflection may settle afterward. | Focusable brightness slider |
| Change a camera's film stock | The thumb wheel moves and the viewfinder previews a color treatment. | Snap to the nearest valid stop and confirm once. | Film selector |
| Inspect a chair | Drag the model to orbit. | Ease the camera to rest. Preserve the configuration. | View controls and reset |

Choose controls from the actual brief. A single track needs playback and seeking. Add a queue, audio, free roaming or a mission only when the product calls for it.

## Give the gesture one owner

1. **Hit the visible surface.** Decide on pointer down. Hold that target across boundaries and cancel any prior coast. If the object changes a value, reserve clear space, a separate handle or an explicit modifier for camera orbit. Leave enough empty space on touch screens. Let unclaimed gestures scroll the page.
2. **Work on the real axis.** For an inclined dial, intersect the pointer ray with its operating plane. Get local coordinates from the stationary axle. Using a spinning child as the frame would feed rotation back into the next sample.
3. **Accumulate signed angles.** Skip unstable samples close to the hub and start a fresh baseline once the pointer leaves it. This update takes the short path across the ±π seam.

~~~js
const a = Math.atan2(v, u)
if (last !== null) angle += Math.atan2(Math.sin(a - last), Math.cos(a - last))
last = a
~~~

Initialize `last` to `null` on a new grab and reset it at the hub, on cancel and when ownership changes. Map the accumulated angle to the product value and clamp within its actual range. Prevent invisible overshoot at a hard stop so reversing feels immediate.

4. **Commit or cancel.** Estimate a free spin from roughly the final 80 ms of useful motion. Clear samples on reversal and set release speed to zero after a stationary hold. Use [time-based damping](motion.md). A fresh grab must stop the old spin immediately. Keep exact-value controls still.
5. **Handle a second finger deliberately.** Resolve the one-finger preview before handing off to pinch zoom. Rebase distances and center. Suppress the leftover tap when one finger lifts. Wheel, pinch and reset affect the view only. See [camera control](orbit.md) and [orbit.js](../assets/orbit.js).
6. **Place a short cue by the active part.** Retire it on first success. Keep precise values readable and use [hand lettering](typography.md) selectively. Provide equivalent keyboard control. With reduced motion, preserve the gesture and remove idle spin and coasting.

## Verify the difference

Watch both the object and the value after a fast release. Test releasing after a pause, reversing, crossing the seam, re-grabbing mid-coast, losing focus and using a narrow screen. Repeat through a standard control. The resulting values should agree. Check for stray clicks and stale animations. For a larger brief, return to the [skill](../SKILL.md).
