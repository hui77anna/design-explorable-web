# design-explorable-web

用一句话描述你要做的界面和希望用户完成的动作。可以只调现有页面上的一个控件，也可以设计一件能直接操作的 3D 产品，或做一个能自由探索的世界。

**[转动海岛 CD](https://explorable-web.github.io/island-fm/)**　·　[浏览交互画廊](https://explorable-web.github.io/)　·　[安装与用法](#使用-skill)　·　[下载完整 ZIP](https://github.com/hui77anna/design-explorable-web/archive/refs/heads/main.zip)　·　[查看 SKILL.md](skills/design-explorable-web/SKILL.md)

[![海岛 CD 的盘面上有一座灯塔、两棵椰树和一艘小帆船](examples/art/island-fm.jpg)](https://explorable-web.github.io/island-fm/)

## 一张 CD 就能用的播放器

[Island FM · 海盐汽水](https://explorable-web.github.io/island-fm/) 只放了一首歌。轻点 CD 播放，沿盘面拖动，顺时针前进，逆时针回退。转一圈对应 8 秒。松手时确定进度，盘面带着惯性继续转。拖空白处换个角度，滚轮或双指缩放，按 R 复位。

> $design-explorable-web 只做一个海岛风的单曲播放器。一张 CD 上有立体灯塔、椰树和小帆船。拨动盘面找进度，松手带惯性。保留播放和进度条，交付独立 HTML。

换一个使用场景，也可以只指定某个细节。

> $design-explorable-web 保留我的灯具详情页。只让台灯的旋钮可以拖动调光，数字、灯罩和桌面上的光斑同步变化。松手停在选定亮度，拖空白处观察灯具。

[单物件的设计与手势取舍](skills/design-explorable-web/references/product-object.md) · [CD 源码](examples/island-fm/src/) · [单文件播放器](examples/island-fm/index.html)

## 四个探索场景

打开[交互画廊](https://explorable-web.github.io/)即可操作。离线体验请下载完整 ZIP，解压后打开 `examples/index.html`。每个示例的 HTML 也可以单独复制。完整场景需要支持 WebGL 2 的浏览器。

| [风屿 · Wind Isle](https://explorable-web.github.io/wind-isle/) | [月萤之森 · 林间手记](https://explorable-web.github.io/moonwood/) |
| --- | --- |
| [![风屿的帆船与木码头](examples/art/wind-isle.jpg)](https://explorable-web.github.io/wind-isle/) | [![林间的扫帚和发光的小径](examples/art/moonwood.jpg)](https://explorable-web.github.io/moonwood/) |
| 按 W 出航，用 A、D 转向，碰一下浮标。按 M 打开海图，选 Piano 去琴键岛。 | 骑扫帚从星菇旁掠过，去橡果树屋换一件道具。按 J 回看划掉的发现。 |
| **[铃礁湾 · Bell Reef](https://explorable-web.github.io/bell-reef/)** | **[星环港 · Halo Station](https://explorable-web.github.io/starport/)** |
| [![潜艇向珊瑚礁驶去](examples/art/bell-reef.jpg)](https://explorable-web.github.io/bell-reef/) | [![星环港的飞船与轨道](examples/art/starport.jpg)](https://explorable-web.github.io/starport/) |
| 驾驶潜艇穿过拱门，轻碰浮铃，或向鱼群发出声呐。六项发现可以分几次完成。 | 驾驶飞船穿过星环，推开货箱，再从星图去维修船坞更换涂装。 |

想看一个动作如何变成一条发现，可以在森林里穿过月门，或在海底碰响铜铃。按 J 打开手记，刷新后再走一次，看看记录是否保留、是否重复计数。星环港的状态只保留到刷新。

## 使用 Skill

1. 只复制 [skills/design-explorable-web](skills/design-explorable-web/SKILL.md) 整个文件夹到使用环境的技能目录。使用本地 Codex 时，可放在 `~/.codex/skills/design-explorable-web/`。确认其下直接包含 `SKILL.md`、`agents/`、`assets/`、`references/` 和 `scripts/`。已有同名版本时，先对照自己的改动。
2. 在新会话点名 `$design-explorable-web`，告诉它想做什么、需要保留什么、交付什么。不必预先选场景或提供配置文件。也可以在当前仓库里直接请 Codex 阅读上述 SKILL.md，按里面的相对路径工作。
3. 让 Codex 完成一次真实操作并报告验证情况。如果只要分析，可以明确要求只读检查。若项目已有交互，说明哪些状态、样式或链接需要保留。

**做一个新世界**

> $design-explorable-web 做一间云层上方的气象站，让我驾驶滑翔翼穿过气流，修好测风仪。远处用风向袋暗示路线。第一次对准风向时，给一条能在手记里回看的发现。支持触屏和键盘，交付离线单文件 HTML。

**设计物件的反馈**

> $design-explorable-web 在雪原上放一排风铃。滑雪经过时，近处的铃铛先摆动，远处的晚半拍。第一次连续碰响三个时写下「风经过了」，让这句话在手记里划掉。拖动镜头时不要抢回视角。

**诊断一次已有交互**

> $design-explorable-web 只检查这个项目。为什么开船转弯时会晕，拖动后又突然回正？顺便核对彩蛋有没有真正保存。请列出实际触发路径、当前代码依据和未验证项。

Skill 提供设计方法、参考实现和可组合的工具。Codex 根据描述编写新模型、场景和玩法。打包脚本负责把已写好的项目合成 HTML。把新的物件、规则或动作直接说出来即可。

## 把自己的彩蛋藏进场景

说出要藏的内容就行。Skill 会根据物件用途、玩家路线和现有动作选择位置与显露时机。你也可以指定藏法、难度，或要求保密。试试这些说法。

> $design-explorable-web 把「见字如晤」藏在这间旧书店里。地方你选，发现时不要弹窗。

> $design-explorable-web 给我的缆车站藏一个「0036」，保留两个零。想让经常坐车的人偶然发现它，别提前告诉我在哪。

> $design-explorable-web 把我上传的海鸟标志藏进陶艺工坊，找个能自然露出它的动作，保留原图比例。第一次发现时记进手记。

新项目默认不带示例里的个人标记。只想藏在物件上时，不需要成就系统。复用已有场景时，也可以直接说“把原来的印记换成我的”或“去掉这处彩蛋，保留原操作”。详见[选址、触发与验收](skills/design-explorable-web/references/scene-marks.md)。Three.js 项目可给打包器加 `--scene-marks`，按需内联[文字和图形贴花工具](skills/design-explorable-web/assets/scene-mark.js)。

## 两种海岛怎么改

- **风屿**用 `--scene-only` 生成纯场景。可在[场景配置](examples/wind-isle/scene.json)中更改标题和帆船标记，保持 `items` 为空数组。琴键岛和风筝岛提供可旋转的模型及光照控制。
- **[星潮湾](https://explorable-web.github.io/tideglass/)** 保留独立试玩入口，沿用航行、跟随镜头和碰撞，重新设计了码头、八个地标和航道。[场景配置](examples/tideglass/src/book.json)指定标题和标记，[scenery.js](examples/tideglass/src/scenery.js)负责建模，[build.py](examples/tideglass/src/build.py)放置泊位、礁石、货箱和触发点。更换模板版本时，要重新检查接入点和泊位。

> $design-explorable-web 沿用风屿的驾驶手感，做一座水上集市。船经过时带动挂在摊位上的彩旗，停靠后可以拖动观察摊位，关闭特写后回到原船位。交付独立 HTML 和源码。

## 源码和重建

| 示例 | 从这里开始 |
| --- | --- |
| 海岛 CD | [交互与渲染](examples/island-fm/src/) · [播放与进度](examples/island-fm/src/audio.js) |
| 风屿 | [场景配置](examples/wind-isle/scene.json) · [海岛模板](skills/design-explorable-web/assets/wind-isle.html) |
| 星潮湾 | [场景与布局](examples/tideglass/src/) |
| 月萤之森 | [通用森林样片](skills/design-explorable-web/assets/moonwood/) · [画廊版构建](examples/moonwood/build.py) |
| 铃礁湾 | [潜航项目](examples/bell-reef/src/) · [制作过程与验收](docs/bell-reef.md) |
| 星环港 | [太空基地项目](examples/starport/src/) |

以下命令从仓库根目录运行，使用 Python 3.10 或更新版本。重建示例不需要网络。打包器会保留已有输出，重试时换一个空闲文件名。

~~~sh
S=skills/design-explorable-web
python3 examples/island-fm/src/build.py -o island-fm.html
python3 "$S/scripts/make-islands.py" examples/wind-isle/scene.json --scene-only -o wind-isle.html
python3 examples/tideglass/src/build.py -o tideglass.html
python3 "$S/scripts/pack-scene.py" examples/bell-reef/src --discoveries -o reef.html
python3 examples/moonwood/build.py -o forest.html
python3 "$S/scripts/pack-scene.py" examples/starport/src -o orbit.html
~~~

海岛 CD 的交互拆在 [interaction.js](examples/island-fm/src/interaction.js)，立体模型和光盘反射见 [scene.js](examples/island-fm/src/scene.js)。改动音乐时替换同目录下的 `sea-salt.mp3`，一并改曲名与初始时长。播放时采用文件的实际时长。

画廊版月萤之森在临时目录里装上专属门牌。需要一份没有门牌的森林时，使用 `python3 "$S/scripts/pack-scene.py" "$S/assets/moonwood" --play-ui --discoveries -o forest-base.html`。这两种构建都保留原有玩法。

以铃礁湾为例，按改动内容选择源文件。

- 在 [scene.json](examples/bell-reef/src/scene.json) 修改地标、文案和记录定义。新世界要换独立的存储键。条件变化时换对应条目 ID 或迁移旧记录。
- 在 [scene.js](examples/bell-reef/src/scene.js) 创建形体、材质、光和场景。改位置时一起检查碰撞、落点和海图。在 [interaction.js](examples/bell-reef/src/interaction.js) 定义控制、物理、事件与界面。裁切、波纹、手记不以帧率决定完成与否。
- 在 [shell.html](examples/bell-reef/src/shell.html) 修改控件与排版。改中文后先运行 `python3 "$S/scripts/embed-hanzi.py" examples/bell-reef/src --quill`，再打包。有 fontTools 时自动裁剪，否则内嵌随附常用字库。缺字时看[字体说明](skills/design-explorable-web/references/typography.md)。仅将可信源码交给打包器。

## 铃礁湾操作速查

![铃礁湾的开场与手写提示](docs/cover.jpg)

点击 **CLICK TO DIVE**。顺着鱼群开一段，试试轻触航道上的浮铃。浮铃会先摆动，随后出现一张手写短笺。点短笺可以翻开手记。错过了也能按 J 回看。你可以直接去其他地点。

| 想做的事 | 键鼠操作 | 触屏操作 |
| --- | --- | --- |
| 航行和转向 | W、S 进退，A、D 转向，按住 Shift 加速 | 左下摇杆 |
| 上浮、下潜 | ↑、↓ | 右侧箭头 |
| 环顾和缩放 | 拖动、滚轮，C 回正 | 拖动、双指缩放，菜单可回正 |
| 向附近发出声呐 | 空格或点击 PING | 点 PING |
| 海图、手记、日夜 | M、J、T | 右上角的地图、书本和太阳 |
| 暂停或回港 | Esc 打开指南，R 回港 | 打开菜单，点回港 |

手记进度只保存在当前浏览器和当前来源，单独文件的存储行为随浏览器变化。存储受限时只保留当次发现。需要固定来源时，在仓库根目录执行下列命令，浏览器打开 [本机示例](http://127.0.0.1:8765/)。结束时按 Ctrl+C。

~~~sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory examples
~~~

## 验证

`python3 verify.py` 核对首页五个入口和封面图，检查两个航行示例的内容，再重建六份 HTML 并逐一比对。星潮湾保留独立链接和源码。完整检查需要本地 Python 和 Node.js，示例本身用浏览器即可打开。自动化检查覆盖镜头、物理输入、发现记录和打包，画面、手感及触屏仍需实际操作。

[海底世界怎样从零做出](docs/bell-reef.md) · [场景精度与开场](skills/design-explorable-web/references/scene-craft.md) · [自然发现记录](skills/design-explorable-web/references/discovery-book.md) · [验收清单](skills/design-explorable-web/references/acceptance.md) · [第三方组件与授权](THIRD_PARTY.md)
