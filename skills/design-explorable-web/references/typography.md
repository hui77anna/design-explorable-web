# 英文手写、中文题字和读得清的动作

以《林间手记》为例。英文动作词保留高瘦手写笔形，中文题字和说明独立设计。用真实字符检查笔画、基线、换行和阅读距离。项目已有字体及品牌要求优先。

## 先把字放回动作里

|位置|文字如何工作|校准起点|
|---|---|---|
|开场|一个动词，紧邻可操纵对象。箭头落向实际动作处。鼠标、触屏和键盘都能开始|保留 Amatic SC Bold 的高瘦笔形，英文按词分两行，动作词略大。中文可用「点此起飞」「轻触启航」等自然短句，单独量宽和画箭头|
|物件旁|只给可做的事，把键帽当作独立元素。焦点或靠近才展开|MAP、SHOP 用 29–34 px。相同空间可用 18–23 px 的「地图」「进屋」。宽度随文字增加，留出图标和内边距|
|飞行手记|英文保留熟悉的轮廓，中文标题成为能单独阅读的题字。行动和按键一行一组|英文 35–42 px，中文 23–26 px、行高 1.35、字距 .1em。原例用两行自然语句交代采集和交换，操作提示按设备分版|
|新发现与记录|发现名有想象力，下一行直接写出实际完成的事。如果未完成，只在主动翻开时显示暗示|标题 19–22 px，动作 15–16 px，划线只落在动作上。图标、勾和读屏完成状态共存。累计数字在右侧固定对齐|
|数量、快捷键、长段落|进度要能对照，修饰不抢注意。键帽用熟悉的字形，长说明按阅读距离调整|数字试等宽数字或清晰衬线，按键 13–15 px。中文短注 16–19 px、行高 1.45–1.65。长篇内容改用易读正文字体|

让中文有自己的节奏。例「拨开云层」配「看见风塔」比长串操作说明更适合窄屏。英文间距、旋转和逐字弹跳只在适用的字形上使用。汉字不强制窄体、不机械地拉开字距。数字、单位和快捷键不跨行。标题过长先精简，次选两行重排，正文按标点断句。保持对应热区和无障碍名称完整。

## 直接使用配套字体

在 Skill 目录执行。新项目含 `shell.html`、`scene.json`、`scene.js`、`interaction.js`，样片本身已内嵌，无需重复处理。

~~~sh
python3 scripts/embed-hanzi.py 项目目录 --quill
python3 scripts/pack-scene.py 项目目录 --play-ui --discoveries -o 新体验.html
~~~

- 安装了 Python 的 fontTools 时按文案裁剪。没有该依赖时自动使用内附的常用字库，检查覆盖并内嵌约 2.2 MB 的 WOFF，输出 HTML 会较大。已有内嵌字体的成品及第二步无需该依赖。它只改目标项目的 shell.html。英文取自[样片](../assets/moonwood/shell.html)内的 [Amatic SC Bold](https://github.com/googlefonts/AmaticSC) 和许可，CSS 名为 Quill，字重 700。已有英文样式时可不加 `--quill`。
- 中文取自 [霞鹜文楷 Medium](https://github.com/lxgw/LxgwWenKai) 的常用字网页子集 [GroveNotes](../assets/type/GroveNotes-base.woff)，附[许可与版权](../assets/type/GroveNotes-OFL.txt)。包含 7171 个码位，进一步按四份文件中的汉字和标点裁剪。家族名已重命名，按 400 使用。限制 unicode-range，避免改掉已有英文和数字。保留两份 OFL 声明。
- 改文案后重跑第一步。动态字用 `--extra '还需的汉字'`。提示缺字时用 `--font 路径/完整静态字体.ttf --license 路径/许可.txt` 指定有授权的完整字库。未预知的姓名、外部内容、繁体和其他语言保留合适的系统回退。纯英文无需中文裁剪，可从样片提取 Quill 规则及对应版权注释。
- 先实际加载字体再计算 Canvas 贴图、SVG 标签边界与换行。字体加载失败也保留入口。下列类名需接到项目里的真实元素。

~~~css
:root {
  --pen: GroveNotes, "Kaiti SC", STKaiti, "Noto Serif CJK SC", serif;
  --sign: Quill, "Arial Narrow", sans-serif;
}
.sign {font: 700 40px/1 var(--sign); letter-spacing: .03em}
.caption {font: 400 25px/1.35 var(--pen); font-synthesis: none; letter-spacing: .08em}
.note {font: 400 17px/1.55 var(--pen); line-break: strict; text-wrap: pretty}
.progress {font: 16px/1.4 system-ui,sans-serif; font-variant-numeric:tabular-nums}
~~~

## 一笔写过

[样片交互](../assets/moonwood/interaction.js)中查找 `inkLine`、`showDiscoveries` 与 `discoveries`。短笺上的发现名用约 650 ms 揭开，至 820 ms 再沿动作文字宽度画一条约 540 ms 的手绘曲线。让两端稍有起伏，保持笔触纤细，别盖住笔画。通知退场后在手记保留终态，关闭动态时文字、勾和线一次出现。触发与队列见[记录规则](discovery-book.md)。

验收时单独比较中英文。先用断网冷启动检查真字形、替代字和按键基线，再看 320–390 px 竖屏、横屏低高度、桌面与大字号。检查地标名、商店已购与缺额、手记已划线和未发现两种状态。检查明暗背景和长标题，避免边缘、键帽或手势碰撞。若长句换行，分行画线或保留对勾并移动动作到下一行。
