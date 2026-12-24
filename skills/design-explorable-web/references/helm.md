# 跟随镜头与独立环顾

根据用户的描述确定一次拖动的结果。「松手就往看的方向转」用[拖动转向](view-course.md)，在场景空白处和主体上都能直接操作。镜头跟随位置，松手时只记一次方向，主体对准它。把环顾、跟随和选方向作为实现时可选的行为，只有需要多套操作时才提供切换入口。

若明确需要平移查看远处地标，拖动空白处移动取景中心，拖主体改变方位和高低。恢复移动时只收回取景偏移。进入另一种驾驶方式要有明确操作。参见[视角与平移](view-course.md)中的 `createFocusPan`、`createTravelFrame` 和 `hold` 模式。

以下用开船演示 `createHelm` 的基础跟随和独立环顾。表中的回正时机适用于仅环顾。选择视角引航时，等待前进或正在转向的镜头都不应被拉回旧方向。

遇到「开起来方向不对」先把船头转到画面下方，按住前进，再单独按左、右和倒退。观察到底是按键映射错了、镜头只跟位置，还是摇杆把旋转中的画面又当成了输入。以下数值取自《风屿》，用于试调，其他项目按载具速度和画面留白重测。

## 一次只让一个操作决定方向

|时刻|载具|镜头与反馈|
|---|---|---|
|出发、地图传送、起跑、落地|先确定真实位置和船头方向|用新朝向初始化船尾机位。开场可用展示角度，交给玩家时船头朝画面上方|
|按键、摇杆或自动航行|控制前进量和转向量|跟随船的位置。拖过阈值后立即把方位与俯仰交给手势，保留滚轮缩放、双指捏合和扭转，禁止误触点选|
|松开按键或摇杆|船体可继续滑行，舵尽快回中|停船时保留手动观察角度，下一次出发自动跟回。若仍在行驶，松开观察手势约 1.35 秒再开始跟回。等待中再拖动会打断回正|
|从侧面或正面重新驾驶|立即给动力，即使镜头朝向船头也不延迟|清掉自由旋转惯性，从当前可见角度沿短弧回到船尾。保留用户缩放。选择「保持视角」时维持所选方向，按 C 再跟随|
|倒退、原地打舵、撞岸|本例的 A 始终把船头转向左边，D 向右。S 只改变行进方向|朝向取自船头，忽略速度符号、海浪和碰撞导致的摇晃。零速和倒退都能稳定转向|
|复位或离开|C 仅回正镜头，R 另管重置位置|菜单暂停时清输入，退出独立体验时恢复原角度。完成传送时根据新船头重建机位|

首次提示可写「航行中可拖动环顾 · C 回正」或「左手摇杆 · 右手环顾」。完成第一次操作后收起。让回正按钮有清楚的名称，如「回到船尾视角」。不额外弹窗或配音。

## 从坐标到手感

1. 明确局部前方。若船头在地面上的单位向量是 `(sin h, cos h)`，且相机方位角表示从目标指向镜头的向量，船尾角为 `wrap(h + π)`。模型以 −Z 为前方时先换算。用 `atan2(sin a, cos a)` 把角差收进 ±π。连续转圈始终按小角差更新。
2. 摇杆归一化后每轴独立留出约 13.5% 死区，再将剩余行程线性映射到 0–1。屏幕 y 向下时用 −y 控制进退。这里正航向角代表向左转，用 −x 控制转向。横推可以原地掉头，斜推能边走边转。按住前进时轻微横向漂移不应持续偏航。
3. 先更新真实航向，再用临界阻尼弹簧追踪船尾。示例自然角频率为 11.6 rad/s，匀速转弯时的等效滞后约 2/11.6 秒。每个物理子步按秒做解析积分，跨越 ±π 取短弧。大角度回正时将参与计算的角差限制在 ±2 × max(2.22, 1.26 × 船头角速率) / 11.6 内，避免从正面甩回船尾。俯仰单独限幅。减少动态时直接对准。
   - 转向倍率为舒缓 0.76、标准 1、灵敏 1.36，默认舒缓。手动操舵起步、回中、反向的半衰期分别为 36、19、16 ms。持续转弯仍晕时，先降转向倍率。只加大镜头滞后会让船头偏出画面，却无法降低持续旋转的速度。
   - 保持前进和转向约一秒，舒缓档常速时船头领先镜头约 15°。松舵半秒后应接近对齐，观察是否越过船头又摆回来。航行拖动沿用自由视角的位移增益，松手惯性衰减系数最低为每秒 11，避免惯性和自动回正互相拉扯。
4. 镜头中心可用位置加约 0.19 秒速度前瞻，再以约 77 ms 半衰期跟随。下方留出足以看清船尾的空间，上方看得见目标。速度附加拉远与手动缩放分开，撞击减速时单独平滑拉远量。高塔挡住船时可按距离抬高机位，保持方位角稳定。自由观察时交还俯仰控制。
5. 从船尾实际看一次。检查灯、树冠、角色背包或船帆是否挡住首个目标。优先调整物件间距和主体姿态，必要时用[局部轮廓](physical-contacts.md)标出被挡住的部分，保留场景地形。

## 仅环顾的接入示例

使用[自由视角控制器](../assets/orbit.js)和[跟随控制器](../assets/helm.mjs)。后者只需要角度、输入和时间，不依赖渲染器。单文件交付时由打包器内联两个模块。

~~~js
import './assets/orbit.js'
import { createHelm, helmInput, sailingPose, sailStep } from './assets/helm.mjs'

// driver.d 提供 heading 和 speed。driver.step(dt,input,time,reduced) 更新它们。
// elevation 返回可选的局部俯仰补偿，单位为弧度。无高障碍物时返回 0。
const elevation = () => 0
const orbit = createExplorableOrbit(sailingPose(driver.d.heading, elevation()))
const helm = createHelm(orbit, elevation)
orbit.resize(width, height)

function update(dt, time, keys, stick, routeCommand) {
  const manual = helmInput(keys, stick) // 摇杆释放后传 null
  const brake = keys.has('KeyB')
  const steer = manual.turn || manual.thrust || brake
  if (steer) routeCommand = null // 同时让上层清掉旧路线
  const cmd = routeCommand ? {...routeCommand, pilot:true}
    : {...manual, brake, boost:keys.has('ShiftLeft')}
  const step = Math.min(.05, Math.max(0, dt))
  const n = Math.max(1, Math.ceil(step * 120))
  for (let k = 0; k < n; k++) {
    sailStep(driver, helm, cmd, step/n, time, orbit.config.reduced)
  }
  return orbit.tick(step) // 一帧一次，渲染器读取该姿态
}
~~~

- 把场景指针交给 `helm.down / move / up`，参数和返回值与 [orbit 的手势接口](orbit.md)一致。滚轮仍交给 `orbit.wheel`。只在 `helm.up` 返回 `tap` 时做点选。摇杆单独捕获自己的指针。
- 按键、摇杆变化时同步调用 `helm.request(heading, engaged)` 更新控制权，避免同帧松键后立刻拖动被旧状态吞掉。整次指针被取消时调用 `helm.cancelGesture()`。切后台或进入菜单时调用 `helm.cancel()`，同时清按键、摇杆和临时导航。
- 用 `helm.setKeep(true)` 保持当前角度，`helm.setKeep(false)` 恢复默认策略。回正用 `helm.center(driver.d.heading)`，保留动力与自动路线。传送先用 `helm.cancel(true)` 取消旧输入与手动观察状态，移动主体，再调用 `orbit.restore(sailingPose(driver.d.heading, elevation()))` 并同步镜头中心。跳伞等独立体验可单独保存和恢复 `orbit.snapshot()`。
- 将 `createHelm` 交给 `withViewCourse` 后，改用 `setMode("view")`、`setMode("look")` 或 `setMode("hold")`。每个物理子步先调用 `resolve`，详见[转向示例](view-course.md)。
- 执行 `node scripts/check-helm.mjs` 回放基础跟随，选向时加测 `node scripts/check-view-course.mjs`，再按[验收清单](acceptance.md)实操。回放无法判断屏幕上的可见性、帧率和真机触控延迟。
