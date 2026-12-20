const assert=require('node:assert/strict')
require('../assets/orbit.js')
const cam=(detail=false,extra={})=>{const c=createExplorableOrbit({detail,...extra}); c.resize(1280,720); return c}
function sweep(hz) {
 const c=cam()
 c.down(1,800,300,0)
 for(let i=1;i<=12;i++)c.move(1,800-8*i,300+i*2,10*i)
 c.up(1,120)
 const start=c.target.yaw
 for(let i=0;i<hz*3;i++)c.tick(1/hz)
 console.log(hz, [start,c.pose.yaw,c.pose.pitch].map(x=>x.toFixed(6)))
 assert(!c.coasting)
 return c.pose.yaw
}
const values=[30,60,90,120,144].map(sweep)
assert(Math.max(...values)-Math.min(...values)<.0003)
for (const device of ['mouse','touch']){
 const c=cam()
 const gap=device==='mouse'?5:9
 c.down(1,10,20,0,device);assert.equal(c.move(1,9+gap,20,15),null)
 assert.equal(c.up(1,25),'tap')
 c.down(1,10,20,100,device);assert.equal(c.move(1,10+gap,20,120),'orbit')
 assert.equal(c.up(1,196),'orbit');assert(!c.coasting)
 c.down(1,2,2,200,device);c.move(1,94,65,216);c.up(1,230);assert(c.coasting)
 c.down(1,94,65,235,device);assert(!c.coasting)
 c.move(1,4,60,245);c.up(1,255)
 const x=c.target.yaw;c.tick(.016);assert(c.target.yaw>x)
 c.cancel();assert(!c.coasting&&!c.held)
}
for (let detail of [true,false]) {
 const c=cam(detail);c.down(1,100,300,1,'touch');c.down(2,400,300,18,'touch')
 assert(!c.down(3,500,300,23,'touch'))
 c.move(2,490,300,30);assert(Math.abs(c.target.zoom-1.3)<1e-7)
 assert.equal(c.up(2,35),'pinch')
 assert.equal(c.move(1,107,300,40),null);assert.notEqual(c.up(1,43),'tap')
 c.down(2,300,400,50);c.move(2,300,-500,66);c.up(2,75);assert(!c.coasting)
 c.tick(.01);const saved=c.snapshot();c.rotate(5,1);c.tick(.02);c.restore(saved);assert.deepEqual(saved,c.pose)
 for(let i=0;i<30;i++)c.wheel(-1000,1,25,25)
 assert.equal(c.target.zoom,detail?1.95:2.05)
 for(let i=0;i<30;i++)c.wheel(1000,2,1230,600)
 assert.equal(c.target.zoom,detail ? .68 : .77)
 assert.equal(Math.hypot(c.target.offsetX,c.target.offsetY),0)
}
let c=cam(true);c.zoomTo(1.45,805,352)
assert(Math.abs((c.target.offsetX+805/1280-.5)/1.45-(805/1280-.5))<1e-5)
c=cam(false,{reduced:true});c.down(1,0,0,1);c.move(1,100,18,14);c.up(1,20);c.tick(.01);assert.deepEqual(c.pose,c.target);assert(!c.coasting)

// Keep angular speed fixed and vary the pointer sampling frequency independently.
const endpoints = [30,60,90,120,144,240,480].map(hz => {
 const c=cam()
 c.down(1,800,300,0)
 for(let i=1;i<=hz/2;i++)c.move(1,800-480*i/hz,300,1000*i/hz)
 c.up(1,500)
 for(let i=0;i<180;i++)c.tick(1/60)
 return c.pose.yaw*180/Math.PI
})
console.log('Sample-rate sweep, degrees',endpoints.map(v=>v.toFixed(4)))
assert(Math.max(...endpoints)-Math.min(...endpoints)<.01)
// A new contact brakes both the momentum and any remaining follow gap.
c=cam(true)
c.down(1,500,200,0)
c.move(1,660,230,16)
c.up(1,18)
c.tick(1/60)
const atPress=c.snapshot()
c.down(1,660,230,36)
for(let i=0;i<10;i++)c.tick(.016)
assert.deepEqual(c.pose,atPress)
c.cancel()
// Shortest path, pinch twist across the seam, wheel units and pan bounds.
c=cam(true,{yaw:Math.PI-.02})
c.rotate(-2*Math.PI+.04,0)
c.tick(.02)
assert(c.pose.yaw>Math.PI-.02 && c.pose.yaw<Math.PI+.02)
c=cam(true)
c.down(1,500,300,0,'touch')
c.down(2,100,302,1,'touch')
c.move(2,100,298,14)
assert(Math.abs(c.target.yaw)<.02)
c.cancel()
const angles=[0,1,2].map(unit=>{
 const c=cam(true)
 c.wheel(-32/[1,16,720][unit],unit,850,260)
 for(let i=0;i<6;i++){
  c.tick(.016)
  const u=850/1280-.5
  assert(Math.abs((u+c.pose.offsetX)/c.pose.zoom-u)<1e-6)
 }
 return c.target.zoom
})
assert.equal(new Set(angles).size,1)
c=cam(true)
c.zoomTo(1.8)
c.down(1,300,300,1,'mouse',true)
assert.equal(c.move(1,1200,500,32),'pan')
assert.equal(c.up(1,40),'pan')
assert(!c.coasting && c.target.offsetX<0)
c.zoomTo(1)
assert.equal(c.target.offsetX,0)
assert.equal(c.target.offsetY,0)
console.log('Orbit checks passed')
