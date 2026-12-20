/* Small, renderer-independent controller. Positions are local CSS px, time stamps ms, tick seconds.
   Include as a classic script or import for its side effect. Own a controller per camera. */
(function (root) {
  'use strict'
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
  const wrap = x => Math.atan2(Math.sin(x), Math.cos(x))
  const follow = (x, goal, h, dt) => h <= 0 || Math.abs(x - goal) < 1e-6
    ? goal : goal + (x - goal) * 2 ** (-dt / h)

  function createExplorableOrbit(options = {}) {
    const config = Object.assign({
      detail: false, sensitivity: 1, damping: 5.6, inertia: true, reduced: false,
      yaw: 0, pitch: .676, zoom: 1, zoomGain: .0019
    }, options)
    const detail = config.detail
    const [minPitch, maxPitch] = config.pitchLimits || (detail ? [.025, 1.49] : [.048, 1.495])
    const [minZoom, maxZoom] = config.zoomLimits || (detail ? [.68, 1.95] : [.77, 2.05])
    let w = 1, h = 1, vx = 0, vy = 0
    const fingers = new Map()
    let drag = null, pair = null
    const target = {yaw:config.yaw, pitch:clamp(config.pitch,minPitch,maxPitch),
      zoom:clamp(config.zoom,minZoom,maxZoom), offsetX:0, offsetY:0}
    const pose = {...target}
    const resetSpeed = () => { vx = vy = 0 }
    function cancel() {
      fingers.clear()
      drag = pair = null
      resetSpeed()
    }
    function panTo(x,y,frame=target) {
      const r = detail ? .48 * Math.max(0, frame.zoom - 1) : 0
      const u = r * Math.min(1,h/w), v = r * Math.min(1,1.32*w/h)
      frame.offsetX = u ? clamp(x,-u,u) : 0
      frame.offsetY = v ? clamp(y,-v,v) : 0
    }
    function resize(width, height) {
      w = Math.max(1,width)
      h = Math.max(1,height)
      cancel()
      panTo(target.offsetX,target.offsetY)
    }
    function rotate(dx,dy) {
      target.yaw += dx
      target.pitch = clamp(target.pitch + dy, minPitch, maxPitch)
      if (target.pitch === minPitch || target.pitch === maxPitch) vy = 0
    }
    function zoomTo(value, x = w/2, y = h/2) {
      const old = target.zoom
      target.zoom = clamp(value,minZoom,maxZoom)
      const u = x/w - .5, v = y/h - .5, q = target.zoom/old
      panTo((target.offsetX+u)*q-u,(target.offsetY+v)*q-v)
    }
    function wheel(deltaY, unit, x, y) {
      const px = deltaY * (unit === 1 ? 16 : unit === 2 ? h : 1)
      zoomTo(target.zoom * Math.exp(-clamp(px,-140,140)*config.zoomGain),x,y)
    }
    function measurePair() {
      const [a,b] = fingers.values()
      return {x:(a.x+b.x)/2, y:(a.y+b.y)/2,
        len:Math.max(20,Math.hypot(b.x-a.x,b.y-a.y)), angle:Math.atan2(b.y-a.y,b.x-a.x)}
    }
    function single(p,t,resumed) {
      return {...p, x0:p.x, y0:p.y, time:t, sampleT:t, sumX:0, sumY:0, resumed, moved:false}
    }
    function down(id,x,y,t,kind = 'mouse',pan = false) {
      if (fingers.size >= 2 || fingers.has(id)) return false
      if (!fingers.size && (vx || vy)) {
        target.yaw = pose.yaw
        target.pitch = pose.pitch
      }
      resetSpeed()
      const p = {id,x,y,kind,pan:pan && detail && target.zoom>1.005}
      fingers.set(id,p)
      if (fingers.size === 1) drag = single(p,t,false)
      else { drag = null; pair = measurePair() }
      return true
    }
    function move(id,x,y,t) {
      const p = fingers.get(id)
      if (!p) return null
      p.x=x; p.y=y
      if (pair) {
        const next = measurePair()
        zoomTo(target.zoom*next.len/pair.len,pair.x,pair.y)
        if (detail) panTo(target.offsetX-(next.x-pair.x)/w,target.offsetY-(next.y-pair.y)/h)
        rotate(wrap(next.angle-pair.angle),detail ? 0 : (next.y-pair.y)*.005)
        pair = next
        return 'pinch'
      }
      if (!drag || id !== drag.id) return null
      if (!drag.moved && Math.hypot(x-drag.x0,y-drag.y0) < (drag.kind==='touch' ? 9 : 5)) return null
      drag.moved = true
      if (drag.pan) panTo(target.offsetX+(drag.x-x)/w,target.offsetY+(drag.y-y)/h)
      else {
        const dx = (drag.x-x)*clamp(5.9/w,.004,.011)*config.sensitivity
        const dy = (y-drag.y)*clamp(3.2/h,.0025,.0067)*config.sensitivity
        // Integrate every displacement. Pool fast events only for the release estimate.
        const elapsed = (t-drag.sampleT)/1000
        const reversed = dx*vx+dy*vy < 0
        if (reversed) {
          resetSpeed()
          drag.sumX = drag.sumY = 0
        }
        drag.sumX += dx
        drag.sumY += dy
        if (elapsed >= .008 || reversed) {
          const seconds = Math.max(.008,elapsed)
          vx = .38*vx + .62*clamp(drag.sumX/seconds,-4.7,4.7)
          vy = .38*vy + .62*clamp(drag.sumY/seconds,-2.3,2.3)
          drag.sumX = drag.sumY = 0
          drag.sampleT = t
        }
        rotate(dx,dy)
      }
      drag.x=x; drag.y=y; drag.time=t
      return drag.pan ? 'pan' : 'orbit'
    }
    // Only a true click returns 'tap'. A pinch never leaves a clickable finger behind.
    function up(id,t) {
      if (!fingers.delete(id)) return null
      if (pair) {
        pair = null
        drag = single(fingers.values().next().value,t,true)
        resetSpeed()
        return 'pinch'
      }
      const result = !drag.moved && !drag.resumed && !drag.pan ? 'tap' : drag.pan ? 'pan' : 'orbit'
      if (!drag.moved || t-drag.time > 75 || !config.inertia || config.reduced) resetSpeed()
      drag = null
      return result
    }
    function tick(seconds) {
      const dt = clamp(seconds,0,.05)
      const held = fingers.size > 0
      if (!config.inertia || config.reduced) resetSpeed()
      if (!held && Math.abs(vx)+Math.abs(vy)>.009) {
        const k = Math.max(.01,config.damping)
        const a = Math.exp(-k*dt), s = (1-a)/k
        rotate(vx*s,vy*s)
        vx *= a; vy *= a
      } else if (!held) resetSpeed()
      const fast = held ? .014 : Math.abs(vx)+Math.abs(vy)>.06 ? .043 : .089
      const yawH = detail ? fast : held ? .012 : .045
      if (config.reduced) Object.assign(pose,target)
      else {
        pose.yaw += follow(0,wrap(target.yaw-pose.yaw),yawH,dt)
        pose.pitch = follow(pose.pitch,target.pitch,fast,dt)
        pose.zoom = follow(pose.zoom,target.zoom,detail ? (held ? .012 : .099) : .106,dt)
        for (const key of ['offsetX','offsetY']) pose[key] = follow(pose[key],target[key],held ? .012 : .099,dt)
        panTo(pose.offsetX,pose.offsetY,pose)
      }
      return pose
    }
    function restore(saved, immediate = true) {
      cancel()
      target.yaw = saved.yaw
      target.pitch = clamp(saved.pitch,minPitch,maxPitch)
      target.zoom = clamp(saved.zoom,minZoom,maxZoom)
      panTo(saved.offsetX || 0,saved.offsetY || 0)
      if (immediate) Object.assign(pose,target)
    }
    return {config,pose,target,resize,rotate,zoomTo,wheel,down,move,up,cancel,tick,restore,
      snapshot:()=>({...pose}),owns:id=>fingers.has(id),
      get held(){return fingers.size>0}, get coasting(){return !fingers.size && Math.abs(vx)+Math.abs(vy)>.009}}
  }
  root.createExplorableOrbit = createExplorableOrbit
})(globalThis)
