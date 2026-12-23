# Explorable Web

A Codex skill for building web interfaces you can touch, turn and explore.

**[Try the demos](https://explorable-web.github.io/)** · [简体中文](README.zh-CN.md) · [Read the skill](skills/design-explorable-web/SKILL.md)

~~~sh
npx skills add hui77anna/design-explorable-web --skill design-explorable-web
~~~

## Selected work

<table>
<tr>
<td width="50%" valign="top">

[![Turning the island CD moves the time to 0:05. The disc coasts after release.](docs/loops/island-fm.gif)](https://explorable-web.github.io/island-fm/)

**[Island FM ↗](https://explorable-web.github.io/island-fm/)**<br>
Tap to play, then spin to seek. The island coasts as the song resumes where you let go.

</td>
<td width="50%" valign="top">

[![The harbor opens up and a red sailboat nudges two buoys aside.](docs/loops/wind-isle.gif)](https://explorable-web.github.io/wind-isle/)

**[Wind Isle ↗](https://explorable-web.github.io/wind-isle/)**<br>
Nudge a buoy with the bow. Steer with WASD and drag to look around without changing course.

</td>
</tr>
<tr>
<td width="50%" valign="top">

[![A broom rider skims the path and collects three mushrooms.](docs/loops/moonwood.gif)](https://explorable-web.github.io/moonwood/)

**[Moonwood ↗](https://explorable-web.github.io/moonwood/)**<br>
Skim past mushrooms to collect them, then trade your haul at the treehouse.

</td>
<td width="50%" valign="top">

[![A submarine sends out a sonar pulse and brushes a bell. RING appears above it.](docs/loops/bell-reef.gif)](https://explorable-web.github.io/bell-reef/)

**[Bell Reef ↗](https://explorable-web.github.io/bell-reef/)**<br>
Send a sonar pulse, then nudge the bell. Open your dive log with `J` and check the entry again after a reload.

</td>
</tr>
</table>

All four run in the browser. The demos have Chinese controls and hand-lettered English cues. For offline use, open [examples/index.html](examples/index.html) in a local checkout.

## Make your own

In Codex, name the object, describe what a gesture should change and say what to keep. A single control is enough.

**Refine one control**
~~~text
$design-explorable-web Keep my lamp product page. Let me turn the brass
dimmer to change the pool of light on the desk. Stop at the exact value
I chose. Keep the keyboard slider in sync.
~~~

**Invent a world**
~~~text
$design-explorable-web Build a weather station above the clouds. Let me
glide between windsocks. The first time I land into the wind, cross
“Soft landing” off in my field notes. Deliver one offline HTML file.
~~~

**Hide a detail**
~~~text
$design-explorable-web Hide “0036” somewhere in my cable car. Pick a spot
a regular passenger might notice. Keep both zeroes. No pop-up.
~~~

The skill follows your project's stack and visual direction. Ask for a review, a working change or a standalone prototype. You can write the brief in your own language.

<details>
<summary>Manual installation for Codex</summary>

Copy the entire [design-explorable-web folder](skills/design-explorable-web/) into `.agents/skills/` in your project or `~/.agents/skills/` for all projects. Keep `SKILL.md` and its neighboring folders together. Start a new session and type `$design-explorable-web`.

</details>

## Inside the skill

[Gesture design](skills/design-explorable-web/references/product-object.md) · [Motion and inertia](skills/design-explorable-web/references/motion.md) · [Build and test](docs/build.md) · [Credits and licensing](THIRD_PARTY.md)

The [specialist guides](skills/design-explorable-web/references/) include Chinese notes on lighting, free cameras, collision response, typography and saved discoveries.
