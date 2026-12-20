'use strict'
const assert=require('node:assert/strict')
require('../assets/scene-actions.js')
const items=[{id:'dock',d:4,visible:true},{id:'hill',d:9,visible:true},{id:'cove',d:12,visible:true}]
const a=createSceneActions(items,{enter:5,exit:6,ratio:.8,hoverMs:90})
const next=t=>a.update(it=>it.d,it=>it.visible,t)?.id
assert.equal(next(0),'dock')
items[0].d=5.55
items[1].d=4.91
assert.equal(next(1),'dock')
items[1].d=4
assert.equal(next(2),'hill')
a.point('cove',100)
assert.equal(next(189),'hill')
assert.equal(next(190),'cove')
a.focus('dock')
assert.equal(next(191),'dock')
items[0].visible=false
assert.equal(next(192),'cove')
items[0].visible=true
assert.equal(next(193),'cove')
items[2].visible=false
assert.equal(next(194),'hill')
items[2].visible=true
assert.equal(next(195),'hill')
items[1].d=6.01
assert.equal(next(196),undefined)
a.point('dock',201)
a.point(null,212)
assert.equal(next(402),undefined)
a.focus('hill');a.clear()
assert.equal(next(510),undefined)
assert.throws(()=>createSceneActions([items[0],items[0]]))
assert.throws(()=>createSceneActions(items,{enter:5,exit:4}))
const opts={start:4,end:100,dip:.1}
assert.deepEqual(apertureAt(-1,opts),{radius:4,progress:0})
assert.equal(apertureAt(.16,opts).radius,3.6)
assert.deepEqual(apertureAt(2,opts),{radius:100,progress:1})
assert.deepEqual(apertureAt(.001,{...opts,reduced:true}),{radius:100,progress:1})
let last=0
for(let i=16;i<=100;i++){const {radius}=apertureAt(i/100,opts);assert(radius>=last);last=radius}
const bounds={left:-40,right:60,back:-10,front:70}
assert.deepEqual(mapPosition(-40,-10,bounds),{x:0,y:0})
assert.deepEqual(mapPosition(60,70,bounds),{x:1,y:1})
assert.deepEqual(mapPosition(10,30,bounds),{x:.5,y:.5})
assert.deepEqual(mapPosition(60,70,{...bounds,back:70,front:-10}),{x:1,y:0})
assert.throws(()=>mapPosition(0,1,{...bounds,right:-40}))
const origin={x:.5,y:.5}
const pts=[{x:.1,y:.5},{x:.55,y:.08},{x:.9,y:.45},{x:.5,y:1},{x:.5,y:.3,disabled:true}]
for(const [i,key] of ['Left','Up','Right','Down'].entries())assert.equal(nextMapPoint(pts,origin,'Arrow'+key),i)
assert.equal(nextMapPoint(pts,pts[0],'ArrowLeft'),-1)
assert.equal(nextMapPoint(pts,origin,'Escape'),-1)
console.log('Scene checks passed')
