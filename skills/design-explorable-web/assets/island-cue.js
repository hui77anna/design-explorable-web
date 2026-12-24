// The island's hull can pivot at rest. This extra rudder travel belongs to
// that driver only. Its normal range returns as the hull gathers speed.
const islandCameraModes = ['view', 'look', 'hold']
function islandCourseOptions() {
  return {
    onPhase: showCourseCue,
    turnLimit: state => 1 + .4 * Math.max(0, Math.min(1, 1 - Math.abs(state.speed) / 5))
  }
}

// Display only a short cue after a horizontal drag. No input is captured.
let courseTimeout
function showCourseCue(phase) {
  const cue = document.getElementById('courseCue')
  clearTimeout(courseTimeout)
  const visible = phase === 'ready'
  cue.classList.toggle('show', visible)
  if (!visible) return
  cue.querySelector('span').textContent = document.body.classList.contains('touch')
    ? '上推摇杆，朝这里开' : '按 W 朝这里开'
  courseTimeout = setTimeout(() => cue.classList.remove('show'), 2400)
}

function refreshCourseHelp() {
  const touch = document.body.classList.contains('touch')
  const guide = document.querySelector('#guide em')
  const canvas = document.getElementById('world')
  if (Wi.camera === 0) {
    guide.textContent = touch ? '右手拖动选方向 · 左手推摇杆' : '拖动选方向 · W 前进 · C 回正'
    canvas.setAttribute('aria-label', '拖动视角后按 W 或上方向键朝画面前方开。A、D 操舵，S 倒退，滚轮缩放，C 回到船尾，M 打开地图')
  } else {
    guide.textContent = touch ? '左手摇杆 · 右手拖动环顾' : '拖动环顾 · C 回正'
    canvas.setAttribute('aria-label', '方向键或 WASD 航行，拖动只改变视角，滚轮缩放，C 回到船尾，M 打开地图')
  }
}
