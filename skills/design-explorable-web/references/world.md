# 自定义场景、物件与交互

本页仅用于在成品中提供场景编辑器。直接描述新环境和玩法时走[自由创作](free-scene.md)与[玩法设计](play-ui.md)。把布景、内容和行为分开。先用一句话说清用户在页面上做什么。例如选择相机型号，旋转检查机身，打开参数，返回原角度。火山只是一份示例。已有产品若用普通列表或滑块更合适，直接使用原控件。

## 从需求交付

1. 把需求整理成「目标 → 物件 → 点击结果 → 如何退出」。将触屏、鼠标、键盘和列表视为同一操作的不同入口。使用用户提供的内容。缺少作品时用明确标注的示例或保持空白。
2. 复制[示例清单](../assets/world/sample.json)到工作目录修改，运行下列命令。仅依赖 Python 3.9+ 标准库，浏览器需要 WebGL 展示三维画面。技能已包含 Three.js 和许可。
3. 从生成页的「自定义」调整环境或编辑物件。关闭面板试玩。保存配置产生 JSON，可再次传给脚本。导出 HTML 保存可离线再编辑的版本，刷新前完成导出。试玩时当前角度、收集和灯光状态不写入。链接仍需网络。

```sh
S="$HOME/.codex/skills/design-explorable-web"
python3 "$S/scripts/make-world.py" 我的场景.json -o 我的场景.html
```

## 一份与火山无关的样例

```json
{
 "title":"灯具试样间",
 "tagline":"LIGHT STUDY",
 "theme":"plain",
 "center":0,
 "colors":{"plain":{"sky":"#172331","rock":"#617589","sea":"#a3ccda"}},
 "objects":[
  {"name":"点亮台灯","x":-5,"z":2,"type":"custom","action":"switch","parts":[
   {"shape":"cylinder","at":[0,0.12,0],"size":[0.94,0.24,1],"color":"#213f50"},
   {"shape":"cylinder","at":[0,1.15,0],"size":[0.08,2,1],"color":"#db9336"},
   {"shape":"cylinder","at":[0,2.26,0],"size":[1.1,1.18,0.51],"color":"#f4bd51"}
  ]},
  {"name":"材料说明","x":4,"z":4,"type":"box","action":"read","text":"试样 A · 黄铜与亚麻。"}
 ]
}
```

- `theme` 选 lava 火山、ice 雪山、moss 森林、plain 展台。每种环境可覆盖 sky、rock、sea 三色。title 为场景名，tagline 为副标题。quiet 为减少动态效果的布尔值。
- `center` 选 auto 跟随环境、empty 隐藏中央地标，或 objects 中从零起的索引。选物件时它会移动到中心放大显示，原坐标保留供切回时使用。
- 物件包括 name、type、action、x、z。地面坐标原点在中心，正 Z 朝前。离原点不超过 8.55，离 (0,−1.74) 至少 4.35，物件中心间距至少 1.55。较大模型另留间距。scale 取 0.4 到 1.65，rotation 为绕竖轴的角度。
- `type` 选 lab 观测站、beacon 信号塔、crystal 水晶、rover 探测车、gate 传送门、pine 松树、rocket 火箭、box 宝箱、board 图片立牌、custom 组合模型。配图 image 可为清单旁的 PNG、JPEG、WebP 或相应 data URL，最大 6 MB。分享前检查图像与元数据，文件内包含原图。
- custom 使用 1 至 100 个 parts。at 是中心位置，Y 向上。size 对 box 为宽高深，对 sphere 为三个半径，对 cylinder 为底半径、高度、顶底半径比。rotate 是 XYZ 弧度数组。颜色用六位十六进制。自定义编辑器可直接改部件 JSON。没有自动生成任意精细模型或导入 GLB 的能力。

|action|操作结果|撤回或退出|
|---|---|---|
|read|打开 text、配图或 HTTPS 的 url|关闭详情或 Esc|
|inspect|推近选中物件并允许旋转|返回原视角|
|switch|点亮物件，显示状态|再点关闭|
|collect|暂时收起，保留物件名称|点放回或从清单放回|
|world|进入 to 指定的环境|返回原视角|

## 扩展其他主题

在项目副本中修改 [stage.js](../assets/world/stage.js) 的 environments、landscape 和 machine。主题自带的景物与可选目标分开，地形变化同步更新可放置区域与脚本校验。新增动作同时更新 [ui.js](../assets/world/ui.js) 的 activate、form、清单与返回逻辑和[生成器](../scripts/make-world.py)的校验。界面结构在 [shell.html](../assets/world/shell.html)，排版在 [style.css](../assets/world/style.css)。用 [orbit.js](../assets/orbit.js) 处理拖动与点选互斥。保留脚本、样式和清单的独立性。复用《风屿》嵌入作品时另看[海岛说明](islands.md)。

## 验收

生成一份非火山清单，测列表和空间入口指向同一结果。移动物件后再旋转，检查坐标不漂移。更换中央地标并测试回退。导出后重开，核对内容、动作和继续编辑。短屏测面板滚动、关闭与放置。使用键盘、减少动态与无 WebGL 环境时检查可访问的内容路径。按[总清单](acceptance.md)注明未实测范围。
