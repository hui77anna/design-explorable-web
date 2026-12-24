# Explorable Web

用 Codex 做有手感的网页交互。可以只改一个旋钮，也能从零做一个可以自由探索的 3D 世界。

**[打开试玩页](https://explorable-web.github.io/?lang=zh)** · [English](README.md) · [阅读 Skill](skills/design-explorable-web/SKILL.md)

~~~sh
npx skills add hui77anna/design-explorable-web --skill design-explorable-web
~~~

## 精选作品

<table>
<tr>
<td width="50%" valign="top">

[![拖动海岛 CD 定位到第 5 秒，松手后盘面继续旋转。](docs/loops/island-fm.gif)](https://explorable-web.github.io/island-fm/)

**[海岛 CD · Island FM ↗](https://explorable-web.github.io/island-fm/)**<br>
轻点播放，拨动光盘找进度。松手后小岛还会转一会儿，音乐从你选中的位置接着放。

</td>
<td width="50%" valign="top">

[![码头展开成群岛，红帆船出航，推开两枚浮标。](docs/loops/wind-isle.gif)](https://explorable-web.github.io/wind-isle/)

**[风屿 · Wind Isle ↗](https://explorable-web.github.io/wind-isle/)**<br>
按住 W 出航，A、D 转向。拖海面平移，拖帆船旋转镜头。按 V 切到视角引航，朝你选的方向开。

</td>
</tr>
</table>

点图即可试玩。下载仓库后，直接用浏览器打开 [examples/index.html](examples/index.html) 就能离线体验。

## 怎么描述你的想法

在 Codex 里写下想操作什么、动手时希望看到什么变化，以及需要保留的部分。用你习惯的语言就可以。

**只改一个控件**
~~~text
$design-explorable-web 保留我的台灯详情页。转动黄铜旋钮时，让桌面上的光斑
跟着变亮或变暗。松手就停在选定的亮度。键盘滑杆和旋钮要同步。
~~~

**做一个新世界**
~~~text
$design-explorable-web 做一座云上的气象站，让我拖动视角对准风向袋，
按前进就朝它滑翔。
第一次迎风降落时，把手记里的「轻轻落地」划掉。交付一份离线单文件 HTML。
~~~

**藏一点自己的东西**
~~~text
$design-explorable-web 在缆车里藏一个「0036」。位置你来挑，让经常坐车的人
有机会偶然发现。前面两个零都保留，不要弹窗。
~~~

Skill 会沿用你项目的技术栈和视觉风格。想先诊断手感时，可以明确说「只检查，先别改代码」。想直接体验时，可以要求交付单文件 HTML。

<details>
<summary>手动安装到 Codex</summary>

把整个 [design-explorable-web 文件夹](skills/design-explorable-web/) 放进项目的 `.agents/skills/` 或个人目录 `~/.agents/skills/`。保留 `SKILL.md` 和同级文件夹，已有同名版本时先核对自己的改动。新开会话输入 `$design-explorable-web` 即可使用。

</details>

## 进一步阅读

[单物件交互](skills/design-explorable-web/references/product-object.md) · [手感和惯性](skills/design-explorable-web/references/motion.md) · [拖动视角选方向](skills/design-explorable-web/references/view-course.md) · [重建与测试](docs/build.md) · [组件和授权](THIRD_PARTY.md)

中文专题包括[场景与光影](skills/design-explorable-web/references/scene-craft.md)、[驾驶与环顾](skills/design-explorable-web/references/helm.md)、[场景里的印记](skills/design-explorable-web/references/scene-marks.md)、[发现记录](skills/design-explorable-web/references/discovery-book.md)和[验收清单](skills/design-explorable-web/references/acceptance.md)。
