const home=sys.stops[0],pos=broom.position
const orbit=createExplorableOrbit({yaw:.245,pitch:.605,zoom:1.17,pitchLimits:[-.64,1.36],zoomLimits:[.61,1.75],damping:7.3,sensitivity:.9})
const pilot=createHelm(orbit,()=>.605-pitch+clamp((pos.y-2)/15)*.20-lift*.013)
let lastShadow=-1,heading=pi,thrust=0,lift=0,turn=0
const focus=V(),look=V(),tail=V()
function travelDistance(){return (cam.aspect<.9?26.5:26.15)/orbit.pose.zoom}
function setCamera(){
 const p=orbit.pose,d=travelDistance(),b=d*cos(p.pitch)
 cam.position.set(focus.x+sin(p.yaw)*b,Math.max(.68,focus.y+sin(p.pitch)*d),focus.z+cos(p.yaw)*b)
 cam.position.y=Math.max(altitude(cam.position.x,cam.position.z)+.73,cam.position.y)
 cam.lookAt(focus);cam.updateMatrixWorld()
 skyRoot.position.copy(cam.position)
 sight.value.copy(pos).add(V(0,.25,0)).applyMatrix4(cam.matrixWorldInverse)
}
function place(stop){
 pilot.cancel(true)
 pos.set(stop.x,stop.y,stop.z);heading=stop.h;turn=lift=thrust=0
 broom.rotation.set(0,heading-pi,0,'YXZ')
 orbit.restore({yaw:sternYaw(heading)+(stop===home?(cam.aspect<.88?.01:.024):0),pitch:stop.pitch||.605,zoom:stop.zoom||1.17})
 focus.copy(pos);focus.y+=.26+1.25*smooth(dist(pos.x,pos.z-17)/11)
 setCamera()
}
const downKeys=new Set(),collected=new Set(),enabled=new Set()
let mushrooms=0,total=0,gameTime=0,fxTime=0,mode='',nearShop=false,stick=null,padId=null,low=matchMedia('(prefers-reduced-motion:reduce)').matches
const currency=()=>String(mushrooms)
let attract=false,nextStep=0,lastAlert=-10,gateTime=-12,hasMoved=false
const inFront=()=>dist(pos.x-HX,pos.z-HZ-3.4)
function canEnter(){
 return inFront()<6.25&&pos.z>HZ+1.45&&abs(pos.y-3.2)<3.92
}
function freeze(){
 skimSeconds=0
 downKeys.clear();stick=null;padId=null;thrust=lift=turn=0
 pilot.cancel();orbit.restore(orbit.snapshot());$('nub').style.transform=''
 for(const b of document.querySelectorAll('.held'))b.classList.remove('held')
}
function teleport(stop){
 freeze();place(stop);lastMap=-1;ribbonSamples.length=0;$('floats').replaceChildren()
 for(let f of sparks)f.a.visible=false,f.life=0
 notice(stop.title)
 hud()
}
function burst(pt,count,tint){
 if(low)return
 for(let n=0;n<count;n++){
  const q=V(range(-1,1),range(-.25,1.35),range(-1,1)).normalize().multiplyScalar(range(.6,3.3))
  speck(pt,pick([tint,'#ffffb1','#fff3db']),range(.045,.11),q,range(.42,.94))
 }
}
const harvest=createPlayAction({
 check:o=>o.ready?'正在生长':mode?'已暂停':null,
 apply:o=>{
  sun.shadow.needsUpdate=true;o.ready=gameTime+38;o.g.visible=false
  mushrooms++;total++
  return o
 },
 render:e=>{
  if(e.phase!=='committed')return
  const o=e.result
  burst(V(o.x,o.y+1,o.z),20,'#ff983d');updateQuest()
  popNumber(V(o.x,o.y+2.12,o.z))
  $('wallet').classList.remove('pop');void $('wallet').offsetHeight;$('wallet').classList.add('pop')
  book.record('caps',String(o.x)+','+String(o.z))
  
 }
})
function simulate(dt){
 const keys=downKeys,i=helmInput(keys,stick)
 const walk=stick?i.thrust:+keys.has('KeyW')-keys.has('KeyS')
 const rise=+(keys.has('ArrowUp')||keys.has('Space')||keys.has('KeyQ'))-Number(keys.has('ArrowDown')||keys.has('KeyZ'))
 const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')
 const forward=fast&&walk===0?1:walk
 const engaged=!!(forward||rise||i.turn)
 if(!hasMoved&&engaged){hasMoved=true;$('tutor').classList.add('quiet')}
 pilot.request(heading,engaged)
 turn=damp(turn,i.turn*1.42,i.turn?8.5:13,dt)
 heading=wrap(heading+turn*dt)
 const top=fast?(enabled.has('wing')?23.4:15.6):8.3
 // A straight approach settles at the porch. Steering or climbing releases it.
 const landing=forward>0&&pos.z>HZ&&pos.z<HZ+6.25&&abs(pos.x-HX)<3.45&&abs(wrap(heading-pi))<.24&&pos.y<6.5&&!i.turn&&!rise
 if(landing&&pos.z<HZ+5.75)thrust=Math.min(thrust,Math.max(0,(pos.z-HZ-5.08)*5))
 thrust=damp(thrust,(landing?0:forward)*(forward<0?5.2:top),forward?3.9:4.9,dt)
 lift=damp(lift,rise*(fast?8.5:5.9),rise?5.5:8.3,dt)
 const dx=sin(heading),dz=cos(heading),lastZ=pos.z,lastX=pos.x,lastY=pos.y
 pos.x+=dx*thrust*dt;pos.z+=dz*thrust*dt;pos.y+=lift*dt
 const d=dist(pos.x,pos.z)
 if(d>radius){
  pos.x*=radius/d;pos.z*=radius/d
  if(gameTime-lastAlert>4){notice('林界到了，转向或打开地图');lastAlert=gameTime}
 }
 for(const a of obstacles){
  if(pos.y<a.y1||pos.y>a.y2)continue
  const x=pos.x-a.x,z=pos.z-a.z,k=dist(x,z)
  if(k<a.r){
   const sx=k?x/k:1,sz=k?z/k:0
   pos.x=a.x+a.r*sx;pos.z=a.z+a.r*sz
   const rate=(dx*sx+dz*sz)*thrust
   if(rate<0)thrust*=Math.exp(-13*dt*abs(dx*sx+dz*sz))
  }
 }
 const floor=altitude(pos.x,pos.z)+1.02
 if(pos.y<floor){pos.y=floor;lift=Math.max(0,lift)}
 if(pos.y>22){pos.y=22;lift=Math.min(0,lift)}
 // Test a swept segment against the actual opening. Warps are never segments.
 if((lastZ>-29)!==(pos.z>-29)){
  const f=(-29-lastZ)/(pos.z-lastZ)
  if(dist(lastX+(pos.x-lastX)*f+9,lastY+(pos.y-lastY)*f-5.4)<3.95){
   book.record('moon')
   if(gameTime-gateTime>5){
    gateTime=gameTime;burst(pos,32,'#80fcff');$('toast').classList.remove('show')
    wordArc('MOONLIGHT',pos.clone().add(V(0,2.7,0)))
   }
  }
 }
 if(lift>0&&pos.y-altitude(pos.x,pos.z)>=14&&book.record('sky'))burst(pos,18,'#ffe396')
 const moving=dist(pos.x-lastX,pos.z-lastZ)>1.8*dt
 const skimming=moving&&pos.y<2.8&&pond(pos.x,pos.z)<8.3
 skimSeconds=skimming?skimSeconds+dt:0
 if(skimSeconds>=.45&&book.record('pond'))burst(pos,18,'#79ffff')
 attract=enabled.has('mote')
 for(let o of items){
  const r2=(o.x-pos.x)**2+(o.z-pos.z)**2+(o.y+.95-pos.y)**2
  if(o.ready){
   if(gameTime>=o.ready&&r2>32){o.ready=0;o.g.visible=true}
  }else if((moving||abs(lift)>.15)&&r2<(attract?24:5.8))harvest.begin(o).commit()
 }
 pilot.step(heading,dt,dist(thrust,lift))
}
const tailColors=['#6fffff','#fe93ff','#fff082']
function updateWorld(dt){
 ringResponse(gameTime);breeze(gameTime,low);millMotion(gameTime,low);moveGarden(gameTime,low)
 if(gameTime-lastShadow>.061){sun.shadow.needsUpdate=true;lastShadow=gameTime}
 const steps=Math.max(1,Math.ceil(dt*90))
 for(let i=0;i<steps;i++)simulate(dt/steps)
 orbit.tick(dt)
 const y=pos.y
 broom.rotation.y=heading-pi
 broom.rotation.z=damp(broom.rotation.z,low?0:turn*.215,6,dt)
 broom.rotation.x=damp(broom.rotation.x,low?0:lift*.041-thrust*.004,7,dt)
 rider.root.position.y=low?0:.072*sin(gameTime*2.8)
 rider.animate(gameTime,dt,Math.min(1,abs(thrust)/13),turn/1.42,lift/7,low)

 look.copy(pos);look.y+=.26+1.25*smooth(dist(pos.x,pos.z-17)/11)+lift*.041
 look.x+=sin(heading)*thrust*.083;look.z+=cos(heading)*thrust*.083
 focus.lerp(look,low?1:1-Math.exp(-dt*14))
 setCamera()
 const ground=altitude(pos.x,pos.z)
 shade.position.set(pos.x,Math.max(.156,ground+.095),pos.z)
 shade.material.opacity=.35*Math.max(0,1-(y-ground)*.20)
 fairy.visible=attract
 if(attract){
  fairy.position.copy(pos);fairy.position.x+=.98*cos(heading-pi);fairy.position.z-=.98*sin(heading-pi);fairy.position.y+=.84+.17*sin(gameTime*3.6)
  fairyWings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.64+sin(gameTime*24)*.45))
 }
 for(let o of items)if(o.g.visible){
  let t=low?0:gameTime
  o.star.material.opacity=(.51+.11*cos(t*3+o.x))*(1-daylight.value)
  o.spark.position.y=1.84+.11*sin(t*3+o.z)
  o.spark.rotation.y=t*2
 }
 if(!low){
  fires.position.set(sin(gameTime*.65)*.59,.48*sin(gameTime*.72)+.4,cos(gameTime*.47)*.61)
  if(gameTime>=nextStep){
   let rainbow=enabled.has('trail')
   nextStep=gameTime+(rainbow?.014:thrust>1?.028:.105)
   for(let j=0;j<(rainbow?3:1);j++){
    tail.set((rainbow?(j-1)*.16:0)+range(-.08,.08),rider.root.position.y-.094+range(-.1,.1),1.74)
    broom.localToWorld(tail)
    speck(tail,rainbow?tailColors[j]:pick(['#ffd349','#fffccd','#ffab36']),range(.036,.112),V(range(-.3,.3),range(-.42,.2),range(-.31,.31)),rainbow?1.25:.69)
   }
  }
 }
 updateRibbon(dt)
 for(let s of sparks)if(s.life>0){
  s.life-=dt;s.a.visible=s.life>0
  s.a.position.addScaledVector(s.d,dt)
  s.a.scale.setScalar(s.size*Math.sqrt(Math.max(0,s.life/s.max)))
  s.a.rotation.z+=dt*3
 }
}
// Resample the broom's path in world space. Old segments fade without moving the controls.
const ribbonSamples=[]
const bands=tailColors.map(color=>{
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(32*6),3))
 const ix=[]
 for(let i=0;i<62;i+=2)ix.push(i,i+1,i+2,i+1,i+2,i+3)
 geo.setIndex(ix)
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.68}))
 m.frustumCulled=false;forest.add(m);return m
})
function updateRibbon(dt){
 const on=enabled.has('trail')&&!low
 if(!on)ribbonSamples.length=0
 else{
  const p=broom.localToWorld(V(0,-.11+rider.root.position.y,1.71))
  if(!ribbonSamples.length||p.distanceTo(ribbonSamples[0].p)>.095){
   ribbonSamples.unshift({p,t:gameTime,dir:V(.068,.058,0).applyQuaternion(broom.quaternion)})
  }
  while(ribbonSamples.length>32||ribbonSamples.length&&gameTime-ribbonSamples.at(-1).t>.73)ribbonSamples.pop()
 }
 bands.forEach((band,index)=>{
  band.visible=ribbonSamples.length>1
  if(!band.visible)return
  const pt=band.geometry.attributes.position
  ribbonSamples.forEach(({p,t,dir},i)=>{
   const q=i/ribbonSamples.length
   for(let j=0;j<2;j++){
    const a=(index-1)*1.56+(j-.5)*.98*(1-q)
    pt.setXYZ(i*2+j,p.x+dir.x*a,p.y+dir.y*a-.2*(gameTime-t),p.z+dir.z*a)
   }
  })
  pt.needsUpdate=true;band.geometry.setDrawRange(0,(ribbonSamples.length-1)*6)
 })
}

;
// Keep the rider, blossom tree and path together throughout the opening shot.
const portal={value:4.30},openingTime={value:0},glint={value:1}
const beyond=new T.Group(),visibleProps=new Set([broom,shade,sun,fill,moonLight])
for(const o of forest.children.slice())if(!visibleProps.has(o))beyond.add(o)
forest.add(beyond)
beyond.visible=false
const clearing=G(forest,0,0,17)
clearing.rotation.y=.81
const launchGarden=makeGarden(clearing);bake(launchGarden,true)
const flowerTree=makePetalTree(clearing,-1.78,.034,-1.79,1.08,0)
const launchFloor=cyl(clearing,0,-.074,0,4.32,.15,'#da9256',1,128)
clearing.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)o.castShadow=o.receiveShadow=true})
shadow(clearing,-1.82,.172,-1.77,3.44,3.39)
const petalMatrix=new T.Object3D()
const petals=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),54)
for(let i=0;i<54;i++)petals.setColorAt(i,new T.Color(['#ff727b','#ffd69d','#ff9366','#ffbea2'][i%4]))
petals.frustumCulled=false
clearing.add(petals)
const motes=[]
for(let i=0;i<14;i++){
 const g=G(clearing)
 const o=shape(g,'glint',()=>new T.OctahedronGeometry(),i%3?'#fff1a2':'#affff7',0,0,0,.029,.056,.029,true)
 shine(g,0,0,0,.67,i%3?'#ffae32':'#72ede9',.74)
 motes.push(g)
}
function drift(t){
 if(low)t=0
 for(let i=0;i<54;i++){
  const f=(t*.21+i*.61803)%1,a=i*7.62+t*.94,s=.063*Math.min(1,9*(1-f),9*f)
  petalMatrix.position.set(-1.88+1.31*sin(i*5)+.52*sin(a)+f*1.87,.16+3.57*(1-f),-1.5+1.02*sin(i*21)+.41*cos(a)+f*1.74)
  petalMatrix.rotation.set(1.45*a,a,3.14*f+i)
  petalMatrix.scale.set(s,.27*s,s*.62);petalMatrix.updateMatrix();petals.setMatrixAt(i,petalMatrix.matrix)
 }
 petals.instanceMatrix.needsUpdate=true
 motes.forEach((g,i)=>{
  const a=TAU*i/14+t*.112,r=2.3+.63*sin(i*48)
  g.position.set(sin(a)*r,.51+.65*(1+cos(t*.84+i*3.3))+.67*sin(i*5.1),cos(a)*r)
  g.scale.setScalar(.81+.33*sin(t*2+i))
 })
}
const matMap=new Map()
function radialize(o){
 if(!o.material||o.material.isShaderMaterial)return
 let mat=o.material
 if(matMap.has(mat)){o.material=matMap.get(mat);return}
 const modified=mat.clone()
 const old=mat.onBeforeCompile,tag=mat.customProgramCacheKey()
 modified.onBeforeCompile=(s,r)=>{
  old.call(modified,s,r)
  if(!s.vertexShader.includes('#include <project_vertex>'))return
  s.uniforms.aperture=portal
  s.vertexShader='varying vec2 stageCoord;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 stageVertex=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      stageVertex=instanceMatrix*stageVertex;
    #endif
    stageCoord=(modelMatrix*stageVertex).xz-vec2(0.,17.);`)
  s.fragmentShader='varying vec2 stageCoord;uniform float aperture;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   if(aperture<85.&&dot(stageCoord,stageCoord)>aperture*aperture) discard;`)
 }
 modified.customProgramCacheKey=()=>'expanding_woods'+tag
 matMap.set(mat,modified);o.material=modified
}
// Only the opaque backdrop needs a shader cut. Sprites and water appear as the boundary reaches them.
beyond.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.material.isShaderMaterial)radialize(o)})
const gridInk=new T.ShaderMaterial({
 uniforms:{radius:portal,t:openingTime,opacity:glint},depthWrite:false,transparent:true,side:T.DoubleSide,
 vertexShader:`varying vec2 coord;
 void main(){
  coord=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec2 coord;
 uniform float radius,t,opacity;
 void main(){
  vec2 p=coord;
  float d=length(p),edge=abs(d-radius);
  if(d<radius-.34) discard;
  vec2 uv=p*mat2(.966,-.259,.259,.966);
  vec2 q=abs(fract(uv/1.12+.5)-.5);
  float px=min(.031,max(fwidth(uv.x),fwidth(uv.y)));
  float crosshair=(1.-smoothstep(.007,.007+px*.92,min(q.x,q.y)))*(1.-smoothstep(.058,.058+px,max(q.x,q.y)));
  vec2 broad=abs(fract((uv/1.12+.5)/8.)-.5);
  float line=1.-smoothstep(0.,px*.12,min(broad.x,broad.y));
  float a=atan(p.x,p.y);
  vec3 ink=mix(vec3(.017,.008,.021),vec3(.028,.013,.037),smoothstep(5.,38.,d));
  ink+=vec3(.31,.088,.53)*(.94+.22*cos(.6*t+uv.x))*(crosshair+.156*line)*exp(-max(0.,d-7.)*.085);
  ink+=vec3(.115,.055,.67)*exp(-2.3*edge)+vec3(.14,.31,1.)*exp(-9.*edge);
  ink+=vec3(1.4,.92,1.6)*exp(-55.*edge);
  float dash=abs(fract(a*7.96+.06*t)-.5);
  ink+=vec3(.41,.23,.81)*step(.40,dash)*exp(-112.*abs(d-radius-.25));
  float alpha=opacity*smoothstep(-.34,-.008,d-radius);
  gl_FragColor=vec4(ink,alpha);
  #include <colorspace_fragment>
 }`
})
const wheelSky=new T.Mesh(new T.PlaneGeometry(350,350),gridInk)
wheelSky.rotation.x=-pi/2
wheelSky.position.set(0,.092,17);wheelSky.renderOrder=12;forest.add(wheelSky)
const keyLamp=new T.PointLight(0xff9335,5,5)
clearing.add(keyLamp);keyLamp.position.set(-2.68,1.96,.88)
const openingFill=new T.DirectionalLight(0xffc99e,1.7)
openingFill.position.set(6,4,3);forest.add(openingFill)
const rimLamp=new T.DirectionalLight(0x8dbaff,2.95)
rimLamp.position.set(-5,2,-4);forest.add(rimLamp)
fence(-2.517,17,.75,-1,3.1)
let phase='waiting',reveal=0
const startButton=$('begin')
function takeoff(){
 if(phase!=='waiting')return
 phase='lifting'
 startButton.classList.add('fade');startButton.disabled=true
 el.focus({preventScroll:true})
}
const originalBg=forest.background.clone()
function leadShot(dt){
 if(phase==='lifting')reveal=Math.min(1,reveal+(low?1:dt/1.72))
 const t=low?0:fxTime, u=smooth(reveal),w=smooth((reveal-.14)/.86)
 const phone=cam.aspect<.97
 const r=4.31-.08*smooth(reveal/.17)+124*w*w
 portal.value=r;glint.value=1-smooth((reveal-.77)/.2);openingTime.value=t
 if(r>4.42&&!beyond.visible){beyond.visible=true;sun.shadow.needsUpdate=true}
 skyRoot.visible=r>37
 forest.background.set(0x2c1e35).lerp(originalBg,w)
 lakeWater.visible=r>16
 const angle=.81+.048*sin(t*.42)
 const yaw=angle*(1-u)+orbit.pose.yaw*u,elev=.425+(.605-.425)*u
 const openDist=Math.max(15.94,(phone?12.69:16.1)/cam.aspect)
 const length=openDist+(travelDistance()-openDist)*u
 const right=phone?0:.97*(1-u)
 const aim=V(cos(yaw)*right,(phone?.73:1.62)*(1-u)+2.11*u,17-sin(yaw)*right)
 cam.position.copy(aim).addScaledVector(V(cos(elev)*sin(yaw),sin(elev),cos(elev)*cos(yaw)),length)
 cam.lookAt(aim);cam.updateMatrixWorld()
 skyRoot.position.copy(cam.position)
 sight.value.set(0,0,-.04)
 pos.y=1.44+.41*u+.55*sin(u*pi)
 broom.rotation.y=-1.49*(1-u);broom.rotation.x=.12*(1-u);broom.rotation.z=.03*sin(t*1.7)
 rider.root.position.y=.063*sin(t*2.1)
 rider.animate(t,dt,.17,0,0,low)
 rider.headPivot.rotation.x+=.29*(1-u)
 rider.headPivot.rotation.y-=.16*(1-u)
 shade.position.set(0,.146,17);shade.material.opacity=.69-.37*u
 shade.scale.set(4.2,5.6,1);shade.rotation.z=-1.49*(1-u)
 openingFill.intensity=(1-u)*1.10;rimLamp.intensity=(1-u)*1.97
 if(fxTime-lastShadow>.055){lastShadow=fxTime;sun.shadow.needsUpdate=true}
 if(reveal===1){
  phase='fly';portal.value=200;wheelSky.visible=false
  startButton.hidden=true;$('hud').hidden=false
  beyond.visible=skyRoot.visible=lakeWater.visible=true
  forest.remove(openingFill,rimLamp)
  sun.shadow.needsUpdate=true;lastShadow=-1
  shade.scale.set(3.5,4.6,1)
  setCamera();hud()
 }
}
startButton.onclick=takeoff

;
// The atlas pauses the world. All coordinates and collectible marks are sampled at the moment it opens.
function openAtlas(){
 const css=`
 #panel[open]:has(#inkAtlas){overflow:hidden;display:grid;place-items:center;padding:0;background:radial-gradient(ellipse at center,#28223de0,#120f27eb 86%),radial-gradient(#c68bd985 1px,transparent 1.5px) 0 0/27px 27px}
 #panel:has(#inkAtlas) .sheet{position:static;margin:0;padding:0;border:none;box-shadow:none;transform:none;animation:none;background:none;width:auto}
 #panel:has(#inkAtlas) .sheet:before,#panel:has(#inkAtlas) .sheet:after,#panel:has(#inkAtlas) #eyebrow,#panel:has(#inkAtlas) #back{display:none}
 #panel:has(#inkAtlas) #title{position:absolute;clip-path:inset(100%);height:1px;overflow:hidden}
 #panel:has(#inkAtlas) #close{top:max(3vh,14px);right:max(3vw,14px);position:absolute;z-index:10;width:45px;height:45px;background:none;color:#fff7e4;border:none;box-shadow:none}
 #panel:has(#inkAtlas) #close svg{width:34px;height:34px}
 #inkAtlas{--size:min(92vw,96vh);width:var(--size);height:var(--size);position:relative;color:#ffefcd;font:500 14px/1.5 system-ui,"PingFang SC",sans-serif}
 #inkAtlas .aTitle,#inkAtlas .aLegend{position:fixed;left:5vw;z-index:2;pointer-events:none}
 #inkAtlas .aTitle{top:9vh;transform:rotate(-6deg);font:bold clamp(42px,6vw,90px)/.9 Quill,cursive;letter-spacing:.01em;color:#fffbe9}
 #inkAtlas .aTitle svg{display:block;width:1.7em;height:.19em;margin:0 auto .12em}
 #inkAtlas .aChinese{display:block;font:600 15px/1.6 var(--serif,serif);letter-spacing:.28em;text-align:center;padding-left:.28em}
 #inkAtlas .aLegend{bottom:7vh;font-size:clamp(12px,1.15vw,16px);color:#e4dcd4}
 #inkAtlas .aLegend svg{width:20px;height:22px;margin-right:7px}
 #inkAtlas .aLegend div{display:flex;gap:18px;margin-bottom:9px;font-size:.95em}
 #inkAtlas .aLegend small{opacity:.73;font-size:.93em;letter-spacing:.07em}
 #inkAtlas .aInk,#inkAtlas .aCursor{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
 #inkAtlas .aInk{animation:inkBloom .4s ease-out both}
 @keyframes inkBloom{from{opacity:.2;transform:scale(.92) rotate(-3deg)}}
 #inkAtlas .aCursor{z-index:4}
 #inkAtlas .aStop{position:absolute;width:13%;min-width:44px;aspect-ratio:1;height:auto;display:grid;place-items:center;border:0;box-shadow:none;background:none;padding:0;transform:translate(-50%,-50%);z-index:1;cursor:pointer}
 #inkAtlas .aStop:hover,#inkAtlas .aStop:focus-visible{filter:none;outline:none;z-index:5}
 #inkAtlas .aStop svg{width:100%;height:auto;display:block;filter:drop-shadow(0 3px 0 #100d29) drop-shadow(0 0 5px #130e2a);transition:transform .2s ease-out}
 #inkAtlas .aStop:is(:hover,:focus-visible,:active) svg{transform:translateY(-7%) scale(1.16);filter:drop-shadow(0 2px 0 #100d29) drop-shadow(0 0 9px #ffcf75aa)}
 #inkAtlas .aStop:active svg{transform:scale(.95)}
 #inkAtlas .aStop span{opacity:0;pointer-events:none;position:absolute;top:96%;left:50%;transform:translate(-50%,4px) rotate(-3deg);padding:5px 14px 6px;white-space:nowrap;font:600 clamp(13px,1.35vw,18px)/1.4 var(--serif,serif);letter-spacing:.08em;background:#171329;color:#fffdf4;box-shadow:0 2px #ffe4a4;transition:opacity .16s,transform .17s}
 #inkAtlas .aStop:is(:hover,:active,:focus-visible) span{opacity:1;transform:translate(-50%,0) rotate(-3deg)}
 @media(max-aspect-ratio:6/5){
 #inkAtlas{--size:min(99vw,78vh)}
 #inkAtlas .aTitle{top:4vh;left:6vw;font-size:clamp(37px,5vh,64px)}
 #inkAtlas .aLegend{left:50%;bottom:3.6vh;transform:translateX(-50%);text-align:center;white-space:nowrap}
 #inkAtlas .aLegend div{justify-content:center;margin-bottom:4px}
 }
 @media(max-height:440px) and (min-aspect-ratio:6/5){
 #inkAtlas{--size:min(78vw,96vh)}
 #inkAtlas .aTitle,#inkAtlas .aLegend{left:3vw}
 #inkAtlas .aLegend div{display:grid;gap:4px}
 #inkAtlas .aLegend small{font-size:11px}
 }
 `
 // Paths in the same x,z plane as the flying controls. Keep the illustrated margins clear of the player.
 const k=360/radius,xy=(x,z)=>[400+x*k,400+z*k], locations=sys.stops.map((s,i)=>xy(...([[s.x,s.z],[HX,HZ],[-13,1.8],[19,-12],[-9,-29]][i]||[s.x,s.z])))
 const pos2=xy(pos.x,pos.z)
 let salt=733
 const roll=()=>((salt=Math.imul(salt,1664525)+1013904223>>>0)/4294967296)
 const path=(d,c,w,fill='none',extra='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'" '+extra+'/>'
 const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'
 const points=(n,p)=>Array.from({length:n},(_,i)=>p(i)).join('')
 const group=(x,y,s,inside)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+inside+'</g>'
 const closeLoop=(n,r)=>points(n,i=>{const t=i*TAU/n,d=r(t);return (i?'L':'M')+(d*Math.cos(t)).toFixed(2)+' '+(d*Math.sin(t)).toFixed(2)})+'Z'
 const ink='#191732',cream='#ffecb6'
 const star='<path d="M0 -10Q1 -1 7 0Q1 1 0 10Q-1 1 -7 0Q-1 -1 0 -10" fill="#ffecc0"/>'
 const crown='<path d="M0-23L12-4H7L17 10H10L21 24Q0 29-20 23L-11 10H-17L-7-5H-12Z" stroke="#1a2039" stroke-width="2.5"/><path d="M-15 20L-5 6H-10L-2-6H-6L0-19" stroke="#edffaf" opacity=".44" fill="none" stroke-width="2"/>'
 const mountain='<path d="M-39 15L-19-22L-7-11L5-34L36 15" fill="#343462" stroke="#7661ab" stroke-width="3"/><path d="M-30-2L-19-22L-7-11L-19-15ZM-7-11L5-34L21-7L7-19L2-16L0-20Z" fill="#caa9e6"/>'
 const spore='<path fill="#fff0bd" d="M-3-1H3L4 7Q-1 9-4 7Z"/><path d="M-8 1Q-7-9 0-9Q7-8 8 1Q1 5-8 1" fill="#ff7754" stroke="#562541" stroke-width="1.8"/>'+dot(-2,-5,1.6,'white')+dot(3,-2,1.4,'white')
 const arrow='<path d="M0-19L12 13L0 7L-12 13Z" stroke="#1a1335" stroke-width="4" fill="white" stroke-linejoin="round"/>'
 const contour=closeLoop(174,a=>359+2.6*sin(12*a)+2.1*cos(23*a)+roll()*1.9)
 let ground=group(400,400,1,path(contour,'#b08a6e',2,'url(#atlasShade)')+path(closeLoop(150,a=>369+1.8*sin(a*8)+roll()),'#ffce84',.9))
 for(let j=0;j<4;j++){
  const a=pi*j/2
  ground+=group(400+369*sin(a),400+369*cos(a),1.15,star)
 }
 for(let i=0;i<200;i++){
  const a=roll()*TAU,r=Math.sqrt(roll())*348, x=r*sin(a),z=r*cos(a)
  ground+=dot(400+x,400+z,roll()*1.2+.55,'#afadcf88')
  if(i%17===0)ground+=group(400+x,400+z,.42,star)
 }
 for(let i=0;i<5;i++){
  const [x,y,s]=[[519,165,.8],[224,224,1],[630,510,.94],[245,604,.7],[520,670,.65]][i]
  ground+=group(x,y,s,points(3,j=>path(closeLoop(64,a=>53+13*j+sin(4*a)*5+cos(7*a)*6),'#77659665',1.5)))
 }
 const pins=[...trees].filter(([x,z])=>Math.hypot(x,z)<41&&Math.abs(x-pathX(z))>2.7&&Math.abs(z-5-.9*cos(x*.51))>2.6)
 pins.sort((a,b)=>a[1]-b[1])
 for(const [x,z,r] of pins){
  const [u,v]=xy(x,z)
  if(locations.some(([a,b])=>Math.hypot(a-u,b-v)<52))continue
  const color=['#42777a','#386353','#42587b','#3d8b83','#387571','#437166'][Math.floor(roll()*6)]
  ground+=group(u.toFixed(1),v.toFixed(1),(.46+r*.39).toFixed(2),'<g fill="'+color+'">'+crown+'</g>')
 }
 for(const [x,y,s] of [[161,257,.85],[201,269,.65],[502,149,.83],[658,291,.9],[559,636,.69],[206,580,.77]])ground+=group(x,y,s,mountain)
 const lane=f=>points(174,i=>{const [x,y]=f((i-86.5)*radius/87);return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)})
 const roads=lane(z=>xy(pathX(z),z))+lane(x=>xy(x,5+.9*cos(x*.51)))
 ground+=path(roads,'#211a36',19)+path(roads,'#bc704e',10)+path(roads,'#fad186',7)+path(roads,'#fff0c1',2,'none','stroke-dasharray="4 13"')
 const trails='M321 166Q299 205 362 211T402 272M568 313Q591 342 548 377T540 440M353 430Q375 407 397 427'
 ground+=path(trails,'#ffca7c',3,'none','stroke-dasharray="5 8"')
 const lakeLine=closeLoop(81,t=>9.1*k*(1+.058*cos(t*8)+.04*sin(t*5)))
 ground+=group(...locations[2],1,path(lakeLine,'#24213a',13,'#237c93')+path(lakeLine,'#6ddecb',4)+group(0,0,.91,path(lakeLine,'#62bfd2',2,'#2a6488'))+group(0,0,.8,path(lakeLine,'#70dbdd',1,'none','stroke-dasharray="14 10"'))+points(10,j=>group((j%2?1:-1)*(27+roll()*26),-39+9*j,.67,path('M-9 0q5 3 8 0q5 3 11 0','#9bf0df',2))))
 for(const it of items)if(!it.ready){
  const [x,y]=xy(it.x,it.z)
  ground+=group(x,y,.92,spore)
 }
 const border=path('M-37 0H37M0 37V-37','#d4b89a',1.7)+path('M0 -34L7 -7L30 0L7 7L0 30L-7 7L-30 0L-7 -7Z',cream,2,ink)+path('M0-34L7-7L0 0L-7-7Z',cream,1,cream)
 ground+=group(710,103,1.1,'<circle r="21" stroke="#d4b89a" stroke-width="1.4"/>'+border+'<text fill="'+cream+'" font-family="Quill" font-size="32" font-weight="700" x="0" y="-44" text-anchor="middle">N</text>')
 const gold='#ffce61',rim='#fbe6b8'
 const icons=[
  path('M-38 12Q-22-5-4 5T38 16L20 32H-25Z',rim,3,'#9d6933')+group(-18,3,2.04,spore)+group(4,15,1.35,spore)+path('M7 10Q5-15 10-30Q27-23 20-7L13 2ZM19 12Q24-8 42-9Q38 5 19 12',rim,2,'#6fbe88')+group(-1,-21,1.35,star)+group(28,-29,.9,star),
  dot(-15,-12,23,'#d44f66')+dot(5,-19,21,'#fa705f')+dot(21,-11,16,'#ff9e67')+path('M-8 5L-14 36H18L12 6Z',rim,2,'#855141')+path('M-24-3L-23 23H24L26-5Z',rim,3,'#faac59')+path('M-32 0L1-31L34 0Q1 6-32 0M14-16L15-30H23L22-11',rim,3,'#de4a45')+path('M-6 22V13A7 7 0 0 1 8 13V22M-32 25H32',ink,4,'#486a70')+dot(1,-9,5,cream)+dot(-16,11,4,cream)+dot(17,11,4,cream)+group(-32,-25,.9,star),
  path('M-20-5H30V24H-20Z',rim,3,'#eb9763')+path('M-30-6L5-34L38-6Z',rim,3,'#e05c47')+dot(5,-16,4,cream)+path('M15 22V6H24V22',ink,3,'#6face0')+dot(-13,13,21,ink)+'<circle cx="-13" cy="13" r="18" stroke="#e7b370" stroke-width="5"/>'+path('M-13-5V31M-31 13H5M-26 0L0 26M-26 26L0 0',rim,2)+dot(-13,13,5,gold)+path('M-34 33Q-23 39-10 33Q1 39 9 33T32 33','#99fbff',4),
  path('M-20 29L-37 8L-31-12L-17-7L-5 19L17 3L30-7L40 3L23 30Z',rim,3,'#9063cf')+path('M-13 22L-14-17L5-39L19-14L12 29L0 35Z','#fff3ca',3,'#c583ed')+path('M5-39L0-8L19-14L0 35L0-8L-14-17','#ead7ff',2,'#7852cc')+group(-27,-28,1,star)+group(33,-17,1.03,star)+group(0,-6,1,star),
  '<circle r="33" fill="#201f48" stroke="#809dde" stroke-width="11"/><circle r="27" stroke="#b9f5ed" stroke-width="3"/><circle r="33" stroke="#f9eab5" stroke-dasharray="3 11" stroke-width="7"/>'+path('M4-18A19 19 0 1 0 18 11Q-9 9 4-18Z',gold,1.7,cream)+group(12,-7,.76,star)+path('M-34 32H34M-27 25H27',rim,5)
 ]
 const svgMap=(name,view,art)=>'<svg aria-hidden="true" class="'+name+'" viewBox="'+view+'" stroke-linecap="round" stroke-linejoin="round">'+art+'</svg>'
 const frame=svgMap('aInk','0 0 800 800','<defs><radialGradient id="atlasShade"><stop stop-color="#4c4267"/><stop offset=".85" stop-color="#27354e"/><stop offset="1" stop-color="#1d213b"/></radialGradient></defs>'+ground)
 const cursor=svgMap('aCursor','0 0 800 800',group(...pos2,1,'<circle r="21" fill="#22173970" stroke="#fff" stroke-width="1.8"/><g transform="rotate('+((pi-heading)*180/pi)+')">'+arrow+'</g>'))
 const stops=locations.map(([x,y],i)=>'<button aria-label="'+sys.stops[i].title+'" data-stop="'+i+'" class="aStop" style="left:'+x/8+'%;top:'+y/8+'%">'+svgMap('','-50 -50 100 100',icons[i]||star)+'<span>'+sys.stops[i].title+'</span></button>').join('')
 const name='<div class="aTitle" aria-hidden="true">MAP'+svgMap('','0 0 100 12',path('M1 9Q51 0 98 6M17 11Q38 8 49 9',cream,2))+'<b class="aChinese">月萤之森</b></div>'
 const legend='<div class="aLegend"><div><span>'+svgMap('','-20 -20 40 40',arrow)+'你</span><span>'+svgMap('','-11 -11 22 22',spore)+'星菇</span></div><small>点选地标，飞过去</small></div>'
 body.innerHTML='<style>'+css+'</style><div id="inkAtlas">'+name+frame+stops+cursor+legend+'</div>'
 const pinsDom=[...body.querySelectorAll('.aStop')]
 const listen=new AbortController()
 panel.addEventListener('close',()=>listen.abort(),{once:true})
 panel.addEventListener('click',e=>{
  if(mode==='map'&&(e.target===panel||e.target.id==='inkAtlas'))closePage()
 },{signal:listen.signal})
 panel.addEventListener('keydown',e=>{
  const dir={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]}[e.key]
  if(!dir||mode!=='map'||e.altKey||e.ctrlKey||e.metaKey)return
  e.preventDefault()
  const current=pinsDom.indexOf(document.activeElement)
  const [x,y]=locations[current]||pos2
  let choice=-1,min=Infinity
  locations.forEach(([a,b],i)=>{
   const ahead=(a-x)*dir[0]+(b-y)*dir[1],across=Math.abs((a-x)*dir[1]-(b-y)*dir[0])
   if(i===current||ahead<1)return
   const rank=ahead+across*1.6+across*across/ahead
   if(rank<min){choice=i;min=rank}
  })
  if(choice<0&&current<0)choice=0
  if(choice>=0)pinsDom[choice].focus({preventScroll:true})
 },{signal:listen.signal})
}

;
// Results are committed by gameplay. Ink and paper only observe the book.
const book=createDiscoveryBook({key:sys.book.key,entries:sys.book.entries})
let skimSeconds=0,currentSlip=null,remaining=0
const slip=$('slip')
const drawings={
 moon:'M23 5C8 3 3 14 6 22S22 34 29 22C17 26 10 13 23 5ZM25 9L26 13L30 14L26 15L25 19L24 15L20 14L24 13Z',
 caps:'M3 18C5 4 19 1 26 10Q32 16 30 18Q21 21 4 18ZM12 20Q10 29 15 29Q22 30 20 20M12 13l1-1M19 10l1 1M24 15h1M4 26l3 2M26 28l3-3',
 trade:'M7 22Q11 19 10 12C10 5 22 5 23 12Q23 19 27 21Q17 25 7 22ZM14 25Q17 32 20 25M15 6Q16 1 18 6M6 9L4 15M27 8L30 13',
 sky:'M4 19Q8 21 12 15T29 13Q23 24 12 22L7 28M9 15Q12 6 23 4Q22 7 19 10M15 19L22 16',
 pond:'M2 21q3 3 7 0t7 0t7 0t7 0M6 26q3 3 7 0t7 0t7 0M16 4Q16 12 9 13Q16 13 16 19Q17 13 23 13Q17 12 16 4Z'
}
const glyph=id=>'<svg class="motif" aria-hidden="true" viewBox="0 0 33 33"><path d="'+drawings[id]+'"/></svg>'
const checkMark='<svg class="tick" viewBox="0 0 30 30" aria-hidden="true"><path d="M3 16Q8 18 11 24Q18 13 29 4L12 22"/></svg>'
const strike='<svg class="scrawl" aria-hidden="true" viewBox="0 0 168 13" preserveAspectRatio="none"><path pathLength="1" d="M2 10Q42 5 95 6T165 3Q152 6 115 8"/></svg>'
function inkLine(row){
 return '<span class="ink-line">'+(row.done?row.line+strike:row.hint)+'</span>'
}
function discoveries(){
 const rows=book.rows(),count=rows.filter(row=>row.done).length
 const focused=currentSlip?.id
 dismissSlip()
 const summary=book.persistent?'手记存于本浏览器，背包刷新后清空。':'仅本页暂存，刷新后手记和背包清空。'
 let html='<div class="tally"><span>已发现 <b>'+count+' / '+rows.length+'</b></span><div aria-hidden="true"><i style="width:'+count/rows.length*100+'%"></i></div></div><ol class="finds">'
 for(const row of rows){
  const title=row.done?row.title:row.clue
  html+='<li class="'+(row.done?'found':'latent')+(focused===row.id?' chosen':'')+'">'+glyph(row.id)+
   '<div><span class="what">'+title+'</span><br>'+inkLine(row)+'</div>'+
   '<div class="score">'+(row.done?'<span class="sr">已完成</span>'+checkMark:'<span class="sr">未完成</span>')+
   (row.goal>1?row.current+' / '+row.goal:'')+'</div></li>'
 }
 body.innerHTML=html+'</ol><div class="save-note">'+summary+'</div>'
}
function dismissSlip(){
 slip.hidden=true;currentSlip=null;slip.replaceChildren()
}
function showDiscoveries(dt){
 if(document.hidden)return
 if(currentSlip){
  if(slip.matches(':focus-visible')||matchMedia('(hover:hover)').matches&&slip.matches(':hover'))return
  remaining-=dt
  if(remaining<=0)dismissSlip()
  return
 }
 currentSlip=book.next()
 if(!currentSlip)return
 const row=currentSlip
 remaining=4.8
 slip.innerHTML=glyph(row.id)+'<span><span class="what">'+row.title+'</span><br>'+inkLine(row)+'</span>'+checkMark
 slip.setAttribute('aria-label','已记下「'+row.title+'」，'+row.line+'。打开林间手记')
 slip.hidden=false
 $('announce').textContent='已记下「'+row.title+'」，'+row.line
}
slip.onclick=$('journal').onclick=()=>openPage('journal')
function flightNotes(){
 const rows=[['前进、后退','W','S'],['向左、向右','A','D'],['上升、下降','↑','↓'],['加速飞行','Shift'],['环顾、缩放','拖动','滚轮'],['视角回正','C'],['进出树屋','E'],['切换光线','T']]
 body.innerHTML='<p class="prose">贴着小径飞，摘几朵红星菇。<br>带去树屋，找榛子换点飞行魔法。</p>'+
 '<div class="moves">'+rows.map(([label,...keys])=>'<div>'+label+'<span>'+keys.map(key=>'<kbd>'+key+'</kbd>').join('')+'</span></div>').join('')+'</div>'+
 '<p class="touchNote">左手摇杆转向，右手箭头升降。按住扫帚冲刺，拖动环顾，双指缩放。</p>'+
 '<label><input type="checkbox" id="quiet" '+(low?'checked':'')+'>减少动态效果</label>'+
 '<div class="links shortcuts"><button data-menu="journal">林间手记<kbd>J</kbd></button><button data-menu="map">森林地图<kbd>M</kbd></button><button data-menu="bag">背包<kbd>B</kbd></button><button data-stop="0">起点<kbd>R</kbd></button></div>'
 $('quiet').onchange=e=>{low=orbit.config.reduced=e.target.checked;document.body.classList.toggle('low',low)}
}

const panel=$('panel'),body=$('bodytext'),svg=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
let shop=null,toastUntil=0,lastMap=-1,shopHeight=0,lastFrame=0
let frameCost=0,frameN=0,pixel=Math.min(1.6,devicePixelRatio)
function resize(){
 const w=innerWidth,h=innerHeight
 document.body.style.setProperty('--stage',Math.min(h*.36,Math.max(155,h-456))+'px')
 renderer.setPixelRatio(pixel);renderer.setSize(w,h,false)
 cam.aspect=w/h
 gardenLetters.scale.x=cam.aspect<.76?Math.max(.52,cam.aspect*1.32):1
 gardenLetters.position.x=cam.aspect<.76?-.68:-.36
 cam.fov=cam.aspect<.97?43:34;cam.updateProjectionMatrix()
 orbit.resize(w,h)
 shopHeight=w<=720?Math.min(h*.4,Math.max(170,h-437)):h
 if(shop)shop.resize(w/shopHeight)
}
function notice(str){
 $('toast').textContent=str;$('toast').classList.add('show');toastUntil=gameTime+2.6
}
function popNumber(pt){
 const p=pt.project(cam),e=document.createElement('i')
 e.innerHTML=svg('fungus')+'+1';e.style.left=between(innerWidth*(p.x+1)*.5,55,innerWidth-55)+'px';e.style.top=between(innerHeight*(1-p.y)*.5,125,innerHeight-104)+'px'
 $('floats').append(e)
 setTimeout(()=>e.remove(),1180)
}
function updateQuest(){
 $('amount').textContent=currency()
 $('bag').classList.toggle('active',collected.size>0)
 $('wallet').hidden=total===0
}
function mapStop(index){
 closePage();teleport(sys.stops[index]);flash()
}
function wordArc(text,point){
 if(low)return
 const p=point.project(cam),e=document.createElement('span')
 e.className='word';e.setAttribute('aria-hidden','true')
 e.style.left=between(innerWidth*(p.x+1)*.5,93,innerWidth-93)+'px';e.style.top=between(innerHeight*(1-p.y)*.5,125,innerHeight-104)+'px'
 Array.from(text).forEach((letter,i)=>{
  const b=document.createElement('b');b.textContent=letter
  b.style.setProperty('--i',i);b.style.setProperty('--lift',(-33*sin(pi*i/(text.length-1)))+'px')
  e.append(b)
 })
 $('floats').append(e);setTimeout(()=>e.remove(),1850)
}
let currentSpot=''
const signPt=V(signX,1.12,signZ+.32)
const storePt=V(HX+2.43,3.4,HZ+4.41)
function hud(){
 if(gameTime>toastUntil)$('toast').classList.remove('show')
 const hgt=pos.y-altitude(pos.x,pos.z)
 $('height').textContent=Math.max(0,Math.round(hgt))
 $('altimeter').hidden=hgt<3.85
 nearShop=canEnter()
 const mapDist=dist(pos.x-signPt.x,pos.z-signPt.z,(pos.y-2)*.8)
 const goal=nearShop?'action':mapDist<(currentSpot==='marker'?8.65:7.53)?'marker':''
 const p=goal==='action'?storePt:signPt
 const point=p.clone().project(cam)
 let x=(point.x+1)*innerWidth/2,y=(1-point.y)*innerHeight/2
 const show=goal&&point.z>0&&point.z<1&&!orbit.held&&x>0&&x<innerWidth&&y>0&&y<innerHeight-18
 currentSpot=show?goal:''
 $('marker').hidden=currentSpot!=='marker'
 $('action').hidden=currentSpot!=='action'
 if(!show)return
 const el=$(goal)
 const riderPt=pos.clone().project(cam),rx=(riderPt.x+1)*innerWidth*.5,ry=(1-riderPt.y)*innerHeight*.5
 if(x>rx-48&&x<rx+137&&abs(ry-y)<95)y=Math.min(y,ry-102)
 el.style.left=between(x,124,innerWidth-(y<237?88:38))+'px'
 el.style.top=between(y,48,innerHeight-62)+'px'
}
function buttons(){
 const store=mode==='store'
 let html='<div class="balance">'+svg('fungus')+'可用星菇 <b>'+mushrooms+'</b></div><div class="goods">'
 for(let p of sys.stock){
  const owned=collected.has(p.id),on=enabled.has(p.id),limit=store&&(owned||mushrooms<p.price)
  if(!store&&!owned)continue
  html+='<article>'+svg(p.id)+'<div><b>'+p.title+'</b><small>'+p.desc+'</small></div><button class="buy '+(!store&&on?'off':'')+'" data-id="'+p.id+'" aria-label="'+(store?(owned?'已拥有'+p.title:('购买'+p.title+'，需 '+p.price+' 朵星菇')):(on?'卸下':'装备')+p.title)+'" '+(limit?'disabled':'')+'>'+(store?(owned?'已拥有':svg('fungus')+p.price):(on?'卸下':'装备'))+'</button></article>'
 }
 if(!store&&!collected.size)html+='<div class="empty">'+svg('sack')+'<p>背包还是空的</p>低飞采集 3 朵星菇，去橡果树屋换道具。<div class="links" style="justify-content:center"><button data-menu="map">在地图上找树屋</button></div></div>'
 if(store)html+='<small style="color:#decfae">用星菇购买后自动装备，可在背包中卸下。</small>'
 body.innerHTML=html+'</div>'
}
const transaction=createPlayAction({
 check:id=>{
  const p=sys.stock.find(s=>s.id===id)
  if(!p||!['store','bag'].includes(mode))return '道具不可用'
  if(mode==='bag')return collected.has(id)?null:'还未购买'
  if(collected.has(id))return '已经拥有这件道具'
  if(mushrooms<p.price)return '还差 '+(p.price-mushrooms)+' 朵星菇'
  return null
 },
 apply:id=>{
  const p=sys.stock.find(o=>o.id===id)
  if(mode==='store'){
   mushrooms-=p.price;collected.add(id);enabled.add(id)
   return p.title+'已装备  ·  星菇 −'+p.price
  }
  if(enabled.has(id)){enabled.delete(id);return '已卸下'+p.title}
  enabled.add(id);return '已装备'+p.title
 },
 render:e=>{
  if(e.phase==='committed'){
   if(mode==='store')book.record('trade')
   buttons();updateQuest()
   const a=body.querySelector('[data-id="'+e.target+'"]')
   ;(a&&!a.disabled?a:$('back')).focus({preventScroll:true})
   $('feedback').textContent=e.result
  }else if(e.phase==='blocked')$('feedback').textContent=e.reason
 }
})
function flash(){
 if(low)return
 const v=$('veil');v.style.transition='none';v.style.opacity='.64'
 requestAnimationFrame(()=>{v.style.transition='opacity .42s';v.style.opacity=0})
}
function openPage(page){
 if(phase!=='fly')return
 if(page==='store'&&!canEnter())return
 const first=!mode
 freeze();mode=page
 $('hud').hidden=true
 $('floats').replaceChildren()
 $('toast').classList.remove('show')
 $('feedback').textContent=''
 $('back').textContent=page==='store'?'离开树屋':page==='pause'?'继续飞行':'返回森林'
 panel.classList.toggle('store',page==='store')
 $('bubble').hidden=page!=='store'
 const meta={journal:['FIELD NOTES','林间手记'],store:['ACORN SHOP','橡果树屋'],map:['MOONLIT WOODS','森林地图'],bag:['TRAVEL BAG','旅行背包'],pause:['FLIGHT NOTES','飞行手记']}[page]
 $('eyebrow').textContent=meta[0];$('title').textContent=meta[1]
 if(page==='store'){
  if(!shop)shop=makeShop()
  shop.resize(innerWidth/shopHeight);flash();buttons()
  if(mushrooms<3&&!collected.size)$('feedback').textContent='再采 '+(3-mushrooms)+' 朵星菇就能换萤火铃。'
 }else if(page==='bag')buttons()
 else if(page==='map'){
  openAtlas()
 } else if(page==='journal')discoveries()
 else flightNotes()
 if(first)panel.showModal()
 panel.scrollTop=0;$('close').focus({preventScroll:true})
}
function closePage(){
 if(!mode)return
 const was=mode;mode='';panel.close();$('hud').hidden=false;freeze()
 if(was==='store')flash()
 el.focus({preventScroll:true});hud()
}
panel.oncancel=e=>{e.preventDefault();closePage()}
body.onclick=e=>{
 const btn=e.target.closest('button');if(!btn||btn.disabled)return
 if(btn.dataset.id)transaction.begin(btn.dataset.id).commit()
 if(btn.dataset.menu)openPage(btn.dataset.menu)
 if(btn.dataset.stop!==undefined)mapStop(+btn.dataset.stop)
}
$('back').onclick=$('close').onclick=closePage
$('action').onclick=()=>openPage('store')
$('marker').onclick=$('radar').onclick=()=>openPage('map')
let blendLeft=0
function cycleSky(){
 mood=(mood+1)%3;blendLeft=1.25
 $('time').innerHTML=mood===2?svg('moon'):svg(mood===0?'day':'dusk')
 $('time').title=theme[mood].name+' · 切换光线 T'
 document.body.dataset.light=mood
 $('time').setAttribute('aria-label','切换光线，当前'+theme[mood].name)
}
$('time').onclick=cycleSky
$('pause').onclick=()=>openPage('pause')
$('bag').onclick=()=>openPage('bag')
const motionKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyZ','ShiftLeft','ShiftRight','Space']
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return
 const c=e.code
 if(phase!=='fly'){
  if(c==='Enter'||c==='Space'||motionKeys.includes(c)){
   e.preventDefault();takeoff()
   if(c!=='Space'&&motionKeys.includes(c))downKeys.add(c)
  }
  return
 }
 if(mode){
  if(mode==='pause'&&!e.repeat){
   const target={KeyJ:'journal',KeyB:'bag',KeyM:'map'}[c]
   if(target){openPage(target);return}
   if(c==='KeyR'){mapStop(0);return}
  }
  if(!e.repeat&&((mode==='journal'&&c==='KeyJ')||(mode==='map'&&c==='KeyM')||(mode==='bag'&&c==='KeyB')||(mode==='store'&&c==='KeyE')))closePage()
  return
 }
 if((c==='Space'||c==='Enter')&&e.target.closest('button'))return
 if(!e.repeat&&c==='Enter'&&currentSpot){e.preventDefault();openPage(currentSpot==='action'?'store':'map');return}
 if(motionKeys.includes(c)){e.preventDefault();downKeys.add(c);if(!e.repeat)el.focus({preventScroll:true});return}
 if(e.repeat)return
 if(c==='Escape'||c==='KeyP'){e.preventDefault();openPage('pause')}
 if(c==='KeyT')cycleSky()
 if(c==='KeyC')pilot.center(heading)
 if(c==='KeyB')openPage('bag')
 if(c==='KeyJ')openPage('journal')
 if(c==='KeyM')openPage('map')
 if(c==='KeyE'){if(canEnter())openPage('store');else notice('飞近树屋正门再进入')}
 if(c==='KeyR')teleport(home)
 if(c==='Equal'||c==='Minus')orbit.zoomTo(orbit.target.zoom*(c==='Minus'?.86:1.16))
})
addEventListener('keyup',e=>downKeys.delete(e.code))
addEventListener('blur',freeze)
document.addEventListener('visibilitychange',()=>{if(document.hidden)freeze();lastFrame=0})
el.onpointerdown=e=>{
 if(phase==='fly'&&e.button===0&&!mode&&pilot.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,e.pointerType)){
  el.setPointerCapture(e.pointerId);el.focus()
 }
}
el.onpointermove=e=>{if(orbit.owns(e.pointerId))pilot.move(e.pointerId,e.clientX,e.clientY,e.timeStamp)}
el.onpointerup=e=>{if(orbit.owns(e.pointerId))pilot.up(e.pointerId,e.timeStamp)}
el.onpointercancel=el.onlostpointercapture=e=>{if(orbit.owns(e.pointerId))pilot.cancelGesture()}
el.onwheel=e=>{e.preventDefault();if(phase!=='fly')return;orbit.wheel(e.deltaY,e.deltaMode,e.clientX,e.clientY)}
const pad=$('stick')
function joystick(e){
 if(e.pointerId!==padId)return
 const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const d=Math.max(39,dist(x,y));stick={x:x/d,y:y/d}
 $('nub').style.transform='translate('+stick.x*35+'px,'+stick.y*35+'px)'
}
pad.onpointerdown=e=>{if(padId===null){padId=e.pointerId;pad.setPointerCapture(padId);joystick(e)}}
pad.onpointermove=joystick
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===padId){padId=null;stick=null;$('nub').style.transform=''}}
for(let b of document.querySelectorAll('[data-drive]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);b.classList.add('held');downKeys.add(b.dataset.drive)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{b.classList.remove('held');downKeys.delete(b.dataset.drive)}
}
function loop(ms){
 const elapsed=lastFrame?(ms-lastFrame)*.001:1/60,dt=Math.min(.055,elapsed)
 lastFrame=ms;fxTime+=dt
 if(!mode){
  if(blendLeft>0){blendLeft-=dt;setLight(blendLeft<=0||low?1:1-Math.exp(-dt*4.3))}
  drift(fxTime)
  if(phase!=='fly')leadShot(dt)
  else {
  gameTime+=dt
  updateWorld(dt)
  showDiscoveries(dt)
  hud()
  }
  if(elapsed<.22){
   frameCost+=elapsed;frameN++
   if(frameN>=80){
    if(frameCost/frameN>.031&&pixel>.92){pixel=Math.max(.92,pixel*.82);renderer.setPixelRatio(pixel)}
    frameCost=frameN=0
   }
  }
 }
 if(mode==='store'){
  shop.animate(fxTime,dt,low)
  renderer.setViewport(0,innerHeight-shopHeight,innerWidth,shopHeight)
  renderer.render(shop.scene,shop.camera)
 }else{
  renderer.setViewport(0,0,innerWidth,innerHeight)
  if(phase==='fly')reflectWater();renderer.render(forest,cam)
 }
 requestAnimationFrame(loop)
}
addEventListener('resize',()=>{freeze();resize();setCamera()})
document.body.classList.toggle('low',low)
setLight(1);resize();orbit.config.reduced=low;place(home);updateQuest()
if(matchMedia('(pointer:coarse)').matches)$('verb').textContent='TAP TO'
requestAnimationFrame(loop)

