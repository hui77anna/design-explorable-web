# 可选的物件文字彩蛋

这里处理短时的世界反馈。`wordArc`、连击或冷却只能决定何时显字。需要发现、划线和回看时，另接[独立记录模块](discovery-book.md)，文字按[中英文字形](typography.md)处理。用户要求安静时，保留靠近提示和操作反馈，省去拟声、扬声器、自动播音与庆祝字。已有调校台是供比较的样例。用水面泛起波纹、布料响应风向或旗门变色也能表达发现。

把[操作提示](prompts.md)和文字彩蛋分开。提示提前告诉人怎么做，彩蛋在动作确实发生后才回应。删掉所有彩蛋，作品入口、结果、返回和错误恢复都要完整。先为每个物件选一种合适的声音或语气。克制的品牌可以只闪出一行小字。

## 设计一个能被偶然发现的动作

|动作|立即回应|多做一步|去重和结束|
|---|---|---|---|
|轻点帆船或按空格|船身回应，弹「嘟嘟！」|相邻两次间隔都不超过 850 ms，第三次变「收到，船长！」|普通 360 ms，连击 2500 ms。计数与文字冷却分开，成功或切换动作后重置计数。|
|点浮标或航行碰到它|浮标轻晃，音符字「叮♪」「咚♫」从物件升起|不同浮标有不同音高与拟声词|每个物件独立 ID。点按 650 ms，接触间隔 1.6 秒。持续贴住可再要求离开后才触发。|
|手动绕展区一圈|转动过程中只移动场景|松开后等 365 ms，画面空闲才弹「又见面啦！」|只计单指主动环绕的有符号角增量，净值满 2π 才算。反向抵消，复位清零，自动旋转、惯性、平移不计入。一次体验最多一次。|
|看完不同作品再返回|正常返回上个视角|集合中每个作品只算一次，集齐再说「顺风返航！」|详情里不抢阅读。若场地不足，必要进度另有稳定文字。|
|换成别的展品|相机「咔嚓！」，书页「沙沙」，合成器「哆咪嗦♪」|连按快门「笑一个！」，翻到夹页「找到书签啦」|挑一两种与内容有关的发现。帮助里只留一条线索。|

先经过点击阈值、命中检测与当前状态检查。拖动松手、双指回单指、键盘自动重复、切后台或关闭详情都不算一次点击。用单调时钟计间隔。延迟触发要可取消，实际显示前重查场景、物件和可见性。记录已看标记前先确认 `show()` 返回 true。

## 复用触发条件

同一个 word-pop.js 内的 `createWordTriggers()` 管连击与绕圈。每个独立展区建立一个实例。事件来自[镜头控制器](orbit.md)时，可按下例接线。计数按目标 ID 区分，换物件即重新开始。

~~~js
const discoveries = createWordTriggers({count:3, gapMs:850, settleMs:365})
// 仅在 up 返回 tap 且命中快门，或键盘确实触发一次快门时
shutter(discoveries.tap('shutter'))
// 在 move 前记录 beforeYaw = orbit.target.yaw，越过阈值后按本次类型处理
if (gesture === 'orbit') discoveries.turn(orbit.target.yaw - beforeYaw)
// 当这次单指环绕结束时，等待短暂的空闲再说话
discoveries.release(() => {
  if (document.hidden || orbit.held || reading) return false
  return words.show({id:'lap', type:'cheer', text:'又见面啦！', point:projectShutter, once:true})
})
~~~

拖动中会自动清掉连击。切页、缩放、失焦、开始其他动作或销毁时调用 `discoveries.interrupt()` 清连击和定时器，保留净转角。主动复位视角用 `discoveries.resetView()` 也清净转角，不重复已发现的彩蛋。回调返回 true 才记为已展示。用 `node scripts/check-discoveries.cjs` 测试连击边界和绕圈取消。

## 动画配方

[文字组件](../assets/word-pop.js)用 DOM 和 Web Animations API，靠 CSS transform 与 opacity 做动画。只在需要彩蛋时创建，保留一个活动短句。建议 2–6 字，每条最多 12 个字素。用 Intl.Segmenter 拆分组合字符，缺少时为含复杂表情的文案准备简短替代。用 textContent 写字。

|type|适合|逐字间隔|入场|总时长|
|---|---|---|---|---|
|splash|按下、鸣笛、快门|52 ms|360 ms|1280 ms 加逐字延时|
|song|音符、回声|76 ms|360 ms|1360 ms 加逐字延时|
|cheer|隐藏回信、完成一圈|42 ms|445 ms|1970 ms 加逐字延时|

1. 把变换原点放在字的脚下，从下方约 0.9 em、0.32 倍开始，在 47% 处越过目标到 1.16 倍，75% 回到 0.94，最后落到 1。按相对序号给外侧字少量倾斜。拟声词轻弯，音符上下起伏，回信拱成弧线。
2. 首字或隔字取物件强调色，其他字保留高对比。深描边和短投影隔开背景。普通 4 枚小星，庆祝最多 8 枚，先于文字消失。最后 270 ms 整句上浮淡出。按品牌可换成极简颜色或取消星点。
3. 系统或页面开启减少动态、缺少动画接口时，整句静态显示 1850 ms，去掉弹跳、星点和自动运镜。视觉层 aria-hidden 且不吃指针。重要发现用已有 role=status 整句播报一次，移动和普通拟声字不刷屏。没有声音也能理解结果。

## 接入和避让

让 host 覆盖实际渲染区且 position 为 relative 或 absolute。传入**相对于 host 的 CSS 像素**。Three.js 的子对象先 getWorldPosition，再 project(camera)。检查视锥、父级可见性和遮挡，离屏就返回 null。若用 DOM 锚点，扣除容器左上角。

~~~js
const words = createWordPop(host, {
  reduced: () => quiet,
  announce: text => { statusNode.textContent = text },
  avoid: () => {
    const h = host.getBoundingClientRect()
    return [...host.querySelectorAll('[data-avoid]')].filter(el => el.offsetWidth).map(el => {
      const r = el.getBoundingClientRect()
      return {left:r.left-h.left, right:r.right-h.left, top:r.top-h.top, bottom:r.bottom-h.top}
    })
  }
})
// projectShutter() 返回 {x,y} 或 null。active 是只读状态。
function shutter(secret) {
  return words.show({
    id:secret?'smile':'snap', text:secret?'笑一个！':'咔嚓！',
    point:projectShutter, type:secret?'cheer':'splash',
    cooldown:secret?2500:360, priority:secret?2:0, announce:secret,
    accent:'#ffb637', size:42, top:60, bottom:64
  })
}
~~~

- 在镜头和物件更新后运行 `if (words.active) words.update()`，无需额外渲染循环。定位层跟着物件，逐字层做弹跳，两层不争用同一 transform。顶部和底部为工具区预留空间。
- 开始时测一次禁入矩形。先试物件上方，再试更近、侧面和下方。沿用可用位置，找不到空位就放弃。动态布局大改、重新拖动、缩放、切换目标、进入详情或展示错误时调用 `words.clear()` 并取消外部计时器。卸载用 `words.destroy()`。
- 同屏只保留一句。低优先级不能挤掉高优先级，等优先级用新结果替换旧结果。一次性发现设 `once:true`，冷却按 ID 生效，只在组件实例内保留。错误、关键进度和操作提示由主界面负责，不在彩蛋里排队。

打开[调校台](../assets/orbit-lab.html)试单点、慢三次、快三次、动效中断、缩放后再点、键盘和减少动态。回到真实场景后按[清单](acceptance.md)检查遮挡和退出。
