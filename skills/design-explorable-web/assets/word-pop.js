/* Short, optional discoveries only. The host is a positioned element.
   Feed local CSS coordinates, or provide a projector and call update after each camera change. */
(function(root){
  'use strict'
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x))
  const part = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null
  const split = text => part ? Array.from(part.segment(text),s=>s.segment) : Array.from(text)
  function createWordPop(host,options={}){
    const last = new Map(), seen = new Set()
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const layer = document.createElement('div')
    layer.setAttribute('aria-hidden','true')
    layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;user-select:none;z-index:2;contain:layout paint'
    host.append(layer)
    let current=null,timeout=0
    function clear(){
      clearTimeout(timeout)
      layer.replaceChildren()
      current=null
    }
    function update(){
      if (!current) return
      const {point,box,width,height,top,bottom,gap}=current
      const p=typeof point==='function'?point():point
      const w=layer.clientWidth,h=layer.clientHeight
      if(!p || !Number.isFinite(p.x+p.y)||p.x<0||p.x>w||p.y<0||p.y>h||w<width+2||h<top+bottom+height) { clear();return }
      // Retain the same side as the object moves. Read obstacle boxes at trigger time only.
      const {avoid}=current
      const fit=(dx,dy)=>{
        const x=clamp(p.x+dx,width/2,w-width/2)
        const y=clamp(p.y+dy,top+height/2,h-bottom-height/2)
        const blocked=avoid.some(r=>x+width/2>r.left && x-width/2<r.right &&
          y+height/2>r.top && y-height/2<r.bottom)
        return blocked ? null : {x,y}
      }
      let slot = current.slot, pos = slot && fit(...slot)
      if(!pos){
        const offsets=[[0,-gap],[0,-gap*.44],[width*.56,-gap*.65],[-width*.56,-gap*.65],
          [width*.5+height*.47,-gap*.56],[-width*.5-height*.47,-gap*.56],
          [0,-gap-height*.95],[0,gap+height*.42],[width*.62,gap*.4],[-width*.62,gap*.4]]
        for (const delta of offsets) {
          pos=fit(...delta)
          if(pos){current.slot=delta;break}
        }
      }
      if(!pos){clear();return}
      const {x,y}=pos
      box.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)'
    }
    function show({id,text,point,type='splash',once=false,cooldown=900,priority=0,
      accent='#ffbe35',top=12,bottom=12,size=43,gap,announce=false}){
      const now=performance.now()
      if (document.hidden || !id || !text || !point || (current && priority<current.priority)
        || (once&&seen.has(id)) || now-(last.get(id)??-Infinity)<cooldown) return false
      const chars=split(String(text).trim())
      if(!chars.length || chars.length>12)return false
      const fs=Math.min(size,Math.max(19,layer.clientWidth*.079),(layer.clientWidth-24)/(chars.length*1.1+2.5))
      if(fs<15)return false
      const quiet=motion.matches||options.reduced?.()||typeof layer.animate!=='function'
      const cheer=type==='cheer',song=type==='song'
      const stagger=quiet?0:song?76:cheer?42:52
      const duration=(quiet?1850:cheer?1970:song?1360:1280)+stagger*(chars.length-1)
      const ink=options.ink||'#123748'
      const box=document.createElement('div')
      box.style.cssText='position:absolute;left:0;top:0;width:0;height:0;isolation:isolate'
      const group=document.createElement('div')
      group.style.cssText='position:absolute;display:flex;align-items:center;white-space:pre;line-height:1.18;font-weight:950;font-family:"Arial Rounded MT Bold","PingFang SC","Microsoft YaHei",system-ui,sans-serif;letter-spacing:.035em;transform:translate(-50%,-50%) rotate(-6deg)'
      if(quiet)group.style.transform='translate(-50%,-50%)'
      group.style.fontSize=fs+'px'
      box.append(group)
      const n=chars.length
      chars.forEach((ch,i)=>{
        const glyph=document.createElement('span')
        const u=n===1?0:2*i/(n-1)-1
        const dy=quiet?0:fs*(cheer ? .23*u*u : song ? .12*Math.sin(i*2) : .11*u*u)
        const tilt=quiet?0:9*u+(i%2?3:-2)
        glyph.textContent=ch
        glyph.style.cssText='display:inline-block;paint-order:stroke fill;transform-origin:50% 85%;font-kerning:none'
        glyph.style.color=cheer ? (i%2?'#fff9d7':accent) : (i===0||song&&i%2===0 ? accent : '#fffdf2')
        glyph.style.webkitTextStroke=(fs*.145)+'px '+ink
        glyph.style.textShadow='0 .075em 0 '+ink+',0 .13em 0 '+ink+',0 .2em .17em #11374844'
        const rest='translateY('+dy+'px) rotate('+tilt+'deg)'
        glyph.style.transform=rest
        group.append(glyph)
        if(!quiet)glyph.animate([
          {opacity:0,transform:'translate('+(-u*.28)+'em,.91em) rotate('+(-tilt*2)+'deg) scale(.32)',offset:0},
          {opacity:1,transform:'translateY(-.24em) rotate('+tilt*1.3+'deg) scale(1.16)',offset:.47},
          {opacity:1,transform:rest+' scale(.94)',offset:.75},
          {opacity:1,transform:rest+' scale(1)',offset:1}
        ],{duration:cheer?445:360,delay:stagger*i,easing:'cubic-bezier(.2,.66,.37,1)',fill:'both'})
      })
      clear()
      layer.append(box)
      const width=group.offsetWidth
      if(!quiet){
        const extra=cheer?8:4
        for(let i=0;i<extra;i++){
          const sign=i%2?1:-1, k=Math.floor(i/2)
          const star=document.createElement('span')
          star.style.cssText='position:absolute;display:block;transform-origin:center;clip-path:polygon(50% 0,60% 35%,100% 50%,60% 62%,50% 100%,39% 63%,0 50%,38% 37%)'
          const r=fs*(k%2 ? .33 : .5), dx=sign*(width*.48+fs*(k%2 ? .48 : .13)),dy=fs*[-.67,.12,.59,-.98][k]
          star.style.width=r+'px';star.style.height=(r*1.22)+'px'
          star.style.background=i%3?accent:'#fffdf2'
          star.style.left=(dx-r/2)+'px';star.style.top=(dy-r/2)+'px'
          box.append(star)
          star.animate([{opacity:0,transform:'scale(.1) rotate(-40deg)'},{opacity:1,transform:'scale(1.24) rotate(6deg)',offset:.33},{opacity:0,transform:'translateY(-.6em) scale(.1) rotate(75deg)'}],
            {duration:850+i*18,delay:115+55*k,fill:'both',easing:'ease-out'})
        }
        group.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -.5em'}],
          {duration:270,delay:duration-270,easing:'ease-in',fill:'forwards'})
      }
      current={point,box,avoid:options.avoid?.()||[],width:width+1.92*fs,height:fs*2.45,top,bottom,priority,gap:gap??fs*1.66}
      update()
      if(!current)return false
      last.set(id,now);if(once)seen.add(id)
      if(announce)options.announce?.(String(text))
      timeout=setTimeout(clear,duration)
      return true
    }
    function onVisibility(){if(document.hidden)clear()}
    document.addEventListener('visibilitychange',onVisibility)
    motion.addEventListener?.('change',clear)
    function destroy(){
      clear();layer.remove()
      document.removeEventListener('visibilitychange',onVisibility)
      motion.removeEventListener?.('change',clear)
    }
    return {show,update,clear,destroy,get active(){return !!current}}
  }
  // Feed only confirmed taps and signed changes made by an active one-pointer drag.
  function createWordTriggers({count=3,gapMs=850,turnAngle=2*Math.PI,settleMs=365}={}){
    let taps=0,lastId=null,lastStamp=-Infinity,arc=0,timer=0,done=false
    function interrupt(){
      clearTimeout(timer)
      taps=0
      lastId=null
    }
    function tap(id,stamp=performance.now()){
      clearTimeout(timer)
      const elapsed=stamp-lastStamp
      taps=id===lastId && elapsed>=0 && elapsed<=gapMs ? taps+1 : 1
      lastId=id
      lastStamp=stamp
      if(taps<count)return false
      taps=0
      return true
    }
    function turn(delta){
      interrupt()
      if(!done && Number.isFinite(delta))arc+=delta
    }
    function release(show){
      clearTimeout(timer)
      if(done||Math.abs(arc)<turnAngle)return
      timer=setTimeout(()=>{done=show()===true},settleMs)
    }
    function resetView(){
      interrupt()
      arc=0
    }
    return {tap,turn,release,interrupt,resetView}
  }
  root.createWordTriggers=createWordTriggers
  root.createWordPop=createWordPop
})(globalThis)
