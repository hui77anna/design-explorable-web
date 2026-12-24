# Bruno Simon 的交互为什么容易上手

2026-12-18 在 [实站](https://bruno-simon.com/) 使用桌面内置浏览器，视口 1280 × 720。源码取自 [folio-2025 固定快照](https://github.com/brunosimon/folio-2025/tree/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game)。线上部署版本可能不同。手柄、触摸依据站内说明与代码，未做真机测量。

## 实际走过的路径

- 首屏只照亮一小块场景。开始短句和弯箭头紧挨主体，声音开关就在旁边。点击后主体仍在画面中心附近，周围环境展开。访客在第一次操作前已经认得自己控制的东西。
- 停在原地，把鼠标移到旁边告示板的小标记。先见轮廓扩张，再出现地图名称和回车键图形。视线无需离开目标。顶部另有服务器状态，与场景标签分开。
- 按住 W 约一秒，主体移动、镜头跟上，立体名字的字母和旁边物件被撞散。即使还没打开作品，也看得见自己造成的改变。按 M 后地图覆盖中央，保留周围场景和当前位置，顶部还显示了带进度的成就。实测中通知占到了地图上方空间，移植时要避让。
- 观察局限：鼠标点击热点后未明确确认地图展开，地图的确定证据来自 M 键。未测量原站帧时间或端到端输入延迟。

## 再次实测地图和菜单

同日在[线上站点](https://bruno-simon.com/)用桌面浏览器复查。按 M 后地图独立覆盖画面中央，短边接近视口高度，两侧能看到原场景。图上能辨认当前位置、朝向与 12 个可前往位置。闲置时是白菱形，移到标记上方出现深底地名。实际选过赛道并到达，点图外会收回。另从主界面打开过带分页的菜单。观察到的入口与原生键盘行为分开记录，未测的数据不推断。

迁移到自己的项目时保留打开、发现、选择、抵达与取消的顺序。海岛里的帆船、航线、跳伞选项、键盘选点方式、阻挡处理和具体时间都是独立设计。跳伞属于新增体验。详见[落地方法](spatial-sequence.md)。

## 驾驶时镜头跟什么

2026-12-24 在[实站](https://bruno-simon.com/)的桌面默认模式复查。鼠标斜拖时车和字一起移到画面一侧，按 W 后车平滑回到画面中部。按住 W 分别配合 D、A 转弯，能看见车身相对于路面转动。左键拖动用于平移观察，键盘负责推进和操舵。

- [观察点与拖动](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/View.js#L581-L711)将跟踪位置、取景中心和镜头方位分开处理。[主动输入](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/View.js#L131-L161)能恢复位置跟踪。
- [触屏方向](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Inputs/Nipple.js#L163-L188)与[操舵](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Player.js#L529-L599)依据公开源码核对。未在原站用实体手机测试。

风屿保留位置跟随，按使用者的要求把海面拖动改为旋转观察，松手后船头对准选好的方向。平移、环顾与视角引航可按需求选择，见[接入说明](view-course.md)。

## 从代码核对的机制

下面时间均为动画配置。链接指向具体代码，便于复查。

|机制|实现证据|可迁移的设计判断|
|---|---|---|
|第一句话跟设备走|[Intro](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/World/Intro.js#L125-L192) 按键鼠、触屏、两种手柄选择并缓存引导纹理。[LandingArea](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/World/Areas/LandingArea.js#L103-L118) 连帮助页也定位到相应设备。|首次提示、局部按键和完整帮助从同一份动作映射生成。|
|两条发现路径|[鼠标命中](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/InteractivePoints.js#L349-L383) 与[距离检测](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/InteractivePoints.js#L578-L642) 都能激活热点。移动超过 0.2 世界单位或被要求重测时，选 2.5 单位内最近的可用点。|同个结果允许主动指向和路过发现。移植时按自己的尺度定范围，添加退出余量。|
|先响应，再读字|[展开](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/InteractivePoints.js#L425-L451) 立即设为打开，轮廓弹性变化 1.5 秒，标签延后 0.2 秒展开 0.6 秒，符合条件的键帽延后 0.6 秒出现。[触发](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/InteractivePoints.js#L514-L526) 用 0.1 秒加强轮廓，回调直接执行。|标记、文字、键帽有不同节奏。动画仍在播放时就能操作，这是最值得保留的细节。|
|镜头能看远也能回来|[View](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/View.js#L635-L734) 区分跟踪点、平滑焦点和镜头半径，磁吸强度随距离变化。跟踪且高画质时按焦点速度调整缩放，再平滑。特写混合位置和旋转。|允许短暂偏离，速度高时给前方留空间。停下后保留用户缩放基准。|
|触控有力度|[Nipple](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Inputs/Nipple.js#L169-L188) 把内外圈之间的距离转成 0 至 1 的量。[Player](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Player.js#L555-L599) 把方向差转换成转向。[物理步长](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Physics/Physics.js#L243-L263) 取缩放后的帧间隔。|方向、力度和镜头解耦。固定步长是可选的移植策略。|
|结果有自己的操作模式|[ProjectsArea](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/World/Areas/ProjectsArea.js#L1297-L1408) 进入时切换输入、暂停载具、收起热点、开放翻页与外链；退出恢复漫游，延后恢复热点。[特写](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/View.js#L450-L458) 进约 1.5 秒、退约 1 秒。|镜头动画、内容可用和输入权限分开管理。短任务网页可以明显缩短特写。|
|意外也有出路|[Player](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Player.js#L345-L409) 倒置约 3 秒再次判断，已回正则取消，另有脱困按钮。[Notifications](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Notifications.js#L59-L82) 排队显示，并在有待处理项时检查重复 ID。|只在仍然受阻时提供帮助。重置位置和清空进度必须分开。|

原站自述使用 Three.js、Rapier、Howler.js。直接操纵、延后揭示、动作与视角解耦均可在普通 HTML 里实现。下方配套文件中的调校值、中文文案、直达列表、无障碍方案均为迁移建议。

## 发现、完成标记与通知横线

2026-12-19 在[线上站点](https://bruno-simon.com/)用桌面内置浏览器复核，视口 1280 × 720。观察范围是本次操作路径和下面的固定版本源码。线上版本、活动和其他隐藏事件可能变化。

1. 从菜单奖章页查看 Honk，初始为 0/10。返回驾驶，分两次各按 H 五次。第一组后重开列表，看到 5/10，总数不变。第二组后上方短通知有名称、完成勾、10/10 和动作说明。可保持操控。
2. 悬停时通知上沿的细线暂停缩短。点通知能到成就页，列表完成项的标题变绿，有勾和填满的进度条，总数增加一。刷新重新进场，已完成项和总数保留。
3. 这个路径里没有看到横线划过文字本身。通知上沿是倒计时，列表行下方是累计进度。无法据此排除其他路径或旧版本曾经使用划线。手写划过动作、保留标题和未发现线索是本 Skill 依体验偏好增加的表现。

### 源码交叉核对

- [进入区域和瀑布后的触发](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/World/Areas/AchievementsArea.js#L323-L341)体现自然经过空间即可产生记录。这项为源码核对，本轮实站操作选择鸣笛。
- [存储与静默初始化](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Achievements.js#L23-L71)从本机恢复。数字和去重集合分别处理。[进度更新](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Achievements.js#L317-L367)更新本次进度与条宽，跨过阈值才首次完成。
- [通知和点击入口](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Achievements.js#L408-L478)传入四秒时长和打开列表的回调。[计时实现](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Notifications.js#L132-L172)在非触屏悬停时暂停，用剩余时间占比改变上沿宽度。比对[列表样式](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/style/achievements.styl#L108-L167)和[通知样式](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/style/notifications.styl#L46-L111)。

### 审核已有预览时的判断

例如过月门时弧形字和粒子亮起，几秒后可以再次触发。仅凭这种现象只能确认现场反馈。打开手记检查记录总数和部分进度，刷新确认是否恢复，再次触发核对去重。详见[复验路径](discovery-book.md)。
