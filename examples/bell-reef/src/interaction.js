const orbit=createExplorableOrbit({yaw:0,pitch:.252,zoom:1.17,zoomLimits:[.64,1.91],pitchLimits:[-.88,1.4],damping:7.15,sensitivity:.88,reduced:low})
let heading=pi,speed=0,turn=0,lift=0,stick=null,padId=null,touchRise=0,boost=false,night=false,holdView=false
const helm=createHelm(orbit,()=>.252-pitch-.021*lift+clamp((pos.y-5)/12)*.12)
const book=createDiscoveryBook({key:sys.key,entries:sys.notes}),keys=new Set()
const aim=V(),pointer=V(),wash=V(),axisY=V(0,1,0)
let ripple=0,openChest=0,station=0,lastWake=0,gateTime=-12,lastAlert=-10,wasMoving=false,sonarAt=-20
let lightMix=1
function freeze(){
 keys.clear();stick=null;padId=null;touchRise=0
 speed=turn=lift=0;helm.cancel();orbit.restore(orbit.snapshot())
 $('stick').firstElementChild.style.transform=''
}
function warp(stop){
 freeze();heading=pi;pos.set(stop.x,stop.y,stop.landZ)
 sub.rotation.set(0,0,0,'YXZ');orbit.restore({yaw:0,pitch:stop.id==='ray'?.17:.252,zoom:1.17})
 aim.copy(pos);aim.y+=.67
 if(playing){
  bubbleClear();sonarMesh.visible=false;sonarAt=-20;lettersEnd=0
  $('letters').replaceChildren();toast(stop.name);setCamera()
 }
}
function bubbleClear(){for(const b of bubbles){b.life=0;b.b.visible=false}}
function setCamera(){
 const p=orbit.pose,d=(camera.aspect<.9?17.9:14.95)/p.zoom
 camera.position.set(aim.x+d*cos(p.pitch)*sin(p.yaw),aim.y+sin(p.pitch)*d,aim.z+d*cos(p.pitch)*cos(p.yaw))
 camera.position.y=limit(camera.position.y,Math.max(.47,floorAt(camera.position.x,camera.position.z)+.77),surface-.32)
 face(aim)
}
function face(target){
 camera.lookAt(target);camera.updateMatrixWorld()
 sky.position.copy(camera.position)
 subject.value.copy(pos).applyMatrix4(camera.matrixWorldInverse)
}
function begin(){
 if(entering||playing)return
 entering=true;$('start').disabled=true;$('start').classList.add('leaving');canvas.focus({preventScroll:true})
}
function launch(dt){
 if(entering)reveal=low?1:Math.min(1,reveal+dt/1.72)
 const q=smooth(reveal),p=smooth((reveal-.12)/.88),narrow=camera.aspect<.9
 const h=(2.19+.058*sin(clock*.47))*(1-q),incl=mix(.354,.252,q)
 const startD=narrow?Math.max(14.55,11.86/camera.aspect):Math.max(13.72,14.01/camera.aspect)
 const d=mix(startD,(narrow?17.9:14.95)/1.17,q)
 const lateral=(narrow?0:1.11)*(1-q)
 const center=V(cos(h)*lateral,mix(narrow?1.83:1.39,3.82,q),21-sin(h)*lateral)
 camera.position.copy(center).add(V(d*cos(incl)*sin(h),d*sin(incl),d*cos(incl)*cos(h)))
 pos.y=mix(2.32+.115*sin(clock*1.65),3.15,q)+.38*sin(pi*q)
 sub.rotation.x=.055*(1-q)*cos(clock*1.3);sub.rotation.z=.035*(1-q)*sin(clock)
 face(center)
 aperture.value=5.44-.08*smooth(reveal/.14)+112*p*p
 halo.visible=aperture.value<15
 halo.scale.setScalar((aperture.value+2)*2)
 sub.scale.setScalar(mix(1.145,1,q))
 far.visible=aperture.value>5.73;swimmers.visible=aperture.value>9
 if(reveal===1){
  playing=true;entering=false;$('start').hidden=true;$('hud').hidden=false
  document.body.classList.add('in');aim.copy(center);orbit.restore({yaw:0,pitch:.252,zoom:1.17});setCamera()
 }
}
function swim(dt){
 const h=helmInput(keys,stick)
 const f=stick?h.thrust:Number(keys.has('KeyW'))-Number(keys.has('KeyS'))
 const rise=touchRise||Number(keys.has('ArrowUp')||keys.has('KeyE'))-Number(keys.has('ArrowDown')||keys.has('KeyQ'))
 const moving=!!(f||rise||h.turn)
 if(moving){wasMoving=true;$('tutor').hidden=true}
 helm.request(heading,moving)
 turn=damp(turn,h.turn*1.32,h.turn?7.3:10.6,dt);heading=wrap(heading+turn*dt)
 speed=damp(speed,f*(f<0?4.8:(keys.has('ShiftLeft')||keys.has('ShiftRight'))?13.3:7.45),f?3.9:3.3,dt)
 lift=damp(lift,rise*5.48,rise?4.55:5.8,dt)
 const startX=pos.x,startY=pos.y,startZ=pos.z
 pos.x+=sin(heading)*speed*dt;pos.z+=cos(heading)*speed*dt
 pos.y=limit(pos.y+lift*dt,floorAt(pos.x,pos.z)+1.39,surface-2.25)
 const radius=dist(pos.x,pos.z)
 if(radius>42){
  pos.x*=42/radius;pos.z*=42/radius
  if(time-lastAlert>4){toast('前方是外海，转向或打开海图');lastAlert=time}
 }
 for(const o of obstacles){
  const rx=pos.x-o.x,rz=pos.z-o.z,d=dist(rx,rz),r=o.r+1.05
  if(d>=r||pos.y>o.y2+1.04||pos.y<o.y1-.87)continue
  if(startY>=o.y2+1.04){pos.y=o.y2+1.04;lift=0;continue}
  if(startY<=o.y1-.87){pos.y=o.y1-.87;lift=0;continue}
  const nx=d?rx/d:1,nz=d?rz/d:0
  pos.x+=nx*(r-d);pos.z+=nz*(r-d)
  if((sin(heading)*nx+cos(heading)*nz)*speed<0)speed*=Math.exp(-8*dt)
 }
 // Only the submarine's swept path can cross the stone opening.
 if((startZ>-1)!==(pos.z>-1)){
  const t=(-1-startZ)/(pos.z-startZ),x=mix(startX,pos.x,t),y=mix(startY,pos.y,t)
  if(dist(x,Math.max(0,y-3.65))<3.26&&time-gateTime>3.6){
   gateTime=time;record('arc',pos);emit(pos,23,2)
  }
 }
 const underway=dist(pos.x-startX,pos.y-startY,pos.z-startZ)>dt*.25
 for(let i=0;i<bells.length;i++){
  const b=bells[i],m=b.g.position
  const v=pointer.copy(m).sub(pos),d=v.length()
  b.lock-=dt
  if(underway&&d<1.98&&b.lock<=0){
   b.lock=1.02
   v.normalize().multiplyScalar(1.7+abs(speed)*.59);v.y=1.54
   if(abs(v.x)<3.5)v.x=(v.x<0?-1:1)*4.25
   b.vel.add(v);speed*=.84;record('chime',m);emit(m,12,1.3)
  }
  b.vel.addScaledVector(pointer.copy(b.home).sub(m),5.8*dt);b.vel.multiplyScalar(Math.exp(-1.48*dt));m.addScaledVector(b.vel,dt)
 }
 for(const [i,j] of jellies.entries()){
  if(!j.active&&underway&&dist(pos.x-j.x,pos.y-j.g.position.y,pos.z-j.z)<3.44){
   j.active=true;emit(j.g.position,12,1.42);record('jelly',j.g.position,'bloom-'+i)
  }
 }
 if(underway&&pos.distanceTo(manta.root.position)<5.7&&book.record('ray')){
  sparkle('GLIDE',pos);emit(pos,18,1.5)
 }
 helm.step(heading,dt,dist(speed,lift))
}
function ping(){
 if(!playing||modal||time-sonarAt<1.68)return
 sonarAt=time;sonarMesh.position.copy(pos);sonarMesh.scale.setScalar(.38)
 sonarMesh.visible=!low;emit(pos,12,1.42);$('tutor').hidden=true
 if(low)toast('声呐已发出')
}
const targets=[{id:'wreck',point:V(-20.45,1.42,-10)},{id:'lab',point:V(23,3.48,-6.83)}]
function echoes(dt){
 const since=time-sonarAt,r=since*10
 $('ping').classList.toggle('cool',since<1.68)
 if(r<=14){
  sonarMesh.scale.setScalar(r+.38);sonarMesh.material.uniforms.fade.value=.84*(1-smooth((r-6)/8))
  for(const o of targets){
   const d=o.point.distanceTo(sonarMesh.position)
   if(d<=12&&r>=d&&r-10*dt<d+.00001&&o.last!==sonarAt){
    o.last=sonarAt
    if(o.id==='wreck')openChest=1
    if(o.id==='lab')station=1
    record(o.id,o.point);emit(o.point,23,2.2)
   }
  }
 }else sonarMesh.visible=false
 cap.rotation.x=damp(cap.rotation.x,-1.31*openChest,low?100:5.8,dt)
 chestGlow.material.opacity=.31+openChest*.52+.14*sin(clock*3)
 beacon.material.opacity=station?.8+.19*cos(clock*5):.12+.1*cos(clock*3)
 hub.rotation.y+=dt*(station?3.5:.47)
}
function life(dt){
 let t=clock;uTime.value=t
 openingBubbles.position.y=sin(t*.4)*1.32;dust.position.set(1.2*sin(t*.26),.7*sin(t*.34),1.3*cos(t*.22))
 eye.material.opacity=.64+.15*cos(t*2)+(time-gateTime<2?.63:0)
 const a=t*.195
 manta.root.position.set(6+4.7*sin(a),12.87+1.25*sin(a*1.3),-29+2.65*cos(a))
 manta.root.rotation.y=Math.atan2(-4.7*cos(a),2.65*sin(a));manta.animate(t)
 for(const [i,j] of jellies.entries()){
  const gap=dist(pos.x-j.x,pos.z-j.z)
  j.g.position.y=j.y+.32*sin(t*1.47+i)
  j.g.position.x=damp(j.g.position.x,j.x+(j.x>=-24?1:-1)*2.52*(1-smooth((gap-1.5)/3.1)),3.85,dt)
  j.hood.scale.y=.91+.13*sin(t*2.46+i);j.arms.rotation.z=.1*sin(t*2+i)
  j.g.scale.setScalar((1+.055*cos(t*2.46+i))*(j.active?1.18:1))
  j.mat.emissiveIntensity=j.active?1.32:.32;j.spark.material.opacity=(j.active?1:.42)+.16*cos(t*2+i)
 }
 for(const [i,s] of shoals.entries()){
  const range=i<2?.94:3.4,sp=.68-.03*i
  s.shoal.position.x=s.x+range*sin(t*sp+i)
  for(const [k,o] of s.list.entries()){
   const node=o.f.root
   const d=pointer.copy(s.shoal.position).add(node.position).sub(pos)
   if(!low&&playing&&d.length()<4.3)o.v.addScaledVector(d.normalize(),dt*11)
   o.v.multiplyScalar(Math.exp(-dt*2.3))
   node.position.copy(o.p).add(o.v);node.position.y+=.31*sin(t*1.61+k);node.position.z+=.62*cos(t*sp+i+k*.09)
   node.rotation.y=Math.atan2(-range*cos(t*sp+i),.62*sin(t*sp+i+k*.09))
   node.rotation.z=.08*sin(2*t+k);o.f.animate(t*1.34+k)
  }
 }
 for(const [i,o] of bells.entries()){
  const p=o.g.position
  o.base.position.y=.12*sin(t*1.9+i)
  o.base.rotation.z=-.13*(p.x-o.home.x)+.067*cos(t+i);o.base.rotation.x=.16*(p.z-o.home.z)
  const v=pointer.copy(p).sub(o.from)
  o.rope.scale.y=v.length();o.rope.position.copy(o.from).lerp(p,.5);o.rope.quaternion.setFromUnitVectors(axisY,v.normalize())
  o.light.material.opacity=.66+.17*sin(t*3)+Math.max(0,o.lock*.65)
 }
 for(const o of bubbles)if(o.life>0){
  o.life-=dt;o.b.visible=o.life>0;o.b.position.addScaledVector(o.v,dt);o.b.scale.setScalar(o.sz*clamp(o.life*2))
 }
 if(!low&&t>lastWake){
  lastWake=t+(playing?.18/(1+abs(speed)*.46):.17)
  sub.localToWorld(wash.set(span(-.32,.32),span(.08,.42),2.51));emit(wash,1,1.12)
  if(rand()<.26)emit(V(-2,1.5,23.81),2,.91)
 }
 vessel.animate(t,dt,speed,turn,lift,low)
 shade.position.set(pos.x,floorAt(pos.x,pos.z)+.098,pos.z)
 shade.material.opacity=.76*clamp(1-(pos.y-shade.position.y)/8.1);shade.rotation.z=heading-pi
}
function sunshine(dt){
 lightMix=damp(lightMix,night?.11:1,low?160:4.1,dt)
 const f=lightMix;uSun.value=f
 sun.intensity=.46+f*2.04;skyLight.intensity=.65+f*.91
 sun.color.set(0x9374ff).lerp(new T.Color(0xffe7ad),f)
 skyLight.color.set(0x6c78fd).lerp(new T.Color(0xbdffff),f)
 scene.fog.color.set(0x1a225a).lerp(new T.Color(0x1289a3),f)
 scene.fog.density=.0294+(1-f)*.007
 sun.position.set(pos.x+24,38,pos.z-14);sun.target.position.copy(pos);sun.target.position.y=0
}
function tick(dt){
 clock+=low?0:dt;sunshine(dt)
 if(!playing)launch(dt)
 else{
  time+=dt
  const n=Math.max(1,Math.ceil(dt*90))
  for(let i=0;i<n;i++)swim(dt/n)
  echoes(dt);orbit.tick(dt)
  sub.rotation.y=heading-pi
  sub.rotation.z=damp(sub.rotation.z,low?0:turn*.157,6,dt)
  sub.rotation.x=damp(sub.rotation.x,low?0:lift*.052-speed*.006+.025*sin(clock*1.65),6,dt)
  pointer.copy(pos);pointer.y+=.67+lift*.063
  pointer.x+=sin(heading)*speed*.12;pointer.z+=cos(heading)*speed*.12
  aim.lerp(pointer,low?1:1-Math.exp(-dt*13));setCamera()
 }
 life(dt)
 if(playing)hud(dt)
}
const panel=$('panel'),page=$('page'),tag=$('found'),hint=$('prompt'),pad=$('stick'),tutor=$('tutor')
let current=null,remain=0,toastEnd=0,lettersEnd=0,anchor=V()
const drawings={
 home:'M4 16Q-1 10 7 9H20Q29 9 27 16Q26 22 19 22H10Q4 22 4 16ZM12 9V4H17V9M7 15H10M18 12A4 4 0 1 0 18.1 12M6 26H24',
 chime:'M5 22L9 17V11C9 1 22 2 22 11L23 17L26 21ZM14 3V1M13 24Q16 30 19 24M3 7L1 12M26 6L29 11',
 arc:'M3 26L3 15C4 0 26 0 27 15V26H21V16C20 8 10 8 9 16V26ZM15 2V9M2 17H9M21 17H28M23 7L19 11M7 7L11 11',
 wreck:'M2 18H28L23 24H7ZM15 17V2L25 14H15M11 6L5 14H11ZM3 28Q8 25 13 28T23 28',
 lab:'M15 16L6 27M15 16L23 27M15 16V10M9 23H21M10 11A5 5 0 1 0 20 11Q18 15 10 11ZM6 5Q1 11 6 17M24 5Q29 11 24 17',
 jelly:'M3 14Q3 3 15 3Q27 3 27 14Q23 17 19 14Q15 17 11 14Q7 17 3 14M8 17Q11 20 8 24M14 17Q17 20 14 27M20 16Q23 20 20 25M10 10L11 9',
 ray:'M1 7Q9 10 12 7Q16 2 19 7Q21 9 29 7Q26 16 17 19Q14 22 9 16Q3 13 1 7M16 20Q17 24 22 28M12 11L13 12M18 11L17 12'
}
const icon=id=>'<svg viewBox="0 0 30 30" aria-hidden="true"><path d="'+drawings[id]+'"/></svg>'
const line='<svg aria-hidden="true" viewBox="0 0 180 12" class="line" preserveAspectRatio="none"><path pathLength="1" d="M1 8Q41 4 82 6T178 3Q147 7 132 7"/></svg>'
const desc=r=>'<div><span class="what">'+(r.done?r.title:r.clue)+'</span><span class="entry">'+(r.done?r.line+line:r.hint)+'</span></div>'
function toast(text){$('toast').hidden=false;$('toast').textContent=text;toastEnd=time+2.3}
function sparkle(text,p){
 if(low)return
 anchor=p.clone();anchor.y+=2.82;lettersEnd=time+1.6
 $('letters').innerHTML=Array.from(text,(c,i)=>'<b style="--i:'+i+';--h:'+(-20*sin(pi*i/(text.length-1)))+'px">'+c+'</b>').join('')
}
function record(id,p,token){
 if(book.record(id,token))sparkle(sys.notes.find(o=>o.id===id).en,p)
}
function clearCard(){current=null;tag.hidden=true;tag.replaceChildren()}
function placeLabel(p,element,lo,hi){
 const q=p.clone().project(camera)
 if(q.z>1||q.z<0||abs(q.x)>1.08||abs(q.y)>1.15){element.hidden=true;return}
 element.hidden=false
 element.style.left=limit((q.x+1)*innerWidth/2,93,innerWidth-87)+'px'
 element.style.top=limit((1-q.y)*innerHeight/2,lo,innerHeight-hi)+'px'
}
function hud(dt){
 const depth=Math.round(surface-pos.y)
 $('depth').textContent=depth+' M'
 $('dept').setAttribute('aria-label','深度 '+depth+' 米')
 if(time>toastEnd)$('toast').hidden=true
 if(current){
  if(!tag.matches(':focus-visible')&&!(matchMedia('(hover:hover)').matches&&tag.matches(':hover')))remain-=dt
  if(remain<=0)clearCard()
 }else if((current=book.next())){
  const a='已记下「'+current.title+'」，'+current.line
  tag.innerHTML=icon(current.id)+desc(current)+'<span class="check">✓</span>'
  tag.hidden=false;tag.setAttribute('aria-label',a+'。打开潜航手记')
  $('alert').textContent=a;remain=4.5
 }
 if(lettersEnd>time)placeLabel(anchor,$('letters'),current?156:108,93)
 else $('letters').hidden=true
 const o=targets.find(v=>v.point.distanceTo(pos)<10.5&&!(v.id==='wreck'?openChest:station))
 if(o&&!orbit.held&&time-sonarAt>1.68){
  const t=o.point.clone().add(V(0,1.81,0))
  placeLabel(t,hint,current?171:115,112)
  const y=parseFloat(hint.style.top)
  if(y>innerHeight*.39&&y<innerHeight*.76&&abs(parseFloat(hint.style.left)-innerWidth*.5)<94)hint.style.top=innerHeight*.35+'px'
 }else hint.hidden=true
}
function journal(){
 const rows=book.rows(),n=rows.filter(o=>o.done).length,active=current?.id
 clearCard()
 page.innerHTML='<div class="meter">已发现　'+n+' / '+rows.length+'<div><b style="width:'+100*n/rows.length+'%"></b></div></div>'+
 rows.map(r=>'<div class="folio '+(r.done?'done':'')+(active===r.id?' selected':'')+'">'+icon(r.id)+desc(r)+'<span class="total">'+(r.done?'<span class="check" role="img" aria-label="已完成">✓</span> ':'')+(r.goal>1?r.current+'/'+r.goal:'')+'</span></div>').join('')+
 '<p class="small">'+(book.persistent?'手记保存在此浏览器，刷新后可回看。':'本次手记仅保留到离开页面。')+'</p>'
}
function guide(){
 const rows=[['前进后退','W','S'],['左右转向','A','D'],['上浮下潜','↑','↓'],['加速航行','Shift'],['发出声呐','空格'],['视角回正','C'],['海图','M'],['潜航手记','J']]
 page.innerHTML='<p>从浮铃旁出发，沿着鱼群游过拱门。<br>遇见沉船，试试发出一圈声呐。</p>'+
 '<div class="moves">'+rows.map(([name,...v])=>'<div>'+name+'<span>'+v.map(q=>'<kbd>'+q+'</kbd>').join('')+'</span></div>').join('')+'</div>'+
 '<p id="touchGuide">左手摇杆航行，右手箭头升降。点 PING 发声呐。单指拖动环顾，双指缩放。</p>'+
 '<p class="small" id="pointerGuide">拖动环顾，滚轮缩放。视角会在航行时回正。</p>'+
 '<label><input id="still" type="checkbox" '+(low?'checked':'')+'> 减少动态</label>　<label><input id="hold" type="checkbox" '+(holdView?'checked':'')+'> 保持视角</label>'+
 '<div class="navs"><button data-open="map">海图</button><button data-open="journal">手记</button><button data-to="0">回港</button><button id="center">回正</button></div>'
 $('still').onchange=e=>{low=orbit.config.reduced=e.target.checked;document.body.classList.toggle('low',low);if(low){bubbleClear();sonarMesh.visible=false;lettersEnd=0}}
 $('hold').onchange=e=>{holdView=e.target.checked;helm.setKeep(holdView)}
 $('center').onclick=()=>{closePanel();helm.center(heading)}
}
function chart(){
 const xy=(x,z)=>[200+x*4.16,200+z*4.16],percent=(x,z)=>xy(x,z).map(v=>v/4+'%')
 let marks=''
 for(let j=0;j<5;j++){
  let path=''
  for(let k=0;k<120;k++){
   const a=k*pi/60,r=182-j*6+(5+1.55*j)*sin(a*6+.74)+6*sin(a*11+.28*j)+2.33*cos(a*25)
   path+=(k?'L':'M')+(200+sin(a)*r).toFixed(2)+' '+(200+cos(a)*r).toFixed(2)
  }
  marks+='<path d="'+path+'Z" stroke-width="'+(j===0?2:1)+'" opacity="'+(j===0?.86:.29)+'"/>'
 }
 for(let i=0;i<73;i++){
  const x=(i*113+47)%330+35,y=(i*211+82)%324+38
  if(dist(x-200,y-200)<136)marks+='<path d="M'+x+' '+y+'q3 -3 6 0t6 0" opacity=".35" stroke-width="1"/>'
 }
 for(const b of bells){
  const [x,y]=xy(b.g.position.x,b.g.position.z)
  marks+='<circle cx="'+x+'" cy="'+y+'" r="3.8" fill="#ffc472" stroke="none"/>'
 }
 // Sand banks and sketched sea grass keep open routes legible.
 for(const [u,v,s] of [[70,215,1.26],[145,102,.96],[298,278,1.12],[195,334,.69],[320,196,.67],[242,155,.63],[138,234,.46]]){
  marks+='<g transform="translate('+u+' '+v+') scale('+s+')"><path fill="#1d7280" stroke-width="1" d="M-23 2Q-12 -26 6 -19T20 5Q34 12 7 22T-23 2Z"/><path fill="#428e86" d="M-16 3Q-2 -19 9 -11Q21 3 7 14T-16 3Z"/><path stroke="#c5dbc1" d="M0 10Q-6 1 -5 -13M-3 2L4 -5L5 -14M-4 -5L-11 -9M4 -6L11 -9"/></g>'
 }
 const [x,y]=percent(pos.x,pos.z)
 const pins=sys.places.map((o,i)=>{
  const [l,t]=percent(o.x,o.z)
  return '<button class="pin" style="--x:'+l+';--y:'+t+'" aria-label="'+o.name+'" data-to="'+i+'">'+icon(o.id)+'<span>'+o.name+'</span></button>'
 }).join('')
 page.innerHTML='<div id="map"><svg viewBox="0 0 400 400" style="color:#5abfad"><circle cx="200" cy="200" r="176" fill="#105369" stroke="none"/>'+marks+
 '<path d="M200 289Q170 255 200 196T225 80M104 132Q140 130 200 196T295 158M104 267Q165 300 200 196" stroke="#ffd58c" stroke-dasharray="3 7" opacity=".65"/><g transform="translate(357,49)" color="#f4dfa9"><path d="M0 -20L4 -4L17 0L4 4L0 20L-4 4L-17 0L-4 -4Z"/><path d="M0 -20L0 0L4 -4Z" fill="currentColor"/><text stroke="none" fill="currentColor" x="-5" y="-26" style="font:700 23px Quill">N</text></g></svg>'+pins+
 '<svg id="you" viewBox="0 0 16 22" style="left:'+x+';top:'+y+';--a:'+(pi-heading)+'rad"><path d="M8 1L15 21L8 17L1 21Z"/></svg></div><p class="small">橙色箭头是你　·　点选地标前往附近</p>'
}
function openPanel(name){
 if(!playing)return
 const title={guide:['Pilot Notes','驾驶指南'],map:['Bell Reef','铃礁湾海图'],journal:['Dive Log','潜航手记']}[name]
 freeze();modal=name;$('hud').hidden=true
 $('en').textContent=title[0];$('title').textContent=title[1];panel.classList.toggle('chart',name==='map')
 ;({guide,map:chart,journal})[name]()
 if(!panel.open)panel.showModal()
 panel.scrollTop=0;$('close').focus({preventScroll:true})
}
function closePanel(){
 freeze();modal='';panel.close();$('hud').hidden=false;canvas.focus({preventScroll:true})
}
$('back').onclick=$('close').onclick=closePanel
panel.oncancel=e=>{e.preventDefault();closePanel()}
tag.onclick=()=>openPanel('journal')
$('start').onclick=begin
$('light').onclick=()=>{night=!night;toast(night?'蓝夜':'晴海');$('light').setAttribute('aria-pressed',String(night))}
$('ping').onclick=hint.onclick=ping
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(b?.dataset.open)openPanel(b.dataset.open)
 if(b&&b.dataset.to!==undefined){closePanel();warp(sys.places[+b.dataset.to]);hud(0)}
})
const hot={KeyJ:'journal',KeyM:'map',KeyP:'guide'}
const motion=['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
 const k=e.code
 if(!playing){
  if(['Enter','Space',...motion].includes(k)){e.preventDefault();begin();if(motion.includes(k))keys.add(k)}
  return
 }
 if(hot[k]&&!e.repeat){if(modal===hot[k])closePanel();else openPanel(hot[k]);return}
 if(modal)return
 if(k==='Escape'){e.preventDefault();openPanel('guide');return}
 if(motion.includes(k)){e.preventDefault();keys.add(k);canvas.focus({preventScroll:true});return}
 if(e.repeat)return
 if(k==='Space'&&e.target.closest('button')&&e.target.matches(':focus-visible'))return
 if(k==='Space'||(k==='Enter'&&!hint.hidden&&!e.target.closest('button'))){e.preventDefault();ping()}
 if(k==='KeyR')warp(home)
 if(k==='KeyC')helm.center(heading)
 if(k==='KeyT')$('light').click()
 if(k==='Equal'||k==='Minus')orbit.zoomTo(orbit.target.zoom*(k==='Equal'?1.18:.85))
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',freeze)
document.addEventListener('visibilitychange',()=>{if(document.hidden)freeze();last=0})
canvas.onpointerdown=e=>{if(playing&&!modal&&e.button===0&&helm.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,e.pointerType)){canvas.focus();canvas.setPointerCapture(e.pointerId)}}
canvas.onpointermove=e=>{if(orbit.owns(e.pointerId))helm.move(e.pointerId,e.clientX,e.clientY,e.timeStamp)}
canvas.onpointerup=e=>{if(orbit.owns(e.pointerId))helm.up(e.pointerId,e.timeStamp)}
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(orbit.owns(e.pointerId))helm.cancelGesture()}
canvas.onwheel=e=>{if(playing&&!modal){e.preventDefault();orbit.wheel(e.deltaY,e.deltaMode,e.clientX,e.clientY)}}
function steer(e){
 if(e.pointerId!==padId)return
 const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,m=Math.max(34,dist(dx,dy))
 stick={x:dx/m,y:dy/m};pad.firstElementChild.style.transform='translate('+stick.x*30+'px,'+stick.y*30+'px)'
}
pad.onpointerdown=e=>{if(padId===null){padId=e.pointerId;pad.setPointerCapture(padId);steer(e)}}
pad.onpointermove=steer
pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{if(padId===e.pointerId){padId=null;stick=null;pad.firstElementChild.style.transform=''}}
for(const b of document.querySelectorAll('[data-lift]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);touchRise=+b.dataset.lift}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(touchRise===+b.dataset.lift)touchRise=0}
}
let pixel=Math.min(devicePixelRatio,1.6),last=0,frames=0,spanTime=0,shadowAt=-1
function resize(){
 renderer.setPixelRatio(pixel);renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.9?50:42;camera.updateProjectionMatrix();orbit.resize(innerWidth,innerHeight)
 if(playing)setCamera()
 const touch=matchMedia('(pointer:coarse),(max-width:750px)').matches
 $('verb').textContent=matchMedia('(pointer:coarse)').matches?'TAP TO':'CLICK TO'
 tutor.innerHTML=touch?'左手航行<br>右手升降':'<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 航行　<kbd>↑</kbd><kbd>↓</kbd> 升降　拖动环顾'
}
function frame(ms){
 const elapsed=last?(ms-last)*.001:1/60,dt=Math.min(.062,elapsed);last=ms
 if(!modal&&!document.hidden){
  tick(dt)
  if(ms-shadowAt>78||entering){renderer.shadowMap.needsUpdate=true;shadowAt=ms}
  renderer.render(scene,camera)
  if(elapsed<.21){
   frames++
   spanTime+=elapsed
   if(frames>=80){
    if(spanTime/frames>.034&&pixel>.88){pixel=Math.max(.88,pixel*.83);renderer.setPixelRatio(pixel)}
    frames=spanTime=0
   }
  }
 }
 requestAnimationFrame(frame)
}
document.body.classList.toggle('low',low);resize();warp(home)
addEventListener('resize',()=>{freeze();resize();if(modal)renderer.render(scene,camera)})
requestAnimationFrame(frame)
