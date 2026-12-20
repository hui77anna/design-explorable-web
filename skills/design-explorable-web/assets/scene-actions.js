/* Standalone interaction primitives for a DOM overlay, Canvas or WebGL.
   Coordinates use X right, Z toward the bottom of the chart. Time is monotonic ms. */
(function(root){
 'use strict'
 const clamp=t=>Math.max(0,Math.min(1,t))
 const smooth=t=>clamp(t)**2*(3-2*clamp(t))
 function apertureAt(progress,{start=4,end=80,dip=.09,reduced=false}={}){
  if(reduced)return {radius:progress>0?end:start,progress:progress>0?1:0}
  const t=clamp(progress),p=smooth((t-.16)/.84),small=start*(1-clamp(dip))
  return {radius:start+(small-start)*smooth(t/.16)+(end-small)*p*p,progress:smooth(t)}
 }
 function createSceneActions(items,options={}){
  const {enter=5,exit=enter*1.22,ratio=.78,hoverMs=95}=options
  const byId=new Map(items.map(item=>[item.id,item]))
  if(byId.size!==items.length||byId.has(null)||byId.has(undefined))throw new Error('Use a unique id for each action')
  if(exit<enter||enter<0||ratio<=0||ratio>1)throw new RangeError('Check enter, exit and ratio')
  let nearest=null,pointed=null,stamp=0,focused=null
  function clear(){nearest=pointed=focused=null}
  function point(id,now=performance.now()){
   if(id!==pointed){pointed=byId.has(id)?id:null;stamp=now}
  }
  function focus(id){focused=byId.has(id)?id:null}
  function update(distance,isVisible,now=performance.now()){
   let best=null,d=Infinity
   for(const item of items){
    const next=distance(item)
    if(next<=enter&&next<d&&isVisible(item)){d=next;best=item}
   }
   if(nearest&&(!isVisible(nearest)||distance(nearest)>exit))nearest=null
   if(!nearest || best&&d<ratio*distance(nearest))nearest=best
   const key=byId.get(focused),mouse=byId.get(pointed)
   if(key&&!isVisible(key))focused=null
   if(mouse&&!isVisible(mouse))pointed=null
   if(focused!==null)return key
   if(pointed!==null&&now-stamp>=hoverMs)return mouse
   return nearest
  }
  return {update,clear,point,focus}
 }
 function mapPosition(x,z,bounds){
  const {left,right,front,back}=bounds
  if(![left,right,front,back,x,z].every(Number.isFinite)||right===left||front===back)throw new RangeError('Empty map extent')
  return {x:(x-left)/(right-left)+0,y:(z-back)/(front-back)+0}
 }
 // Keep the chosen item in the requested half-plane. Prefer a short move with little sideways drift.
 function nextMapPoint(points,from,key){
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[key]
  if(!dir)return -1
  let index=-1,score=Infinity
  points.forEach((pt,i)=>{
   const x=pt.x-from.x,y=pt.y-from.y,dot=x*dir[0]+y*dir[1]
   if(dot<=1e-6||pt.disabled)return
   const across=Math.abs(x*dir[1]-y*dir[0])
   const cost=Math.hypot(x,y)+across*1.65+.32*across*across/dot
   if(cost<score){index=i;score=cost}
  })
  return index
 }
 // Use native buttons so keyboard activation and actual clicks follow the same path.
 function bindPointMap(container,items,{bounds,go,label=it=>it.title,accessible=label}){
  const points=items.map(it=>mapPosition(...it.at,bounds))
  const buttons=items.map((it,i)=>{
   const button=document.createElement('button'),cap=document.createElement('span'),dot=document.createElement('span')
   button.type='button';button.className='destination'
   button.setAttribute('aria-label',accessible(it))
   cap.className='caption';cap.textContent=label(it)
   dot.className='diamond';dot.setAttribute('aria-hidden','true')
   button.style.left=points[i].x*100+'%';button.style.top=points[i].y*100+'%'
   button.append(dot,cap)
   button.onpointerenter=button.onpointerdown=()=>button.classList.add('show')
   button.onpointerleave=button.onpointercancel=()=>button.classList.remove('show')
   button.onblur=()=>button.classList.remove('show')
   button.onclick=()=>go(it)
   return button
  })
  container.replaceChildren(...buttons)
  function reset(){for(const b of buttons)b.classList.remove('show')}
  function arrow(e,origin){
   if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented||!e.key.startsWith('Arrow'))return false
   const i=buttons.indexOf(e.target),at=i<0?origin:points[i]
   if(!at)return false
   const next=nextMapPoint(points,at,e.key)
   e.preventDefault()
   if(next!==-1){reset();buttons[next].focus({preventScroll:true})}
   return true
  }
  return {reset,arrow,buttons}
 }
 Object.assign(root,{apertureAt,createSceneActions,mapPosition,nextMapPoint,bindPointMap})
})(globalThis)
