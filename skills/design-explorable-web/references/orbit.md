# 拿起就能转的 3D 视角

[三维调校台](../assets/orbit-lab.html)用 CSS 立体相机展示操控。[orbit.js](../assets/orbit.js)只计算姿态，可接入 Three.js、Canvas 或其他渲染器。以下起点取自《风屿》的全景与特写。按展品大小、镜头距离、屏幕宽高试调，别把项目数值当成参考站参数。

## 先让手势有确定的结果

先分清当前谁在控制方向。下面的手势表用于自由观察。可以移动的主体先区分[拖动选方向](view-course.md)和[行进中只环顾](helm.md)。前者在松手并有移动输入时锁定世界方向，后者沿原方向继续。两者均保留环绕、俯仰和缩放。拖动取消点选，保留键盘或摇杆驾驶。

|阶段|做什么|避免什么|
|---|---|---|
|可操作|场景、模型、名称共用一套按下逻辑。保留直达列表、复位和键盘入口。|先找「进入 3D」才准拖动，或把工具栏也变为拖动热区。|
|按下|捕获 pointerId，记录点选候选与起点，立即给抓手光标，停止自动旋转和旧速度。|按下就开详情，转动后误触名称。|
|越过阈值|以起点为圆心，鼠标或笔 5、触屏 9 CSS px。首步吃进全部位移，之后读相邻差。撤教学、悬停、彩蛋和点击候选。|首步跳动、持续重置动画、按每帧累加总位移。|
|第二指加入|记录中点、间距、方向，清单指速度和点选。第三指忽略。少一指后以剩余手指当前位置重新起算。|双指变单指时飞走、抬手误开详情。|
|松开|只让未拖动的主键轻点进入命中检测。拖动后缓停，重投影标签，可等约 195 ms 再恢复自动提示。|再派发一次原生点击，或释放后强行吸回某个角度。|
|失焦、取消、转场|清空指针和按键、惯性、临时提示与计时器。重设帧时钟。|恢复前台后补跑离开时长，或让过期结果盖住新页面。|

## 阻尼和跟手程度分开调

以局部 CSS 尺寸 W、H 计算，角度用弧度，速度用弧度每秒。保持世界上方固定。向右拖时物体正面向右，向下拖时看到更多顶部。

~~~js
const dx = (lastX - x) * clamp(5.9 / W, .004, .011) * sensitivity
const dy = (y - lastY) * clamp(3.2 / H, .0025, .0067) * sensitivity
// 每次都转动。仅估算松手速度时，把不足 8 ms 的同向样本汇总成 sumX、sumY。
const elapsed = Math.max(.008, (stampMs - sampleStartMs) / 1000)
vx = .38 * vx + .62 * clamp(sumX / elapsed, -4.7, 4.7)
vy = .38 * vy + .62 * clamp(sumY / elapsed, -2.3, 2.3)
~~~

- 直接把 dx、dy 加到目标角，水平可无限转。显示角追目标用最短差 `atan2(sin(diff), cos(diff))`，避免从 179° 跳到 −179° 时绕远路。全景俯仰限于 0.048–1.495，初值 0.676，窄竖屏可试 0.86。特写限于 0.025–1.49，平视、斜看、俯看可从 0.034、0.48、1.29 开始。触顶只清垂直速度，横向继续。
- 松手距最后一次有效位移超过 **75 ms** 时清零，否则用指数衰减。每帧取 `dt = min(0.05, 秒差)`，`a = exp(-k * dt)`，先把 `v * (1 - a) / k` 加到目标角，再令 `v *= a`。从 k = 5.6 开始，两轴绝对速度之和低于 0.009 时刹停。k 越大，滑得越短。新按下截住眼前的角度。位移与旧速度的点积小于零时清除旧速度和累积位移，立即采用新方向。
- 画面每帧靠近目标的比例为 `1 - 2 ** (-dt / 半衰期)`。全景水平拖动 12 ms、松手 45 ms。俯仰与特写水平用拖动 14 ms、滑行 43 ms、低速收尾 89 ms，分界速度和为 0.06。减少动态时直接到目标，关掉滑行和非必要镜头运动。
- 手慢半拍先减拖动半衰期，转不够再增 sensitivity。松手晕先增 k，再降速度上限。区分事件频率和显示刷新率。若合并的硬件样本分隔不足 8 ms，先按时间窗汇总位移，别给每个子样本强加 8 ms。

## 放大时别让取景漂走

- 滚轮按 deltaMode 换算像素，行乘 16、页乘 H，再取 `zoom *= exp(-clamp(px,-140,140) * .0019)`。仅在可操控的场景里消费滚轮，浏览器缩放快捷键和详情滚动照常。全景以主体居中，0.77–2.05 倍。特写 0.68–1.95 倍，按钮每步乘或除 1.16。双击可在 1 与 1.73 倍间切换。连击彩蛋和双击缩放分给不同目标。
- 特写先限幅再求 `q = 新倍率 / 旧倍率`，令 `u = x/W - .5`，`offsetX = (offsetX + u) * q - u`，纵轴同理。这样光标下的局部保持相对稳定。仅放大后允许右键或 Shift 平移。限制中心偏移到 `±0.48 * max(0, zoom - 1)` 内，按长宽比再收窄，退到原大时回中。
- 双指间距下限 20 px，用新旧距离之比绕**旧中点**缩放，再扣掉中点位移除以视口尺寸。双指扭转只加最短角差。全景可将中点纵移映射为俯仰，特写留给平移。特写缩放和偏移共用半衰期，抓住时 12 ms、松手 99 ms。全景滚轮可试 106 ms。
- 切换较远目标时，可在约 0.84 秒内用 smoothstep 移动中心，沿 `sin(πt)` 临时升高和拉远，俯仰封顶 1.485。新操作可中断。窄屏先扣除标题、返回和底部工具占用，再用主体宽高求容纳它的最小视野。

## 接线与还原

引入同目录的 orbit.js。用容器的 getBoundingClientRect 换成本地坐标，不乘设备像素比。控制区外保留页面原生手势。完整事件绑定见[可运行示例](../assets/orbit-lab.html)。

~~~js
const orbit = createExplorableOrbit({detail:true, pitch:.48})
orbit.resize(W, H) // 首次与容器尺寸改变时调用
// down(id,x,y,e.timeStamp,e.pointerType,pan) 返回 true 再捕获指针
// move(id,x,y,e.timeStamp) 返回 null、orbit、pan 或 pinch
// up(id,e.timeStamp) 只有返回 tap 时才考虑点选
// wheel(e.deltaY,e.deltaMode,x,y) 或 zoomTo(倍率,x,y)
// pointercancel、blur、切后台时 cancel()，丢失捕获前检查 owns(id)

function placeCamera(camera, center, distance, baseHeight, dt) {
  const {yaw:a, pitch:p, zoom, offsetX, offsetY} = orbit.tick(dt)
  const r = distance * Math.cos(p)
  camera.position.set(center.x + Math.sin(a)*r, center.y + Math.sin(p)*distance,
                      center.z + Math.cos(a)*r)
  camera.aspect = W/H
  camera.zoom = 1
  camera.fov = 360/Math.PI * Math.atan(baseHeight/zoom/(2*distance))
  camera.setViewOffset(W,H,offsetX*W,offsetY*H,W,H)
  camera.lookAt(center)
  camera.updateMatrixWorld()
  // 再做遮挡、文字投影和绘制
}
~~~

不要让另一套相机控件同时写姿态。每帧只 tick 一次。打开详情前用 `orbit.snapshot()` 保存**当前可见值**，另存中心、距离、来源、焦点和作品 ID。返回时 `orbit.restore(saved)` 立即还原，`restore(home,false)` 可平滑复位。关闭惯性只改 `orbit.config.inertia`，减少动态用 `orbit.config.reduced`。检查自动环绕另有显式暂停。

在调校台用「复制参数」取出当前镜头配置。把它交给下一次制作，或在载入控制器后赋给变量。保留目标设备对减少动态效果的偏好。

从技能目录执行 `node scripts/check-orbit.cjs` 做数值回放，随后按[验收清单](acceptance.md)实操。回放只覆盖数学与状态，设备延迟、触控冲突、模型遮挡需要在目标环境确认。
