'use strict'
const assert=require('node:assert/strict')
require('../assets/prompt-placement.js')
const box=(x,y,width,height)=>({x,y,width,height})
const bounds=box(32,48,320,440),size={width:100,height:40}
const anchor={x:192,y:180}
const place=opts=>placeScenePrompt({anchor,size,bounds,...opts})
assert.deepEqual(place(),{x:142,y:130,side:'top'})
assert.equal(place({visible:false}),null)
assert.equal(place({anchor:{x:31,y:90}}),null)
assert.equal(place({anchor:{x:50,y:NaN}}),null)
assert.equal(place({size:{width:321,height:10}}),null)
assert.equal(place({avoid:[bounds]}),null)
const low=place({anchor:{x:192,y:97}})
assert.equal(low.side,'bottom')
assert.equal(place({anchor:{x:192,y:99},previous:low}).side,'bottom')
assert.equal(place({previous:low,avoid:[box(32,188,320,300)]}).side,'top')
// A finger covers the anchor, and the other three sides of the HUD are full.
const avoid=[box(32,48,320,50),box(172,160,40,40),box(32,200,320,288),
             box(32,98,90,102),box(262,98,90,102)]
assert.deepEqual(place({avoid}),{x:142,y:120,side:'top'})

// Independent pixel search checks the existence of a legal placement even
// with multiple blockers, a safe-area inset and an exact-width opening.
const safe=box(3,4,18,15),reserved=[box(3,4,9,6),box(7,14,5,5),box(17,4,4,15)]
const {x,y,width,height}=safe
let trials=0
for(const [w,h] of [[5,5],[7,4],[11,6],[4,10]]){
 let previous=null
 for(let a=x;a<=x+width;a++)for(let b=y;b<=y+height;b++){
  const valid=(i,j)=>i>=x&&i+w<=x+width&&j>=y&&j+h<=y+height&&
   Math.max(i-a,j-b,a-i-w,b-j-h)>=2&&reserved.every(r=>
    i+w<=r.x||i>=r.x+r.width||j+h<=r.y||j>=r.y+r.height)
  let found=false
  for(let i=x;i<=x+width&&!found;i++)for(let j=y;j<=y+height;j++){
   if(valid(i,j)){found=true;break}
  }
  const p=placeScenePrompt({anchor:{x:a,y:b},size:{width:w,height:h},bounds:safe,
                            avoid:reserved,gap:2,previous})
  assert.equal(Boolean(p),found)
  if(p)assert.ok(valid(p.x,p.y))
  previous=p
  trials++
 }
}
console.log('Prompt placement passed',trials,'geometry checks plus visibility and flip tests')
