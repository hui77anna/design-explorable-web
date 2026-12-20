// The bow faces (sin h, cos h) on XZ. Orbit yaw is the vector from aim to eye.
// Neither the joystick nor heading ever reads back from the rendered camera.
const {sin,cos,PI,abs}=Math
const wrap=a=>Math.atan2(sin(a),cos(a))
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
export const sternYaw=heading=>wrap(heading+PI)
const pitch=.902,zoom=1.17
export const sailingPose=(h,lift=0)=>({yaw:sternYaw(h),pitch:pitch+lift,zoom})
// Keep a straight channel on *each* axis, even at the edge of a circular stick.
const axis=t=>abs(t)<=.135?0:Math.sign(t)*clamp((abs(t)-.135)/.865)
export function helmInput(keys,stick){
 if(stick)return {thrust:axis(-stick.y),turn:axis(-stick.x)}
 const pressed=(a,b)=>Number(keys.has(a)||keys.has(b))
 return {
  thrust:pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown'),
  turn:pressed('KeyA','ArrowLeft')-pressed('KeyD','ArrowRight')
 }
}

// Translating the focus with the boat always continues. Only yaw and pitch
// change owners. Returning from a look-around never feeds back to the helm.
export function createHelm(orbit,elevation=()=>0){
 const {pose,target,config}=orbit
 const dragDamping=config.damping
 let active=false,tracking=false,manual=false,keep=false,delay=0
 let previous=0,omega=0,tiltV=0
 const resetSpring=()=>{omega=tiltV=0}
 function release(){
  tracking=false
  config.damping=dragDamping
  resetSpring()
 }
 function take(h){
  if(orbit.held)return
  orbit.cancel()
  resetSpring()
  previous=h
  delay=0;manual=false;tracking=true
  target.pitch=pose.pitch;target.yaw=pose.yaw
  config.damping=dragDamping
 }
 function center(h){
  // C only controls the view, never the rudder or an active route.
  orbit.cancel()
  if(!tracking)take(h)
  orbit.zoomTo(zoom)
 }
 function request(h,engaged){
  active=!!engaged
  if(!active||tracking||orbit.held)return
  if(manual&&(keep||delay>0))return
  take(h)
 }
 function step(h,dt,speed=0){
  if(!tracking){
   if(manual&&!orbit.held){
    // A view left at rest stays there until the next departure.
    if(!active){delay=0;config.damping=dragDamping}
    else if(!keep){
     delay=Math.max(0,delay-dt)
     if(delay<=0)take(h)
    }
   }
   return
  }
  if(dt<=0)return
  // Exact critically damped response, with bounded error on a long return.
  // Damping the angle itself lets the bow lead through the start of a turn
  // and the view settle progressively after the player releases the rudder.
  const w=11.6,decay=Math.exp(-w*dt)
  const rate=abs(wrap(h-previous))/dt
  previous=h
  const cap=2*Math.max(2.22,1.26*rate)/w
  let diff=wrap(h+PI-pose.yaw)
  if(abs(diff)>PI-.07&&diff*omega<0)diff-=Math.sign(diff)*2*PI
  const yawError=Math.max(-cap,Math.min(cap,diff))
  const yawC=omega-w*yawError
  const desired=pitch+elevation()
  const tiltError=Math.max(-.26,Math.min(.26,desired-pose.pitch))
  const tiltC=tiltV-w*tiltError
  if(config.reduced){
   pose.yaw+=wrap(diff);pose.pitch=desired
   resetSpring()
  }else{
   pose.yaw+=yawError*(1-decay)+yawC*dt*decay
   omega=(omega-w*yawC*dt)*decay
   pose.pitch+=tiltError*(1-decay)+tiltC*dt*decay
   tiltV=(tiltV-w*tiltC*dt)*decay
  }
  if(!active&&abs(speed)<.12&&abs(diff)<.00005&&abs(omega)<.0004&&abs(tiltError)<.00005&&abs(tiltV)<.0004){
   pose.yaw+=wrap(h+PI-pose.yaw);pose.pitch=desired
   release()
  }
  target.yaw=pose.yaw;target.pitch=pose.pitch
 }
 function down(...args){
  if(!orbit.down(...args))return false
  // Do not cancel a turn on a tap. A real drag takes over in move().
  return true
 }
 function move(...args){
  const action=orbit.move(...args)
  if(!action)return action
  if(tracking)release()
  manual=true
  config.damping=active?Math.max(dragDamping,11):dragDamping
  return action
 }
 function up(...args){
  const action=orbit.up(...args)
  if(!orbit.held&&manual&&action!=='tap'){
   delay=active?1.35:0
  }
  return action
 }
 function cancelGesture(){
  orbit.cancel()
  if(manual)delay=active?1.35:0
 }
 function cancel(resetView=false){
  orbit.cancel()
  if(tracking||manual){
   target.yaw=pose.yaw;target.pitch=pose.pitch
  }
  active=false;manual=!resetView&&manual&&keep;delay=0
  release()
 }
 function setKeep(value){
  if(keep===!!value)return
  keep=!!value
  if(keep){
   // Selecting hold after looking around should keep that visible angle.
   release()
   manual=true;delay=0
  }else if(manual)delay=active?1.35:0
 }
 return {request,step,center,down,move,up,cancelGesture,cancel,setKeep,
  get steering(){return active},get following(){return tracking},get looking(){return manual}}
}

export function sailStep(driver,helm,input,dt,time,reduced){
 const {pilot,thrust,turn,brake}=input
 helm.request(driver.d.heading,!!(pilot||thrust||turn||brake))
 driver.step(dt,input,time,reduced)
 helm.step(driver.d.heading,dt,driver.d.speed)
}
