# Build and test

[Back to the project](../README.md) · [简体中文](../README.zh-CN.md)

Open [the gallery](../examples/index.html) from a checkout in a WebGL-capable browser. Each demo is a standalone HTML file. Keep the gallery with its artwork and subdirectories.

For a consistent origin when testing saved discoveries, run the following command from the repository root and open [the local gallery](http://127.0.0.1:8765/). Stop it with Ctrl+C. A browser may restrict storage on local files or in private mode.

~~~sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory examples
~~~

## Rebuild a demo

Use Python 3.10 or newer at the repository root. Choose a fresh output name each time. The builders work offline. Only bundle source you trust.

~~~sh
python3 examples/island-fm/src/build.py -o island-fm.html
python3 examples/wind-isle/build.py -o wind-isle.html
~~~

### Island FM

[Input](../examples/island-fm/src/interaction.js) · [Audio](../examples/island-fm/src/audio.js) · [Model and reflections](../examples/island-fm/src/scene.js)

Tap to play. One full turn moves eight seconds. Drag the background to inspect, pinch or scroll to zoom and press `R` to reset the view. For a different recording, replace `sea-salt.mp3` in the same folder and update the title and initial duration. Check the seek bar against the actual recording after metadata loads.

### Wind Isle

[Scene configuration](../examples/wind-isle/scene.json) · [View steering](../skills/design-explorable-web/assets/view-course.mjs) · [Builder](../examples/wind-isle/build.py)

Change the title and sail mark in the configuration. Keep `items` empty for a scene-only build. The example uses the skill’s `make-islands.py --scene-only --view-course` build. For any other setting, use [view-relative movement](../skills/design-explorable-web/references/view-course.md) with `pack-scene.py --view-course` and bind the helpers to the scene’s controls. Its steering replay runs with `node examples/wind-isle/check-course.mjs`.

Hold `W` or push the stick forward. Drag the water or sail to look around. Release to steer toward the new view. The boat turns under the camera and keeps the elevation and zoom you chose. Try a second drag midway through a turn, then take over with A/D or brake with B.

At rest, drag to aim and press forward to depart. While coasting, the boat can finish the turn without extra thrust. A tap sets a route to reachable water or a buoy. A horizontal drag replaces the route on release. Vertical drags adjust elevation, and a two-finger pinch changes zoom. Press `C` to return to the stern view.

Check this from a low angle in the built page. Start on empty water, steer toward a landmark and compare the boat's path to the direction you selected. Try the map with `M` and check the next departure. The example replay exercises the bundled adapter and open-water physics. The skill's `node scripts/check-view-course.mjs` checks the shared controller independently.

## Check a release

~~~sh
python3 verify.py
~~~

The full check needs Node.js and Python. It validates the skill's helpers, local Markdown links, featured artwork and destinations in both READMEs and the gallery. It rebuilds every standalone demo in a temporary folder, including retained builds outside the selection, and compares the bytes to each committed HTML file.

In a browser, try every featured link and the language switch. Test an interruption and a return, keyboard access, reduced motion and a real touch device when available. Record untested paths explicitly. The [acceptance checklist](../skills/design-explorable-web/references/acceptance.md) covers the individual interaction modes.
