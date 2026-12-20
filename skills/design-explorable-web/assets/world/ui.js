const $=id=>document.getElementById(id)
const book=JSON.parse($('data').textContent)
document.body.prepend($('shell').content.cloneNode(true))
const view=$('view'),panel=$('panel'),dialog=$('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
let selected=book.objects[0],mode='scene',placing=false,drag=null,focus=null,returnPose=null,returnTheme=null,notice,overview=false,hover=null
const envNow=()=>({...environments[book.theme],...book.colors?.[book.theme]})
const orbit=createExplorableOrbit({pitch:.51,yaw:.19,zoom:1,zoomLimits:[.6,3.2],pitchLimits:[.18,1.49],sensitivity:.87,damping:6.8})
const initial=orbit.snapshot(),center=V(0,1.52,0)
const say=s=>{clearTimeout(notice);$('status').textContent=s;notice=setTimeout(()=>$('status').textContent='',2600)}
function button(el,name,fn){let b=document.createElement('button');b.textContent=name;b.onclick=fn;el.append(b);return b}
function options(el,entries){el.replaceChildren(...Object.entries(entries).map(([k,v])=>new Option(v.label||v,k)))}
function info(title,kicker){
 $('heading').textContent=title;$('kicker').textContent=kicker;$('detail').replaceChildren()
 if(!dialog.open)dialog.showModal()
 return $('detail')
}
function catalog(){
 const el=info(book.title,'物件清单  /  '+book.objects.length)
 for(const o of book.objects)button(el,o.name+'　·　'+actions[o.action]+' ↗',()=>{dialog.close();activate(o)})
 if(!book.objects.length)el.textContent='还没有物件。'
 if(renderer)button(el,'＋ 自定义物件',()=>{dialog.close();edit(true,'object')})
}
function exitFocus(){
 if(returnTheme){book.theme=returnTheme;returnTheme=null;landscape();header()}
 focus=null;overview=false
 if(returnPose)orbit.restore(returnPose,false)
 returnPose=null;$('back').hidden=true
}
function reset(){exitFocus();orbit.restore(initial,false)}
function activate(o){
 if(!panel.hidden){selected=o;tab('object');return}
 if(o.action==='read'||!renderer){
  const el=info(o.name,book.title+'  /  '+kinds[o.type])
  if(o.image){let img=new Image();img.src=o.image;img.alt=o.name;el.append(img)}
  el.append(document.createTextNode(o.text||o.name))
  if(validUrl(o.url)){let a=document.createElement('a');a.href=o.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='查看链接 ↗';el.append(a)}
  if(renderer)button(el,'近看物件',()=>{dialog.close();inspect(o)})
 }else if(o.action==='inspect')inspect(o)
 else if(o.action==='world'){
  const dest=o.to||'ice';if(book.theme===dest){if(returnTheme){exitFocus();say('已返回原环境')}else say('已在目标环境');return}
  if(!returnTheme)returnTheme=book.theme
  book.theme=dest
  header();landscape();$('back').hidden=false;say('已进入'+environments[book.theme].label+' · 可返回')
 }else{
  const set=o.action==='switch'?hot:taken
  if(set.has(o))set.delete(o);else set.add(o)
  const on=set.has(o)
  say(o.name+(o.action==='switch'?on?' · 已点亮':' · 已关闭':on?' · 已收集，再点放回':' · 已放回'))
  rebuild();pins()
 }
}
function inspect(o){
 if(!returnPose)returnPose=orbit.snapshot()
 focus=o;orbit.restore({...initial,pitch:.31,yaw:(o.rotation??-15)*pi/180+.54,zoom:Math.min(2.85,16/Math.max(5,instances.find(v=>v.o===o)?.h||5))},false)
 $('back').hidden=false;say(o.text||o.name)
}
function validUrl(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
const mark=$('brand').querySelector('path'),volcano=mark.getAttribute('d')
function header(){
 mark.setAttribute('d',({plain:'M20 3 36 12 36 29 20 38 4 29 4 12Z M4 12 20 21 36 12 M20 21V38 M12 7 28 16',ice:'M2 32 15 7 23 20 28 11 39 32Z M10 18 15 21 19 16',moss:'M20 3 6 22 12 22 4 32 36 32 28 22 34 22Z M20 32V38'})[book.theme]||volcano)
 document.title=book.title;$('name').textContent=book.title;$('edition').textContent=book.tagline||environments[book.theme].en
 for(const k of ['rock','sky','sea'])$(k).value=envNow()[k]
 for(let b of $('themes').children)b.classList.toggle('active',b.dataset.id===book.theme)
}
let labels=[]
function pins(){
 hover=null
 $('pins').replaceChildren()
 labels=book.objects.map(o=>{
  const b=button($('pins'),(taken.has(o)?'放回 · ':'')+o.name,()=>activate(o))
  b.className='pin'+(hot.has(o)||taken.has(o)?' on':'');b.title=actions[o.action];b.hidden=true
  let grab=null
  b.addEventListener('pointerdown',e=>{if(e.button)return;grab={x:e.clientX,y:e.clientY,offset:V(o.x,0,o.z).sub(hit(e,true)||V(o.x,0,o.z))};b.setPointerCapture(e.pointerId);orbit.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,e.pointerType)})
  b.onpointermove=e=>{
   if(!grab||!orbit.owns(e.pointerId))return
   if(!panel.hidden&&Math.hypot(grab.x-e.clientX,grab.y-e.clientY)>5){grab.dragged=true;put(o,hit(e,true)?.add(grab.offset),false)}
   else if(orbit.move(e.pointerId,e.clientX,e.clientY,e.timeStamp))grab.dragged=true
  }
  b.onpointerup=e=>{if(orbit.owns(e.pointerId))orbit.up(e.pointerId,e.timeStamp)}
  b.onpointercancel=b.onlostpointercapture=e=>{if(orbit.owns(e.pointerId))orbit.cancel()}
  b.addEventListener('click',e=>{if(e.detail&&grab?.dragged){e.preventDefault();e.stopImmediatePropagation()}grab=null},true)
  b.onpointerenter=()=>hover=o;b.onpointerleave=()=>hover=null
  return b
 })
}
function fit(){
 if(!renderer)return
 const mobile=innerWidth<=760,editing=!panel.hidden
 let w=innerWidth-(editing&&!mobile?384:0),h=editing&&mobile?innerHeight*.51:innerHeight
 view.style.width=w+'px';view.style.height=h+'px'
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 orbit.resize(w,h);drag=null
}
function render(t,dt){
 const quiet=book.quiet||reduced.matches
 orbit.config.reduced=quiet
 if(!quiet)clock+=dt
 fluid.uniforms.tm.value=clock
 if(flame)flame.material.opacity=.83+.1*sin(clock*5)
 for(const {m,p,a,r,s,hot} of particles){
  let u=(p+clock*s)%1
  m.position.set((r+u*.96)*sin(a)+u*.86,hot?4.87+u*4.53:(book.theme==='ice'?1-u:u)*10-1,(r+u*.81)*cos(a)-1.74)
  m.scale.setScalar((hot?.071:.045)*sin(u*pi))
 }
 const pose=orbit.tick(dt),{yaw,pitch,zoom}=pose,w=view.clientWidth,h=view.clientHeight
 const d=(overview&&!focus?33:29.8)*Math.max(1,(focus ? .57 : .985)/camera.aspect)/zoom
 const found=instances.find(v=>v.o===focus)
 const aim=found?V(found.group.position.x,found.h*.5,found.group.position.z):V(0,overview?0:1.52,0)
 center.lerp(aim,quiet?1:1-Math.exp(-dt*8))
 camera.position.copy(center).add(V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(d))
 camera.lookAt(center);camera.updateMatrixWorld()
 const seen=[]
 for(let i=0;i<instances.length;i++){
  const {o,group,rim,model,h:height}=instances[i],b=labels[i]
  const active=selected===o&&!panel.hidden&&mode==='object'
  rim.visible=active||hover===o||focus===o||taken.has(o)
  model.visible=!taken.has(o)||!panel.hidden
  const pt=V(group.position.x,taken.has(o)?.32:height+.39,group.position.z).project(camera)
  const x=(pt.x+1)*w*.5,y=(1-pt.y)*h*.5
  b.classList.toggle('chosen',active)
  const hide=focus||(!panel.hidden&&!active)||pt.z>1||x<32||x>w-32||y<(panel.hidden?98:36)||y>h-(panel.hidden?68:8)||seen.some(([a,z])=>Math.abs(a-x)<102&&Math.abs(z-y)<37)
  b.hidden=!!hide
  if(!hide){b.style.left=Math.max(56,Math.min(w-56,x))+'px';b.style.top=y+'px';seen.push([x,y])}
 }
 renderer.render(scene,camera)
}
function hit(e,ground=false){
 const r=view.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera)
 if(ground)return ray.ray.intersectPlane(new T.Plane(V(0,1,0),0),V())
 const hits=ray.intersectObjects(instances.map(v=>v.group),true)
 for(let v of hits){
  let a=v.object;if(!a.visible||a.isSprite)continue
  while(a.parent!==root&&a.visible)a=a.parent
  if(!a.visible)continue
  if(ray.intersectObject(land,true).some(q=>!q.object.isSprite&&q.distance<v.distance-.08))return
  return instances.find(v=>v.group===a)?.o
 }
}
function put(o,p,notify){
 if(book.objects[book.center]===o){if(notify)say('中央地标已固定，可在环境中取消');return false}
 if(!p||unsafe(p.x,p.z)||book.objects.some(b=>b!==o&&Math.hypot(b.x-p.x,b.z-p.z)<1.55)){
  if(notify)say('请点空旷的平地，避开山体和其他物件');return false
 }
 o.x=+p.x.toFixed(2);o.z=+p.z.toFixed(2)
 instances.find(v=>v.o===o)?.group.position.set(o.x,0,o.z);return true
}
function inputs(){
 view.onpointerdown=e=>{
  if(e.button||drag)return
  if(placing&&selected){if(put(selected,hit(e,true),true)){cancelPlace();say('位置已更新')}return}
  if(!panel.hidden&&!orbit.held){
   const o=hit(e)
   if(o){selected=o;tab('object');if(o===book.objects[book.center]){say('中央地标已固定，请在环境中更换');return}drag={o,id:e.pointerId,x:e.clientX,y:e.clientY,offset:V(o.x,0,o.z).sub(hit(e,true)||V(o.x,0,o.z))};view.setPointerCapture(e.pointerId);return}
  }
  if(orbit.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,e.pointerType))view.setPointerCapture(e.pointerId)
 }
 view.onpointermove=e=>{
  if(drag?.id===e.pointerId){if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>5)put(drag.o,hit(e,true)?.add(drag.offset),false);return}
  if(orbit.owns(e.pointerId)){if(orbit.move(e.pointerId,e.clientX,e.clientY,e.timeStamp))$('hint').hidden=true}
  else if(!orbit.held&&e.pointerType==='mouse'){hover=hit(e);view.style.cursor=placing?'crosshair':hover?'pointer':'grab'}
 }
 view.onpointerup=e=>{
  if(drag?.id===e.pointerId){drag=null;return}
  if(orbit.owns(e.pointerId)&&orbit.up(e.pointerId,e.timeStamp)==='tap'){let o=hit(e);if(o)activate(o)}
 }
 view.onpointercancel=view.onlostpointercapture=e=>{if(orbit.owns(e.pointerId))orbit.cancel();if(drag?.id===e.pointerId)drag=null}
 view.onwheel=e=>{e.preventDefault();orbit.wheel(e.deltaY,e.deltaMode,e.clientX,e.clientY) }
 window.addEventListener('blur',()=>{orbit.cancel();drag=null})
 window.addEventListener('resize',fit)
}
function cancelPlace(){placing=false;$('place').textContent='在场景中选位置';view.style.cursor=''}
function tab(which){
 mode=which;cancelPlace()
 $('props').hidden=mode!=='object';$('fields').hidden=mode==='object'
 Array.from($('tabs').children).forEach((b,i)=>b.classList.toggle('active',i===Number(mode==='object')))
 form()
}
function edit(open,which='scene'){
 if(open){exitFocus();orbit.cancel();hot.clear();taken.clear();rebuild();pins()}
 panel.hidden=!open;document.body.classList.toggle('editing',open);tab(which);fit()
 if(open)panel.scrollTop=0;else view.focus()
}
function landmarkOptions(){
 const el=$('centerpiece')
 el.replaceChildren(new Option('跟随环境','auto'),new Option('空地','empty'),...book.objects.map((o,i)=>new Option(o.name,i)))
 el.value=book.center??'auto'
}
function form(){
 landmarkOptions()
 options($('which'),book.objects.map(o=>o.name))
 $('objectForm').hidden=!selected
 if(!selected)return
 $('which').value=book.objects.indexOf(selected)
 for(const [id,k] of Object.entries({label:'name',model:'type',action:'action',copy:'text',url:'url',target:'to',scale:'scale',rotation:'rotation'}))$(id).value=selected[k]??({target:'ice',scale:1,rotation:-15}[id]??'')
 $('destination').hidden=selected.action!=='world';$('story').hidden=!['read','inspect'].includes(selected.action);$('external').hidden=selected.action!=='read';$('clearImg').hidden=!selected.image
 $('image').value=''
 $('builder').hidden=selected.type!=='custom'
 $('parts').value=JSON.stringify(selected.parts||[],null,1)
}
function download(kind){
 if(!book.title.trim()||book.objects.some(o=>!o.name.trim()||o.url&&!validUrl(o.url))){say('请检查场景名、物件名和 HTTPS 链接');return}
 const data=JSON.stringify(book,null,2)
 let source=data
 if(kind==='html'){
  const page=document.implementation.createHTMLDocument(book.title)
  page.head.innerHTML=document.head.innerHTML;page.body.replaceChildren()
  for(let id of ['shell','data','engine','logic']){
   const el=$(id).cloneNode(true);if(id==='data')el.textContent=data.replaceAll('<','\\u003c')
   page.body.append(el)
  }
  page.documentElement.lang='zh-CN';source='<!doctype html>\n'+page.documentElement.outerHTML
 }
 const a=document.createElement('a');a.download=book.title+'.'+kind;a.href=URL.createObjectURL(new Blob([source],{type:kind==='html'?'text/html':'application/json'}));a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);say('已请求下载 '+a.download)
}
function wire(){
 $('catalog').onclick=catalog;$('edit').onclick=()=>edit(true);$('close').onclick=()=>edit(false)
 $('dismiss').onclick=()=>dialog.close();$('back').onclick=exitFocus
 $('home').onclick=reset;$('map').onclick=()=>{if(overview)reset();else{reset();overview=true;orbit.restore({...initial,yaw:0,pitch:1.48},false)}}
 $('plus').onclick=()=>orbit.zoomTo(orbit.target.zoom*1.26);$('minus').onclick=()=>orbit.zoomTo(orbit.target.zoom/1.26)
 $('quiet').checked=!!book.quiet;$('quiet').onchange=e=>book.quiet=e.target.checked
 $('centerpiece').onchange=e=>{
  const v=e.target.value;book.center=isNaN(+v)?v:+v
  landscape();reset();say('中央地标已更新')
 }
 $('tagline').value=book.tagline||'';$('tagline').oninput=e=>{book.tagline=e.target.value;header()}
 $('updateParts').onclick=()=>{
  try{
   const parts=JSON.parse($('parts').value)
   if(!Array.isArray(parts)||!parts.length||parts.length>100)throw 0
   for(let p of parts){
    if(!['box','sphere','cylinder'].includes(p.shape)||!/^#[0-9a-f]{6}$/i.test(p.color))throw 0
    for(let a of [p.at,p.size,p.rotate||[0,0,0]])if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw 0
    if(Math.min(...p.size)<=0)throw 0
   }
   selected.parts=parts;rebuild();say('已更新组合模型')
  }catch{say('请检查部件 JSON、尺寸和颜色')}
 }
 $('worldName').value=book.title;$('worldName').oninput=e=>{book.title=e.target.value;header()}
 for(const [id,v] of Object.entries(environments))button($('themes'),v.label,()=>{book.theme=id;header();landscape()}).dataset.id=id
 for(const id of ['sky','sea','rock'])$(id).onchange=e=>{book.colors??={};book.colors[book.theme]??={};book.colors[book.theme][id]=e.target.value;landscape()}
 $('palette').onclick=()=>{if(book.colors)delete book.colors[book.theme];header();landscape()}
 button($('tabs'),'环境',()=>tab('scene'));button($('tabs'),'物件',()=>tab('object'))
 options($('model'),kinds);options($('action'),actions);options($('target'),environments)
 $('which').onchange=e=>{selected=book.objects[e.target.value];cancelPlace();form()}
 $('add').onclick=()=>{
  for(let i=0;i<160;i++){
   const r=6+(i%5)*.55,x=+(r*sin(i*2.4)).toFixed(2),z=+(r*cos(i*2.4)).toFixed(2)
   if(!unsafe(x,z)&&book.objects.every(o=>Math.hypot(x-o.x,z-o.z)>2.2)){
    selected={x,z,name:'新物件',type:'rocket',action:'inspect'};book.objects.push(selected);pins();rebuild();tab('object');$('label').select();return
   }
  }say('没有足够空位，请先移动或移除物件')
 }
 $('delete').onclick=()=>{const j=book.objects.indexOf(selected);book.objects.splice(j,1)
 if(book.center===j)book.center='auto';else if(Number.isInteger(book.center)&&book.center>j)book.center--
 selected=book.objects[0];landscape();pins();tab('object')}
 $('label').oninput=e=>{selected.name=e.target.value;$('which').selectedOptions[0].textContent=selected.name;pins()}
 for(let [id,key] of [['copy','text'],['url','url'],['rotation','rotation'],['scale','scale']])$(id).oninput=e=>{
  selected[key]=e.target.type==='range'?+e.target.value:e.target.value
  if(e.target.type==='range')rebuild()
 }
 for(let [id,key] of [['model','type'],['action','action'],['target','to']])$(id).onchange=e=>{
  selected[key]=e.target.value
  if(selected.type==='custom'&&!selected.parts)selected.parts=[{shape:'cylinder',at:[0,.72,0],size:[.87,1.44,.67],color:'#218f9e'},{shape:'sphere',at:[0,1.89,0],size:[.88,.88,.88],color:'#ffac43'}]
  if(id==='model'&&selected.type==='board')selected.action='read'
  if(id==='action'&&selected.action!=='read')delete selected.url
  if(selected.action==='world')selected.to??=book.theme==='ice'?'lava':'ice'
  rebuild();form()
 }
 $('place').onclick=()=>{if(placing)return cancelPlace();placing=true;$('place').textContent='取消选位';say('点击地面放置物件')}
 $('image').onchange=async e=>{
  let o=selected,f=e.target.files[0];if(!f)return
  if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>6000000)return say('请选 6 MB 内的 PNG、JPEG 或 WebP 图片')
  const reader=new FileReader()
  reader.onload=async()=>{let im=new Image();im.src=reader.result;try{await im.decode()}catch{return say('图片无法读取')}
   o.image=reader.result;o.action='read';rebuild();form();say('图片已加入，选图片立牌可在场景中显示')}
  reader.readAsDataURL(f)
 }
 $('clearImg').onclick=()=>{delete selected.image;rebuild();form()}
 $('export').onclick=()=>download('html');$('json').onclick=()=>download('json')
 document.addEventListener('keydown',e=>{
  if(dialog.open)return
  if(e.key==='Escape'){if(placing)cancelPlace();else if(!panel.hidden)edit(false);else if(focus||returnTheme)exitFocus();else reset();return}
  if(!panel.hidden||e.target.closest('button,input,select,textarea'))return
  if(e.key===' ')reset()
  if(e.key.startsWith('Arrow')){e.preventDefault();orbit.rotate(e.key==='ArrowLeft'?-.19:e.key==='ArrowRight'?.19:0,e.key==='ArrowDown'?-.12:e.key==='ArrowUp'?.12:0)}
 })
 header();pins();tab('scene')
 if(matchMedia('(pointer:coarse)').matches||innerWidth<600)$('hint').textContent='单指环顾 · 双指缩放 · 点选物件'
}
wire()
try{
 renderer=new T.WebGLRenderer({canvas:view,antialias:true});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 scene=new T.Scene();camera=new T.PerspectiveCamera(43,1,.1,220)
 fit();landscape();inputs()
 let last=0
 function tick(t){let dt=Math.min(.05,(t-last)/1000);last=t;render(t,dt);requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
}catch(e){console.error(e);renderer=null;$('edit').hidden=true;$('hint').textContent='无法显示 3D，请从清单查看内容';catalog()}
