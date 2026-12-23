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
S=skills/design-explorable-web
python3 examples/island-fm/src/build.py -o island-fm.html
python3 "$S/scripts/make-islands.py" examples/wind-isle/scene.json --scene-only -o wind-isle.html
python3 examples/moonwood/build.py -o moonwood.html
python3 "$S/scripts/pack-scene.py" examples/bell-reef/src --discoveries -o bell-reef.html
~~~

### Island FM

[Input](../examples/island-fm/src/interaction.js) · [Audio](../examples/island-fm/src/audio.js) · [Model and reflections](../examples/island-fm/src/scene.js)

Tap to play. One full turn moves eight seconds. Drag the background to inspect, pinch or scroll to zoom and press `R` to reset the view. For a different recording, replace `sea-salt.mp3` in the same folder and update the title and initial duration. Check the seek bar against the actual recording after metadata loads.

### Wind Isle

[Scene configuration](../examples/wind-isle/scene.json) · [Template](../skills/design-explorable-web/assets/wind-isle.html)

Change the title and sail mark in the configuration. Keep `items` empty for a scene-only build. Try a light touch and a glancing hit on a buoy. Open the chart with `M`, visit Piano and return from the close-up. Verify the next steering input after returning.

### Moonwood

[Forest source](../skills/design-explorable-web/assets/moonwood/) · [Gallery build](../examples/moonwood/build.py)

The gallery builder adds a custom plaque in a temporary copy of the scene. To start without the plaque, run `python3 "$S/scripts/pack-scene.py" "$S/assets/moonwood" --play-ui --discoveries -o forest-base.html`. Test collecting and spending mushrooms, passing through the moon gate, then reopening the journal with `J`.

### Bell Reef

[Design notes in Chinese](bell-reef.md) · [Model](../examples/bell-reef/src/scene.js) · [Interaction](../examples/bell-reef/src/interaction.js) · [UI](../examples/bell-reef/src/shell.html)

Use [scene.json](../examples/bell-reef/src/scene.json) for locations, text and journal entries. Give a different world its own storage key. If a completion rule changes, migrate the saved entry or assign a fresh ID. Check the collision shape, chart marker and arrival point after moving a landmark.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Drive | WASD, Shift to boost | Left stick |
| Rise or dive | Up or Down | Right arrows |
| Inspect | Drag, wheel, C to recenter | Drag, pinch, recenter in the menu |
| Sonar | Space or Ping | Ping |
| Chart, log, lighting | M, J, T | Map, book and sun icons |
| Pause or return | Esc, R | Menu |

After changing Chinese text, run `python3 "$S/scripts/embed-hanzi.py" examples/bell-reef/src --quill` before packing. If fontTools is available, the script subsets the typeface. See [typography](../skills/design-explorable-web/references/typography.md) for missing glyphs.

## Check a release

~~~sh
python3 verify.py
~~~

The full check needs Node.js and Python. It validates the skill's helpers, local Markdown links, featured artwork and destinations in both READMEs and the gallery. It rebuilds every standalone demo in a temporary folder, including retained builds outside the selection, and compares the bytes to each committed HTML file.

In a browser, try every featured link and the language switch. Test an interruption and a return, keyboard access, reduced motion and a real touch device when available. Record untested paths explicitly. The [acceptance checklist](../skills/design-explorable-web/references/acceptance.md) covers the individual interaction modes.
