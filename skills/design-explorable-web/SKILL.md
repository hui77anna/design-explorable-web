---
name: design-explorable-web
description: Design, implement or review web UI that responds to direct manipulation. Use for tactile product controls, draggable 3D objects, interactive portfolios, explorable scenes and browser games. Covers inertia, orbit and follow cameras, view-relative movement, contextual hints, hidden details and saved discoveries in DOM, Canvas or Three.js projects.
---

# Explorable Web

Start with one sentence about the user's action and its consequence. *Turn the dimmer and the desk brightens. Release it and the chosen brightness holds.* That sentence determines the input, visible feedback, committed value and test.

## Choose the scope

Work from the brief in the user's language. Respect the existing art direction, data, routes, controls and technology. If asked to investigate, report evidence and proposed changes. If asked to build, implement and exercise the result. Keep publishing separate from local prototyping.

| The user wants | Start here | Keep in scope |
| --- | --- | --- |
| A better gesture or a new look for an existing UI | [Product controls](references/product-object.md) | Change the requested surfaces. Preserve business rules and the original way to complete the task. |
| One interactive object | [Product controls](references/product-object.md) and [motion](references/motion.md) | Put the function on the object. Choose whether release should stop, snap or coast. Leave room to inspect it. |
| A portfolio or exhibition | [Spatial navigation](references/spatial-sequence.md) | Offer direct access to the work. Share IDs, links and detail views across scene and list. Keep content accessible if rendering fails. |
| A new place to explore | [Original scenes](references/free-scene.md) and [scene craft](references/scene-craft.md) | Derive landmarks, movement, materials, light and one memorable interaction from the brief. Write new geometry and behavior as needed. |
| Game UI or a playable loop | [Play and feedback](references/play-ui.md) | Bind UI to real game state. For a new game, implement the rules, including failure, retry and return. Let open exploration remain optional and unhurried. |

Use only the relevant references. The examples illustrate a standard of finish. Choose fresh subjects, objects, controls, copy and composition for each brief. A genre, a product or a visual reference alone never selects a template.

## Build one complete interaction

1. **Make the target legible.** Compose the opening around the thing the visitor can operate. Show a short cue at the point of action. Use the active input's wording, retire the cue after success and keep a way to recover help.
2. **Assign each gesture once.** Decide on press whether it belongs to a control, the camera or the page. Reflect movement at the next paint. Separate a tap from a drag and release capture on cancellation. Preserve ordinary scrolling outside the active surface.
3. **Show the result where it happens.** Use a real value, object response or changed destination. Give a preview a clear commit and cancel path. Route keyboard, pointer, touch and ordinary controls through the same state changes. Let new input interrupt settling immediately.
4. **Return in context.** Preserve focus, selection, position, zoom and reading position when appropriate. Clear held input and stale callbacks on blur or interruption. Test a quick reversal and a second action before adding more targets.

## Add the details the brief calls for

### Movement and physical response

- For [free inspection](references/orbit.md), allow horizontal orbit, vertical pitch, wheel and pinch zoom. Start a drag on a label or model when it has no competing control. Keep close-up, selection and camera movement separate. See [orbit.js](assets/orbit.js).
- For a [steady view during movement](references/view-course.md), track position separately from orientation. Let the subject turn within the frame. Reserve background panning for briefs that call for it. Keep the chosen elevation and zoom when movement starts. Test a low view during a turn.
- For [movement after a camera drag](references/view-course.md), give the whole scene one gesture. Drag to look, release to steer toward the view. While stopped, wait for forward input. Keep elevation and zoom, let manual steering interrupt and test the gesture on open background in the finished build. See [view-course.mjs](assets/view-course.mjs).
- For [look-around and follow](references/helm.md), keep the current course when the visitor only wants to inspect. Allow zoom and delayed recentering. Preserve explicit steering, physical limits, reverse and recovery. See [helm.mjs](assets/helm.mjs).
- For [physical contact](references/physical-contacts.md), put a reachable object on the first route. Differentiate glancing contact, a nudge and a direct hit. Let a tether pull back or a loose object drift away. Keep terrain visible when it hides the subject.
- For an [opening, map or custom action](references/spatial-sequence.md), reveal the world around the same subject. Project map markers from one coordinate system. Let preview, confirmation and cancellation share an action handler. See [scene-actions.js](assets/scene-actions.js), [play-action.js](assets/play-action.js) and the [map lab](assets/scene-lab.html).

### Art direction and language

- For a new 3D experience, check silhouette, material response, cast and contact shadows, depth and landmarks both close up and in motion. Save fine detail for reachable surfaces. Start with the [lighting and staging guide](references/scene-craft.md) and [bilingual lettering](references/typography.md). Use handwriting for a few expressive words and legible type for precise values and longer text. Check actual glyphs at phone size.
- Anchor [prompts](references/prompts.md) beside the current target. Avoid covering fingers, controls or the subject with [prompt placement](assets/prompt-placement.js). Keep optional effects silent by default. Trigger [brief lettering effects](references/word-effects.md) from an actual action with [word-pop.js](assets/word-pop.js).
- When studying a reference, extract the relationship between input, feedback and result. Develop original models, maps, marks and text. Distinguish observed behavior from implementation guesses in [research notes](references/study.md).

### Secrets and discoveries

- **A hidden detail** can be a phrase, number, signature or supplied mark. Preserve spelling, leading zeroes and proportions. Choose a plausible surface and a routine action that reveals it. Keep it quiet and optional unless the brief calls for a record. Recheck replacement and removal. Leave sample identities out of new work. See [placement and reveal](references/scene-marks.md) and [scene-mark.js](assets/scene-mark.js).
- **A lasting discovery** starts with a verifiable event in the world. React locally, record once, write and strike through the completed action, then offer a journal that reopens and restores silently after reload. For playful exploration, let these happen in any order. Omit the log for simple inspection or a transient effect. Verify the response, record, revisit and reload separately. See [discovery design](references/discovery-book.md) and [discovery-book.js](assets/discovery-book.js).

## Reuse and verify

Use the [world editor](references/world.md) for explicit in-page authoring requests and the [island generator](references/islands.md) for explicit Wind Isle adaptations. The [island art notes](references/island-style.md) are optional. For a skill-only trial, start in an empty directory, test before revising the skill and report which tools were reused and what was newly written.

For calibration, compare the [drag lab](assets/lab.html) and [orbit lab](assets/orbit-lab.html). To inspect a finished reference, run this in the skill folder with an unused output path.

~~~sh
python3 scripts/pack-scene.py assets/moonwood --play-ui --discoveries -o moonwood-reference.html
~~~

Compare the opening, first movement, a distant landmark, a backlit close-up and the journal on a narrow screen. Press `J` for discoveries and `Esc` for flight notes. Update the [font subset](scripts/embed-hanzi.py) after changing Chinese copy. For a single-file delivery, inline dependencies and test the file offline.

Run checks for the parts you used from this folder.

| Area | Commands |
| --- | --- |
| Actions, prompts and map | `node scripts/check-play.cjs` · `node scripts/check-placement.cjs` · `node scripts/check-scene.cjs` |
| Camera and steering | `node scripts/check-orbit.cjs` · `node scripts/check-helm.mjs` · `node scripts/check-view-course.mjs` |
| Effects, marks and journal | `node scripts/check-discoveries.cjs` · `node scripts/check-scene-marks.cjs` · `node scripts/check-book.cjs` |
| Editor and generator | `python3 scripts/check-world.py` · `python3 scripts/check-islands.py` |

Finish in the actual browser with the relevant [acceptance checks](references/acceptance.md). Try a near miss such as the camera crossing a gate while the player stays outside. Verify keyboard access, reduced motion, narrow layouts and recovery after interruption. Report what ran, observed results, untested devices and remaining issues. Claim latency or frame rates only from measurements.
