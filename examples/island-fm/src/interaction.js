
let active=null,contacts=new Map(),ticks=[],hintGone=false,orientHelp=null;
const nudge=$('#nudge'),orient=$('#orient'),home=$('#home');
function tell(mode){
 if(!hintGone){hintGone=true;nudge.classList.add('hide')}
 if(mode==='spin'&&!orientHelp&&W>350){orient.classList.add('reveal');orientHelp=setTimeout(()=>orient.classList.remove('reveal'),3200)}
 if(mode==='orbit'){orient.classList.remove('reveal');orientHelp=-1}
}
function cancelInput(){
 orbit.cancel();active=null;contacts.clear();endScrub(false);scrub.hidden=true;ticks=[];coast=0;renderFlag=true;
}
function resetPose(){
 cancelInput();orbit.restore(HOME,reduce.matches);renderFlag=true;model.focus({preventScroll:true})
}
home.onclick=resetPose;
function coords(e){const r=model.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,id:e.pointerId,t:e.timeStamp,type:e.pointerType}}
function down(e){
 if(e.button!==0||contacts.size>=2||!view)return;
 e.preventDefault();model.setPointerCapture(e.pointerId);
 const p=coords(e);contacts.set(p.id,p);
 if(contacts.size===2){
  if(active){if(active.mode==='disc')endScrub(active.moved);active=null}
  for(const a of contacts.values())if(!orbit.owns(a.id))orbit.down(a.id,a.x,a.y,p.t,a.type);
  tell('orbit');coast=0;return;
 }
 const h=view.hit(p.x,p.y),mode=e.shiftKey?'case':h.part;
 orbit.restore(orbit.snapshot());
 if(mode!=='disc')orbit.down(p.id,p.x,p.y,p.t,p.type);
 else{
  if(mode==='disc'){coast=0;ticks=[]}
  active={...p,mode,moved:false,lastA:h.a,lastR:h.d,vol:volume,x0:p.x,y0:p.y,lastT:p.t};
 }
 renderFlag=true
}
function move(e){
 const p=coords(e);if(!contacts.has(p.id))return;
 contacts.set(p.id,p);renderFlag=true;
 if(orbit.owns(p.id)){
  const what=orbit.move(p.id,p.x,p.y,p.t);if(what)tell('orbit');return;
 }
 if(!active||active.id!==p.id)return;
 const a=active;
 if(!a.moved&&Math.hypot(p.x-a.x0,p.y-a.y0)<(p.type==='touch'?8:4.5))return;
 if(a.mode==='disc'){
  let h=view.hit(p.x,p.y);
  let diff=Math.atan2(Math.sin(h.a-a.lastA),Math.cos(h.a-a.lastA));
  if(h.d<.19||a.lastR<.19||Math.abs(diff)>2.86)diff=0;
  if(!a.moved)tell('spin');
  if(diff){
   if(ticks.length&&ticks[ticks.length-1].d*diff<0&&Math.abs(diff)>.013)ticks=[];
   ticks.push({t:p.t,from:Math.max(a.lastT,p.t-55),d:diff});
   ticks=ticks.filter(q=>p.t-q.t<=85);
   spinBy(diff);a.lastT=p.t;
  }
  a.lastR=h.d;a.lastA=h.a;
 }
 a.moved=true;a.x=p.x;a.y=p.y;
}
function release(e){
 const p=coords(e);if(!contacts.has(p.id))return;
 if(e.type!=='pointerup'){cancelInput();scrub.hidden=true;return}
 contacts.delete(p.id);
 if(orbit.owns(p.id)){orbit.up(p.id,p.t);return}
 if(!active||active.id!==p.id)return;
 const a=active;active=null;
 if(a.mode==='disc'){
  if(!a.moved){togglePlay();tell('tap')}
  else {
   endScrub(true);
   if(ticks.length&&p.t-a.lastT<78&&!reduce.matches){
    const span=Math.max(14,a.lastT-ticks[0].from);
    coast=clamp(1000*ticks.reduce((s,v)=>s+v.d,0)/span,-20,20)*Math.exp(-.012*(p.t-a.lastT));
   }
   ticks=[];
  }
 }
 scrub.hidden=true;renderFlag=true
}
function prepareWorld(){
 try{view=makeWorld()}
 catch(err){
  const fresh=model.cloneNode(true);model.replaceWith(fresh);model=fresh;
  view=simpleWorld();
 }
}
prepareWorld();
model.addEventListener('pointerdown',down);
model.addEventListener('pointermove',move);
for(const kind of ['pointerup','pointercancel','lostpointercapture'])model.addEventListener(kind,release);
model.addEventListener('wheel',e=>{
 if(e.metaKey||e.ctrlKey||active)return;e.preventDefault();const p=coords(e);
 orbit.wheel(e.deltaY,e.deltaMode,p.x,p.y);tell('orbit');renderFlag=true
},{passive:false});
model.oncontextmenu=e=>e.preventDefault();
function blurAll(){cancelInput();dragRange=false;scrub.hidden=true;lastFrame=performance.now()}
window.addEventListener('blur',blurAll);
document.addEventListener('visibilitychange',blurAll);
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Escape'){volumeOpen(false);resetPose();return}
 if(e.target.matches('input'))return;
 if(e.code==='Space'){
  if(e.target.matches('button')&&e.target.matches(':focus-visible'))return;
  e.preventDefault();if(!e.repeat)togglePlay();return;
 }
 if(e.code==='KeyR'){resetPose();return}
 if(e.code==='KeyM'){setVolume(volume?0:lastGain);return}

 const sign=e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1;
 if(e.code.startsWith('Arrow')){
  e.preventDefault();const vertical=e.code==='ArrowUp'||e.code==='ArrowDown';
  if(e.target===model&&!e.shiftKey){orbit.rotate(vertical?0:-sign*.17,vertical?sign*.11:0);tell('orbit')}
  else if(vertical)setVolume(volume-sign*.05);
  else if(e.shiftKey)seekTo(timeNow()+sign*5);else if(!e.repeat)skip(sign*10);
  renderFlag=true
 }
 if(e.code==='Equal'||e.code==='Minus'){e.preventDefault();orbit.zoomTo(orbit.target.zoom*(e.code==='Equal'?1.15:1/1.15));renderFlag=true}
});
function resizePlayer(){
 cancelInput();W=model.clientWidth;H=model.clientHeight;if(!W||!H)return;
 orbit.resize(W,H);view.resize();shade();
 if(!hintGone){
  const p=view.center(),r=p.radius,side=p.x-r>172;
  const tx=side?p.x-r-84:Math.max(64,p.x-r*.80);
  const ty=side?p.y-r*.42:Math.max(101,p.y-r*.63-38);
  nudge.style.left=tx+'px';nudge.style.top=ty+'px';
  const dx=p.x-r*(side ? .94 : .717)-tx-6,dy=p.y-r*(side ? .215 : .418)-ty-13;
  const path=$('#nudge path'),h=clamp(dx*.16,10,27);
  const pathD=side ? 'M0 0C'+(dx*.23)+' '+(dy+h)+' '+(dx*.64)+' '+(dy+h)+' '+dx+' '+dy : 'M0 0 Q-22 '+(dy*.73)+' '+dx+' '+dy;
  const barb=clamp(r*.05,9,16);
  path.setAttribute('d',side ? pathD+'m-'+barb+' 2 q'+(barb*.8)+' -.5 '+barb+' -2 q-2 '+(barb*.52)+' -1 '+barb : pathD+'m-15 1 15 -1 -4 -15');
 }
 renderFlag=true;
}
let lastFrame=performance.now(),lastBar=0,motor=0,oldPose=orbit.snapshot();
function frame(ms){
 requestAnimationFrame(frame);if(document.hidden||!W||!H)return;
 const dt=clamp((ms-lastFrame)/1000,0,.05);lastFrame=ms;
 let pose=orbit.tick(dt);
 const posChange=Math.abs(oldPose.pitch-pose.pitch)+Math.abs(oldPose.yaw-pose.yaw)+Math.abs(oldPose.zoom-pose.zoom)+Math.abs(oldPose.offsetX-pose.offsetX)+Math.abs(oldPose.offsetY-pose.offsetY);
 if(posChange>1e-6||renderFlag){
  oldPose={...pose};
  home.classList.toggle('hide',Math.abs(Math.sin((pose.yaw-HOME.yaw)/2))+Math.abs(pose.pitch-HOME.pitch)+Math.abs(pose.zoom-1)+Math.abs(pose.offsetX)+Math.abs(pose.offsetY)<.012)
 }
 const held=active?.mode==='disc';
 if(!held){
  const target=playing&&!reduce.matches ? TAU/8 : 0;
  motor+=(target-motor)*(1-Math.exp(-dt*6));
  if(Math.abs(motor)<.001)motor=0;
  if(coast){
   const k=2.23,remain=Math.exp(-dt*k);
   spinAngle+=coast*(1-remain)/k;coast*=remain;if(Math.abs(coast)<.01)coast=0
  }
  spinAngle+=motor*dt;
 }else motor=0;
 if(playing&&ms-lastBar>=66){tickBar();lastBar=ms}
 if(renderFlag||posChange>.000001||coast||motor||playing&&ms-lastBar<5){
  view.draw(dt);renderFlag=false;
 }
}
function mount(){
 resizePlayer();
 new ResizeObserver(resizePlayer).observe($('#stage'));
 reduce.addEventListener('change',()=>{orbit.config.reduced=reduce.matches;cancelInput()});
 model.addEventListener('webglcontextlost',e=>{e.preventDefault();notify('正在恢复画面')});
 model.addEventListener('webglcontextrestored',()=>{renderFlag=true});
 requestAnimationFrame(frame)
}
mount();
