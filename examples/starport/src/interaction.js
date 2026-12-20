const pos=craft.position,keys=new Set(),aim=V(),quiet=$('quiet'),sheet=$('sheet')
quiet.checked=matchMedia('(prefers-reduced-motion: reduce)').matches
let heading=pi,speed=0,lift=0,turn=0,time=0,flashStart=-20,near=null,remote=null,last='',holdId=null,stick=null,lastBump=-10,started=false
const orbit=createExplorableOrbit({yaw:.19,pitch:.277,zoom:1.17,zoomLimits:[.43,1.91],pitchLimits:[-1.35,1.49],sensitivity:.82,damping:7.4,reduced:quiet.checked})
const helm=createHelm(orbit,()=>.277-.902-lift*.008)
const damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt)
let notifyId
function note(text){$('toast').textContent=text;clearTimeout(notifyId);notifyId=setTimeout(()=>$('toast').textContent='',2250)}
function clear(){
 keys.clear();stick=null;holdId=null;$('pad').firstElementChild.style.transform='';helm.cancel()
 document.querySelectorAll('.down').forEach(b=>b.classList.remove('down'))
}
function blur(){clear();speed=lift=turn=0}
window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur)
function size(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(2800000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 orbit.resize(innerWidth,innerHeight);clear()
}
size();addEventListener('resize',size)
function arrive(s,initial=false){
 if(sheet.open)sheet.close()
 blur();helm.cancel(true);pos.set(...s.spawn);heading=s.yaw;craft.rotation.y=heading-pi;hull.rotation.set(0,0,0)
 aim.copy(pos).y+=2.36;orbit.restore({yaw:sternYaw(heading)+(s.id===0?.19:0),pitch:.277,zoom:1.17})
 remote=null;hover=null
 if(!initial){
  if(!quiet.checked){$('veil').style.opacity=.64;requestAnimationFrame(()=>$('veil').style.opacity=0)}
  note(s.name+'　·　'+s.hint)
 }
}
let hover=null
arrive(sys[0],true)
function pulse(p){
 flashStart=time;flash.position.copy(p);flash.lookAt(camera.position)
}
function trigger(s){
 if(!s)return
 pulse(s.v)
 if(s.id===0){
  lamps.forEach(a=>a.material.color.set('#ffd683'))
  note('星环已点亮　·　沿光圈穿行')
 }else if(s.id===1){
  paint=(paint+1)%trim.length;paints.forEach(m=>m.material.color.set(trim[paint]));note('涂装已切换　·　'+['日珥橙','薄荷绿','星云紫','金盏黄'][paint])
 }else if(s.id===2){
  spinners[1][1]*=-1;note('脉冲已发出　·　天线已反向旋转')
 }else if(s.id===3){
  greens.forEach(g=>g.visible=!g.visible);note(greens[0].visible?'温室生长灯已开启':'温室生长灯已关闭')
 }else{ores.forEach(g=>g.visible=true);note('扫描完成　·　发现 22 组晶簇')}
}
function route(s){
 if(near===s){trigger(s);return}
 remote=remote===s?null:s
}
function physics(dt,input){
 const {throttle,steer,rise,boost,brake}=input
 helm.request(heading,!!(throttle||steer||rise||brake))
 turn=damp(turn,steer*1.26,steer?10:16,dt)
 heading=wrap(heading+turn*dt)
 speed=damp(speed,brake?0:throttle*(throttle<0?10:boost?36:16),brake?12:throttle?3.1:2.4,dt)
 lift=damp(lift,brake?0:rise*(boost?18:9),brake?12:5.5,dt)
 let prev=pos.z
 pos.x+=sin(heading)*speed*dt;pos.z+=cos(heading)*speed*dt;pos.y+=lift*dt
 for(let a of arches)if((prev-a.z)*(pos.z-a.z)<=0&&prev!==pos.z&&Math.hypot(pos.x,pos.y)<a.r-.7&&!a.lit){
  a.lit=true;a.band.material.color.set(yellow);pulse(a.g.position)
  if(a.z===-8)lamps.forEach(l=>l.material.color.set(yellow))
  const count=arches.filter(b=>b.lit).length;note(count===4?'航道已贯通　·　4 / 4':'穿环成功　·　'+count+' / 4')
 }
 const dist=pos.length()
 if(dist>106){
  pos.multiplyScalar(106/dist)
  if(time-lastBump>2){note('接近星区边界　·　转向或按 M 跃迁');lastBump=time}
  speed*=.94;lift*=.94
 }
 const normal=V()
 function repel(p,r){
  normal.subVectors(pos,p);const n=normal.length()
  if(n>=r)return
  if(n<.001)normal.set(1,0,0);else normal.multiplyScalar(1/n)
  pos.addScaledVector(normal,r-n)
  let facing=normal.x*sin(heading)+normal.z*cos(heading)
  if(facing*speed<0)speed*=1-.36*abs(facing)
  if(normal.y*lift<0)lift*=1-.48*abs(normal.y)
 }
 for(let c of obstacles)repel(c.p,c.r+1.49)
 if(Math.hypot(pos.x+22,pos.z-9)<11.3&&pos.y<-1.89&&pos.y>-5.82){
  if(pos.y>-3.9){pos.y=-1.89;lift=Math.max(0,lift)}else{pos.y=-5.82;lift=Math.min(lift,0)}
 }
 for(let c of movable){
  let p=c.g.position
  p.addScaledVector(c.v,dt);c.v.multiplyScalar(Math.exp(-1.58*dt))
  let d=normal.subVectors(p,pos).length()
  if(d<2.83){
   normal.normalize();p.addScaledVector(normal,2.83-d)
   let push=Math.max(0,speed*(sin(heading)*normal.x+cos(heading)*normal.z)+lift*normal.y-c.v.dot(normal))
   c.v.addScaledVector(normal,push*1.32+.17);c.spin=Math.min(3.82,c.spin+push*.15)
   if(time-lastBump>1.42&&push>2){lastBump=time;note('货箱已推离航道')}
  }
  c.spin=damp(c.spin,.076,1.66,dt)
 }
 helm.step(heading,dt,Math.hypot(speed,lift))
}
function command(){
 let hand=helmInput(keys,stick)
 return {throttle:stick?hand.thrust:+keys.has('KeyW')-keys.has('KeyS'),steer:hand.turn,rise:+(keys.has('ArrowUp')||keys.has('KeyQ'))-Number(keys.has('ArrowDown')||keys.has('KeyZ')),boost:keys.has('ShiftLeft')||keys.has('ShiftRight'),brake:keys.has('Space')}
}
function fly(dt){
 const input=command(),steps=Math.ceil(dt*120)
 for(let j=0;j<steps;j++)physics(dt/steps,input)
 const p=orbit.tick(dt),low=quiet.checked
 craft.rotation.y=heading-pi
 hull.rotation.z=damp(hull.rotation.z,low?0:turn*.32,6,dt)
 hull.rotation.x=damp(hull.rotation.x,low?0:lift*.024,6,dt)
 hull.position.y=low?0:sin(time*1.96)*.07
 for(let [p,g] of jets){
  p.scale.z=.31+Math.max(speed*.061,0)+(low?0:.066*sin(36*time))
  g.material.opacity=.76+abs(speed)*.007
 }
 let target=pos.clone().add(V(sin(heading)*speed*.066,2.36+lift*.06,cos(heading)*speed*.066))
 aim.lerp(target,low?1:1-Math.exp(-dt*14))
 const range=(17.7+abs(speed)*.035)*Math.max(1,.94/camera.aspect)/p.zoom
 camera.position.copy(aim).addScaledVector(V(sin(p.yaw)*cos(p.pitch),sin(p.pitch),cos(p.yaw)*cos(p.pitch)),range)
 camera.lookAt(aim);camera.updateMatrixWorld();sky.position.copy(camera.position)
 for(let [g,rate,axis='z'] of spinners)if(!low)g.rotation[axis]+=dt*rate
 for(let c of movable)if(!low){c.g.rotation.y+=dt*c.spin;c.g.rotation.z+=dt*c.spin*.63}
 const age=time-flashStart
 flash.visible=age<1.55&&!low
 if(flash.visible){flash.scale.setScalar(1+age*15);flash.material.opacity=1-age/1.55}
}
function pin(s){
 const b=document.createElement('button');b.className='pin';b.setAttribute('aria-label',s.name)
 let text=document.createElement('span');b.append(text);$('markers').append(b)
 b.onmouseenter=()=>hover=s;b.onmouseleave=()=>hover=null
 b.onfocus=()=>hover=s;b.onblur=()=>hover=null
 b.onclick=e=>{if(!e.detail)route(s)}
 s.b=b;s.label=text
}
sys.forEach(pin)
let action=null
function hud(){
 let visible=null,min=Infinity
 for(let s of sys){
  let d=s.v.distanceTo(pos);s.dist=d
  if(d<(s.id===0?11:16.9)&&d<min){min=d;visible=s}
 }
 near=visible
 if(remote===near)remote=null
 for(let s of sys){
  let v=s.v.clone()
  v.y+=[8.52,4,6,9,9][s.id]
  let w=v.project(camera),x=(w.x+1)*innerWidth/2,y=(1-w.y)*innerHeight/2
  let b=s.b
  b.hidden=w.z>1||w.z<0||x<30||x>innerWidth-30||y<83||y>innerHeight-92||s===near
  if(!b.hidden){
   b.style.left=x+'px';b.style.top=y+'px'
   b.classList.toggle('active',s===remote||s===hover)
   let t=s.name+' · '+Math.round(s.dist)+' m'
   if(s.label.textContent!==t)s.label.textContent=t
  }
 }
 action=remote||near
 $('task').hidden=!action
 if(action){
  let t=(innerWidth>670?'<kbd>E</kbd>':'')+(remote?'跃迁至 '+remote.name:near.name+' · '+near.action)
  if(t!==last){$('task').innerHTML=t;last=t}
 }
 const v=Math.hypot(speed,lift)
 $('speed').textContent=String(Math.round(v)).padStart(2,'0')
 $('alt').textContent=(pos.y>0?'+':'')+Math.round(pos.y)
 $('fill').style.width=Math.min(100,v/36*100)+'%'
}
function use(){if(remote)arrive(remote);else if(near)trigger(near)}
$('task').onclick=use
const chart=$('chart')
function drawMap(full){
 const canvas=full?chart:$('scope'),ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(W/2,H/2)
 if(!full){ctx.beginPath();ctx.arc(0,0,137,0,tau);ctx.clip()}
 const k=full?2.53:1.53
 function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
 ctx.strokeStyle='#87e6ff36';ctx.lineWidth=1.8
 for(let j=1;j<=3;j++){ctx.beginPath();ctx.arc(0,0,j*(full?83:42),0,tau);ctx.stroke()}
 for(let j=-4;j<=4;j++){
  ctx.beginPath();ctx.moveTo(j*84,-H/2);ctx.lineTo(j*84,H/2);ctx.moveTo(-W/2,j*84);ctx.lineTo(W/2,j*84);ctx.stroke()
 }
 const coord=(x,z)=>full?[x*k,z*k]:[((x-pos.x)*-cos(heading)+(z-pos.z)*sin(heading))*k,(-(x-pos.x)*sin(heading)-(z-pos.z)*cos(heading))*k]
 ctx.strokeStyle='#6aeefc99';ctx.lineWidth=full?3:2
 ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(...coord(0,36));ctx.lineTo(...coord(0,-50));ctx.stroke();ctx.setLineDash([])
 for(let a of arches)dot(...coord(0,a.z),full?5:3,a.lit?yellow:ice)
 for(let s of sys){
  let [x,y]=coord(s.p[0],s.p[2])
  if(!full&&Math.hypot(x,y)>125){let f=125/Math.hypot(x,y);x*=f;y*=f}
  dot(x,y,full?13:9,'#071d30');dot(x,y,full?9:6,s===near?yellow:ice)
  if(full){
   ctx.fillStyle='#f6eddd';ctx.textAlign=x<0?'right':'left';ctx.font='bold 23px system-ui';ctx.fillText(s.name,x+(x<0?-19:19),y-14)
  }
 }
 ctx.translate(...coord(pos.x,pos.z));if(full)ctx.rotate(pi-heading)
 ctx.fillStyle='#ffac48';ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(13,13);ctx.lineTo(0,8);ctx.lineTo(-13,13);ctx.fill();ctx.restore()
}
function menu(map){
 clear();$('atlas').hidden=!map;$('how').hidden=map
 $('tag').textContent=map?'SECTOR MAP':'FLIGHT GUIDE';$('title').textContent=map?'星区航图':'操作指南'
 if(!sheet.open)sheet.showModal()
 if(map){
  drawMap(true);$('dest').replaceChildren()
  for(let s of sys){
   let b=document.createElement('button');b.textContent=s.name;let tag=document.createElement('span');tag.textContent=Math.round(s.v.distanceTo(pos))+' m ↗';b.append(tag)
   b.onclick=()=>arrive(s);$('dest').append(b)
  }
 }
}
chart.onclick=e=>{
 let r=chart.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)*chart.width,z=((e.clientY-r.top)/r.height-.5)*chart.height
 let d=Infinity,hit
 for(let s of sys){
  let dx=x-s.p[0]*2.53,dz=z-s.p[2]*2.53
  let dist=Math.hypot(dx,dz)
  if(dist<d){hit=s;d=dist}
 }if(d<70)arrive(hit)
}
$('map').onclick=$('radar').onclick=()=>menu(true)
$('help').onclick=()=>menu(false);$('close').onclick=()=>sheet.close()
sheet.onclose=()=>{clear();cv.focus()}
sheet.onclick=e=>{if(e.target===sheet&&!(e.clientX>=sheet.offsetLeft&&e.clientX<=sheet.offsetLeft+sheet.offsetWidth&&e.clientY>=sheet.offsetTop&&e.clientY<=sheet.offsetTop+sheet.offsetHeight))sheet.close()}
$('hold').onchange=e=>helm.setKeep(e.target.checked)
quiet.onchange=()=>orbit.config.reduced=quiet.checked
$('cam').onclick=()=>{helm.center(heading);cv.focus()}
const driveKeys=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ','KeyZ','Space','ShiftLeft','ShiftRight']
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
 const c=e.code
 if(sheet.open){if(!e.repeat&&c==='KeyM')sheet.close();return}
 if(c==='Space'&&e.target.closest('button'))return
 if(driveKeys.includes(c)){keys.add(c);e.preventDefault();if(!e.repeat)cv.focus();return}
 if(e.repeat)return
 if(c==='KeyM')menu(true)
 if(c==='KeyC')helm.center(heading)
 if(c==='KeyR')arrive(sys[0])
 if(c==='KeyE')use()
 if(c==='Escape'){if(remote)remote=null;else menu(false)}
 if(c==='Minus'||c==='Equal')orbit.zoomTo(orbit.target.zoom*(c==='Minus'?.87:1.15))
})
addEventListener('keyup',e=>keys.delete(e.code))
const pad=$('pad')
function joystick(e){
 let b=pad.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2
 let k=1/Math.max(39,Math.hypot(x,y));stick={x:x*k,y:y*k}
 pad.firstElementChild.style.transform='translate('+stick.x*38+'px,'+stick.y*38+'px)'
}
pad.onpointerdown=e=>{if(holdId===null){holdId=e.pointerId;pad.setPointerCapture(holdId);joystick(e)}}
pad.onpointermove=e=>{if(e.pointerId===holdId)joystick(e)}
pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(e.pointerId===holdId){stick=null;holdId=null;pad.firstElementChild.style.transform=''}}
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);b.classList.add('down')}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{keys.delete(b.dataset.key);b.classList.remove('down')}
}
for(let [el,item] of [[cv,null],...sys.map(s=>[s.b,s])]){
 el.onpointerdown=e=>{if(e.button!==0)return;if(helm.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,e.pointerType)){el.setPointerCapture(e.pointerId);cv.focus()}}
 el.onpointermove=e=>{if(orbit.owns(e.pointerId))helm.move(e.pointerId,e.clientX,e.clientY,e.timeStamp)}
 el.onpointerup=e=>{if(orbit.owns(e.pointerId)&&helm.up(e.pointerId,e.timeStamp)==='tap'){if(item)route(item);else remote=null}}
 el.onlostpointercapture=el.onpointercancel=e=>{if(orbit.owns(e.pointerId))helm.cancelGesture()}
 el.onwheel=e=>{e.preventDefault();orbit.wheel(e.deltaY,e.deltaMode,e.clientX,e.clientY)}
}
let prevTime=0
function frame(t){
 let dt=Math.min(.05,(t-prevTime)*.001);prevTime=t
 if(!sheet.open&&!document.hidden){
  time+=dt;fly(dt);hud();drawMap(false);renderer.render(scene,camera)
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
