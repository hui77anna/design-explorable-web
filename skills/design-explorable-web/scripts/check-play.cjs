'use strict'
const assert=require('node:assert/strict')
require('../assets/play-action.js')

// A layout tool with reversible previews and no scoring or world coordinates.
const layout={left:120,right:240}
let painted={...layout}
const resize=createPlayAction({
 check:(_,w)=>w<80?'过窄':null,
 apply:(id,w)=>layout[id]=w,
 render:e=>{
  painted={...layout}
  if(e.phase==='preview'&&!e.reason)painted[e.target]=e.value
 }
})
const first=resize.begin('left',180)
assert.equal(painted.left,180)
assert.equal(layout.left,120)
first.update(220)
assert.equal(painted.left,220)
const second=resize.begin('right',150)
assert.deepEqual(painted,{left:120,right:150})
assert.equal(first.commit(),false)
assert.equal(first.cancel(),false)
assert.equal(second.commit(160),true)
assert.deepEqual(painted,{left:120,right:160})
assert.equal(resize.begin('left',40).commit(),false)
assert.deepEqual(painted,layout)
const drag=resize.begin('left',90)
resize.cancel()
assert.equal(drag.update(110),false)
assert.equal(drag.commit(),false)
assert.deepEqual(painted,layout)

// One-use actions consume resources only on an accepted attempt.
const wired=new Set(),events=[]
let energy=2,reachable=true
const connect=createPlayAction({
 check:id=>!reachable?'超出范围':wired.has(id)?'已经连接':!energy?'缺电':null,
 apply:id=>{wired.add(id);return --energy},
 render:e=>events.push(e)
})
const last=()=>events[events.length-1]
const a=connect.begin('α')
reachable=false
assert.equal(a.commit(),false)
assert.equal(last().phase,'blocked')
assert.equal(last().reason,'超出范围')
assert.equal(energy,2)
reachable=true
const b=connect.begin('α')
assert.equal(b.commit(),true)
assert.equal(b.commit(),false)
assert.equal(last().result,1)
assert.equal(connect.begin('α').commit(),false)
assert.equal(last().reason,'已经连接')
const pending=connect.begin('β')
assert.equal(connect.cancel(),true)
assert.equal(last().phase,'cancelled')
const after=connect.begin('β')
assert.equal(pending.commit(),false)
assert.equal(after.commit(),true)
assert.equal(connect.begin('γ').commit(),false)
assert.equal(energy,0)
assert.equal(events.filter(e=>e.phase==='committed').length,2)
assert.deepEqual([...wired],['α','β'])
console.log('Action preview, supersession, cancellation, eligibility, retry and duplicate checks passed')
