/* Project the target into container CSS pixels first. Set visible=false when
   occluded or behind the camera. Pass only the nearby reserved HUD/touch boxes.
   gap separates the prompt from the target. Include padding in reserved boxes. */
(function(root){
 'use strict'
 function placeScenePrompt({anchor,size,bounds,avoid=[],gap=10,previous=null,visible=true}){
  if(!visible)return null
  const {x:ax,y:ay}=anchor,{width:w,height:h}=size
  const {x:left,y:top,width,height}=bounds,right=left+width,bottom=top+height
  if(![ax,ay,w,h,left,top,right,bottom,gap].every(Number.isFinite)||
     w<=0||h<=0||w>width||h>height||gap<0||
     ax<left||ax>right||ay<top||ay>bottom)return null

  // A free rectangle can slide towards the target until it meets an edge.
  const cx=ax-w/2,cy=ay-h/2
  const xs=new Set([Math.max(left,Math.min(cx,right-w)),ax-gap-w,ax+gap])
  const ys=new Set([Math.max(top,Math.min(cy,bottom-h)),ay-gap-h,ay+gap])
  const blocks=avoid.filter(r=>r.width>0&&r.height>0)
  for(const r of blocks){
   xs.add(r.x-w).add(r.x+r.width)
   ys.add(r.y-h).add(r.y+r.height)
  }
  let best=null,score=Infinity
  for(const x of xs)for(const y of ys){
   if(x<left||x>right-w||y<top||y>bottom-h)continue
   const side=y<=ay-gap-h?'top':y>=ay+gap?'bottom':
              x<=ax-gap-w?'left':x>=ax+gap?'right':null
   if(!side||blocks.some(r=>x>r.x-w&&x<r.x+r.width&&y>r.y-h&&y<r.y+r.height))continue
   // Prefer a centered label above the target. A small bias prevents flipping
   // back and forth when an edge barely clears on consecutive frames.
   const dx=Math.abs(x-cx),dy=Math.abs(y-cy)
   const distance=Math.hypot(Math.max(0,dx-w/2),Math.max(0,dy-h/2))
   const offset=side==='top'||side==='bottom'?dx:dy
   const cost=distance+.2*offset+(side==='top'?0:4)-(side===previous?.side?10:0)
   if(cost<score){score=cost;best={x,y,side}}
  }
  return best
 }
 root.placeScenePrompt=placeScenePrompt
})(globalThis)
