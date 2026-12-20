// This numeric replay tests the controller, not the rendering rate or the device.
import assert from 'node:assert/strict'
import '../assets/orbit.js'
import {createHelm,helmInput,sailingPose,sternYaw,sailStep} from '../assets/helm.mjs'
const {sin,cos,abs,PI}=Math
const wrap=x=>Math.atan2(sin(x),cos(x))
const key=(...codes)=>helmInput(new Set(codes))
const stick=(x,y)=>helmInput(new Set(),{x,y})
assert.deepEqual(stick(.1,-1),key('KeyW'))
assert.deepEqual(stick(-.05,1),key('ArrowDown'))
assert.deepEqual(stick(-1,-.08),key('KeyA'))
assert.deepEqual(stick(1,.06),key('ArrowRight'))
assert.deepEqual(stick(.12,-.12),key())
let scenarios=0
for(const hz of [20,30,60,90,120,144,240])for(const quiet of [true,false])for(const side of [1,-1]){
 const d={heading:3.11*side,speed:0}
 const driver={d,step(dt,{turn,thrust}){
  d.heading=wrap(d.heading+turn*2.11*dt)
  d.speed=thrust*6
 }}
 const orbit=createExplorableOrbit({...sailingPose(d.heading),reduced:quiet})
 orbit.resize(1080,720)
 const helm=createHelm(orbit)
 const error=()=>abs(wrap(orbit.pose.yaw-sternYaw(d.heading)))
 const frame=input=>{
  const n=Math.ceil(120/hz)
  for(let i=0;i<n;i++)sailStep(driver,helm,input,1/hz/n,0,quiet)
  orbit.tick(1/hz)
 }
 const play=(input,seconds=1)=>{for(let i=0;i<hz*seconds;i++)frame(input)}
 const back=key(side>0?'KeyA':'KeyD','KeyS')
 for(let k=0;k<hz*6;k++){
  const old=orbit.pose.yaw
  frame(back)
  assert((orbit.pose.yaw-old)*side>0&&abs(orbit.pose.yaw-old)<2.12/hz)
  assert(error()<(quiet?1e-7:.38)&&d.speed<0)
 }
 helm.down(1,120,125,10,'touch')
 assert.equal(helm.move(1,415,210,140),'orbit')
 play(back,.06)
 assert(helm.looking&&!helm.following&&d.speed<0&&error()>.5)
 helm.down(2,300,190,145,'touch')
 assert.equal(helm.move(2,100,300,215),'pinch')
 assert(orbit.target.zoom>1.5)
 assert.equal(helm.up(2,256),'pinch')
 assert.notEqual(helm.up(1,257),'tap')
 const forward=key('KeyW')
 play(forward)
 assert(helm.looking&&d.speed>0)
 play(forward,3)
 assert(helm.following&&error()<.0001&&orbit.pose.zoom>1.5)
 helm.setKeep(true)
 helm.down(3,80,200,561)
 helm.move(3,450,261,621);helm.up(3,711)
 play(forward,3)
 assert(helm.looking&&error()>1)
 helm.center(d.heading)
 play(forward,3)
 assert(error()<.0001&&d.speed>0&&abs(orbit.pose.zoom-sailingPose(0).zoom)<.002)
 helm.cancel(true)
 assert(!helm.steering&&!orbit.held)
 orbit.restore({...sailingPose(d.heading),yaw:d.heading})
 frame(forward)
 assert(d.speed>0)
 play(forward,3)
 assert(error()<.0001)
 scenarios++
}
console.log('Follow, steer, reverse, release, orbit and pinch passed in',scenarios,'replays.')
