const T=THREE,pi=Math.PI,{sin,cos}=Math
const environments={
 lava:{label:'火山',en:'EMBER VALLEY',sky:'#28192f',rock:'#493649',sea:'#ff501c'},
 ice:{label:'雪山',en:'POLAR RIDGE',sky:'#224268',rock:'#97c7e8',sea:'#21badc'},
 moss:{label:'森林',en:'FERN VALLEY',sky:'#153941',rock:'#608759',sea:'#31b5aa'},
 plain:{label:'展台',en:'STUDIO',sky:'#332d48',rock:'#736897',sea:'#7167a8'}
}
const kinds={lab:'观测站',beacon:'信号塔',crystal:'水晶',rover:'探测车',gate:'传送门',pine:'松树',rocket:'火箭',box:'宝箱',board:'图片立牌',custom:'组合模型'}
const actions={read:'查看内容',inspect:'拉近观察',switch:'开关灯光',collect:'收集 / 放回',world:'切换环境'}
const V=(...v)=>new T.Vector3(...v),G=(g,x=0,y=0,z=0)=>{const a=new T.Group();g.add(a);a.position.set(x,y,z);return a}
let renderer,camera,scene,root,land,clock=0,particles=[],fluid,flame,embers,randSeed,instances=[],hot=new Set(),taken=new Set()
const rand=()=>((randSeed=Math.imul(1664525,randSeed)+1013904223>>>0)/4294967296)
const mixColor=(c,n)=>new T.Color(c).multiplyScalar(n)
const geometries=new Map(),materials=new Map()
function shape(g,key,geo,c,x,y,z,w,h,d,flat=false){
 if(!geometries.has(key))geometries.set(key,geo())
 const id=(c.isColor?c.getHexString():c)+'/'+flat
 if(!materials.has(id))materials.set(id,flat?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.86}))
 const m=new T.Mesh(geometries.get(key),materials.get(id));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=!flat;g.add(m);return m
}
const box=(g,x,y,z,w,h,d,c,f)=>shape(g,'b',()=>new T.BoxGeometry(),c,x,y,z,w,h,d,f)
const ball=(g,x,y,z,w,h,d,c,f)=>shape(g,'s',()=>new T.IcosahedronGeometry(1,1),c,x,y,z,w,h,d,f)
const cyl=(g,x,y,z,r,h,c,top=1,n=12,f=false)=>shape(g,'c'+n+':'+top,()=>new T.CylinderGeometry(top,1,1,n),c,x,y,z,r,h,r,f)
const hoop=(g,x,y,z,r,c,f=false)=>shape(g,'o',()=>new T.TorusGeometry(1,.083,6,36),c,x,y,z,r,r,r,f)
function glow(g,x,y,z,size,c,opacity=.7){
 const t=document.createElement('canvas');t.width=t.height=96
 const ctx=t.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48)
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.3,'#ffffff68');gradient.addColorStop(1,'#ffffff00')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96)
 const m=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(t),color:c,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 m.position.set(x,y,z);m.scale.setScalar(size);g.add(m);return m
}
const cream='#ffe9bb',gold='#ff9828',white='#fff4de',navy='#24263c',red='#e44226',cyan='#67fbff'
function pine(g,x,z,k){
 const a=G(g,x,0,z);a.scale.setScalar(k);cyl(a,0,.46,0,.13,.93,'#794933')
 for(let i=0;i<3;i++)cyl(a,0,.95+i*.57,0,.88-i*.15,1.46,['#134a45','#217858','#75ad61'][i],.04,8)
}
function gems(g,ice=false){
 for(let i=-1;i<=1;i++){let a=G(g,i*.47,0,i===0?-.16:.18);a.rotation.z=-i*.37
 const h=i===0?1.84:1.07,c=ice?'#80eaff':i?'#b454f5':'#8344d2'
 cyl(a,0,h/2,0,.38,h,c,.95,5);cyl(a,0,h+.22,0,.365,.47,ice?white:'#ebadff',0,5)
 box(a,-.1,h*.73,.314,.05,h*.41,.06,ice?white:'#ffceff',true)}
}
function machine(g,o){
 const id=o.type
 if(id==='lab'){
  for(let k of [-1,1])for(let j of [-1,1])cyl(g,k*.94,.27,j*.68,.13,.56,navy)
  box(g,0,.52,0,2.88,.27,2.13,navy);box(g,0,1.25,0,2.56,1.34,1.86,cream)
  box(g,0,1.98,0,2.81,.25,2.12,red);box(g,0,2.14,0,2.39,.12,1.79,gold)
  for(let i=0;i<3;i++){box(g,-.93+i*.54,1.39,.94,.49,.67,.08,navy);box(g,-.93+i*.54,1.39,.99,.38,.49,.05,'#ffe480',true)}
  box(g,.82,1.24,.98,.64,1.24,.1,red);box(g,.82,1.44,1.05,.43,.4,.08,navy)
  for(let i=0;i<3;i++)box(g,.82,.12+i*.17,1.58-i*.24,.91,.18,.32,'#a58169')
  for(let k of [-1,1])for(let i=-1;i<2;i++)box(g,k*1.3,1.39,i*.45,.07,.7,.37,navy)
  cyl(g,-.53,2.39,0,.28,.38,navy)
  const dish=G(g,-.53,2.87,0);dish.rotation.x=.66;dish.rotation.z=.51
  cyl(dish,0,0,0,.25,.56,white,3.1);cyl(dish,0,.3,0,.74,.07,'#f9c47c')
  cyl(dish,0,.57,0,.045,.57,navy);ball(dish,0,.9,0,.13,.13,.13,red)
  cyl(g,.97,2.82,0,.047,1.61,navy);ball(g,.97,3.66,0,.094,.094,.094,red,true)
 }else if(id==='beacon'){
  for(let k of [-1,1])for(let j of [-1,1]){let b=box(g,k*.39,1.49,j*.39,.13,3.18,.13,cream);b.rotation.z=k*.173;b.rotation.x=-j*.17}
  for(let i=0;i<4;i++)box(g,0,.32+i*.84,0,1.49-i*.23,.16,1.49-i*.23,i%2?cream:red)
  cyl(g,0,3.15,0,.81,.23,navy);cyl(g,0,3.57,0,.44,.76,hot.has(o)?cyan:'#c2522a',1,12,true)
  cyl(g,0,4.11,0,.68,.45,red,.21);cyl(g,0,4.66,0,.048,.75,white)
  for(let k of [-1,1])hoop(g,0,4.86,0,.36,k===1?gold:cream).rotation.y=k*.83
 }else if(id==='rover'){
  box(g,0,.7,0,2.68,.51,1.42,navy);box(g,0,1.02,0,2.5,.53,1.49,gold);box(g,-.22,1.53,0,1.53,.7,1.29,navy)
  box(g,-.22,1.94,0,1.81,.15,1.53,cream);box(g,-.27,1.54,0,.12,.68,1.34,gold)
  for(let k of [-1,1]){
   box(g,1.29,1,k*.43,.11,.19,.33,white,true)
   for(let i=-1;i<=1;i++)for(let [z,r,c] of [[.84,.49,navy],[1.06,.29,cream],[1.09,.15,red]])cyl(g,i*1.03,.5,k*z,r,z===.84?.45:.086,c).rotation.x=pi/2
  }
  cyl(g,-.82,2.35,0,.035,.84,cream);ball(g,-.82,2.77,0,.1,.1,.1,gold)
 }else if(id==='gate'){
  cyl(g,0,.14,0,1.46,.28,navy);hoop(g,0,1.59,0,1.45,cream);hoop(g,0,1.59,0,1.23,cyan,true)
  for(let i=0;i<8;i++)box(g,sin(i*pi/4)*1.43,1.59+cos(i*pi/4)*1.43,0,.42,.45,.47,gold).rotation.z=-i*pi/4
 }else if(id==='rocket'){
  cyl(g,0,1.82,0,.73,2.57,white);cyl(g,0,3.8,0,.75,1.44,red,.04)
  cyl(g,0,1,0,.747,.34,red);hoop(g,0,2.37,.72,.33,navy);cyl(g,0,2.37,.726,.3,.08,cyan,1,16,true).rotation.x=pi/2
  for(let k of [-1,1])box(g,.89*k,.79,0,.39,1.55,.26,red).rotation.z=k*.34
 }else if(id==='box'){
  box(g,0,.67,0,1.9,1.32,1.23,'#a94728');box(g,0,1.16,0,2,.41,1.34,gold);for(let k of [-1,1])box(g,k*.71,.67,0,.18,1.4,1.39,navy);box(g,0,.84,.7,.4,.47,.15,cream)
 }else if(id==='pine')pine(g,0,0,1.13)
 else if(id==='crystal')gems(g)
 else if(id==='custom'){
  for(let p of o.parts||[]){let [x,y,z]=p.at,[w,h,d]=p.size
   let m=p.shape==='cylinder'?cyl(g,x,y,z,w,h,p.color,d):p.shape==='sphere'?ball(g,x,y,z,w,h,d,p.color):box(g,x,y,z,w,h,d,p.color)
   if(p.rotate)m.rotation.set(...p.rotate)
  }
 }else{
  box(g,0,1,0,.22,2,.21,navy);box(g,0,2,0,3.56,2.47,.17,cream);box(g,0,2,.1,3.33,2.25,.06,navy)
  if(o.image){const img=new Image();img.onload=()=>{if(!g.parent||!g.parent.parent)return
   let w=Math.min(3.3,img.width/img.height*2.2),tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true
   let m=new T.Mesh(new T.PlaneGeometry(w,w*img.height/img.width),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,transparent:true}));m.position.set(0,2,.15);g.add(m)}
   img.src=o.image}
 }
}
function dispose(g){
 if(!g)return
 g.removeFromParent();g.traverse(m=>{if(m.userData.lit)m.material.dispose();if(m.userData.own)m.geometry.dispose();if(m.material?.map){m.material.map.dispose();m.material.dispose();if(!m.isSprite)m.geometry.dispose()}if(m.material?.isShaderMaterial){m.material.dispose();m.geometry.dispose()}})
}
const unsafe=(x,z)=>Math.hypot(x,z)>8.55||Math.hypot(x,z+1.74)<4.35
function landscape(){
 if(!renderer)return
 root?.traverse(m=>{if(m.isDirectionalLight)m.shadow.dispose();if(m.isInstancedMesh){m.dispose();m.material.dispose()}});dispose(root);root=G(scene);land=G(root);particles=[];randSeed=365
 flame=null
 const env=envNow(),lava=book.theme==='lava',ice=book.theme==='ice',forest=book.theme==='moss',plain=book.theme==='plain'
 scene.background=new T.Color(env.sky);scene.fog=new T.FogExp2(env.sky,.012)
 const sun=new T.DirectionalLight(lava?'#ffd2ad':'#fff2de',2.64);sun.position.set(8,17,11);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:55});sun.shadow.normalBias=.025;sun.shadow.bias=-.0004
 land.add(sun,new T.HemisphereLight(ice?'#e1f4ff':'#ffe8ec',lava?'#fb6067':'#b8d1ea',1.63))
 let rim=new T.DirectionalLight(lava?'#ff702a':'#87dfff',3);rim.position.set(-3,6,-11);land.add(rim)
 // Flowing bands of cooled crust with luminous seams.
 fluid=new T.ShaderMaterial({uniforms:{tm:{value:0},tint:{value:new T.Color(env.sea)},dark:{value:new T.Color(env.sky)},heat:{value:lava?1:0}},
 vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 p;uniform float tm,heat;uniform vec3 tint,dark;
 float hash(vec2 a){return fract(sin(dot(a,vec2(41.3,76.1)))*21547.41);}
 float n(vec2 a){vec2 f=fract(a);f=f*f*(3.-2.*f);vec2 i=floor(a);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec2 v=p*.67;float a=n(v+n(v*1.7+tm*.09)*.8)+n(v*2.1-tm*.08)*.22+n(v*5.)*.08;
 float shore=length(p)+a*1.25;float line=1.-smoothstep(.0,.10,abs(a-.61));float light=exp(-max(0.,shore-10.)*.51);
 vec3 water=tint*(.22+.78*a)+.36*line*line*light;vec3 lava=tint*(.11+.83*line+.6*light)+vec3(1.,.32,.02)*line*line*(.46+light);
 gl_FragColor=vec4(mix(mix(water,lava,heat),dark,smoothstep(9.,21.,shore)),1.);
 #include <colorspace_fragment>
 }`})
 let pool=new T.Mesh(new T.PlaneGeometry(320,320),fluid);pool.rotation.x=-pi/2;pool.position.y=-1.18;land.add(pool)
 cyl(land,0,-.7,0,9.16,1.38,env.rock,1,48)
 if(plain){
  pool.visible=false
  cyl(land,0,-.93,0,8.91,.33,env.sea,1,64,true)
  cyl(land,0,-1.33,0,9.23,.59,mixColor(env.rock,.6),1,64)
  for(let r of [8.34,8.51]){let mesh=hoop(land,0,.018,0,r,env.sea,true);mesh.rotation.x=-pi/2;mesh.geometry=new T.TorusGeometry(1,.0017,6,96);mesh.userData.own=true}
  for(let i=0;i<96;i++){let a=i*pi/48;box(land,sin(a)*8.03,.018,cos(a)*8.03,.033,.025,i%8?.13:.35,env.sea,true).rotation.y=a}
  const bg=glow(land,0,-4,0,42,env.sea,.23)
 }
 if(!plain)for(let i=0;i<180;i++){
  const a=i*2.4,r=i<65?9.13+rand()*.48:10.68+rand()**2*13,k=i<65?.53+rand()*.65:.15+rand()*.91
  cyl(land,sin(a)*r,i<65?-1.33+rand()*.67:-2.45+rand()*.68,cos(a)*r,k,2.26,mixColor(env.rock,.35+rand()*.74),.9,6)
 }
 if(!plain)for(let i=0;i<145;i++){
  let a=rand()*pi*2,r=4+rand()*4.82,x=r*sin(a),z=r*cos(a)
  ball(land,x,0,z,.08+rand()*.31,.025+rand()*.07,.12+rand()*.19,mixColor(env.rock,.52+rand()*.97))
 }
 const peak=G(land,0,0,-1.74)
 if(book.center==='empty'||Number.isInteger(book.center)){
  if(book.center!=='empty')cyl(peak,0,.07,0,2.89,.16,env.rock,1,32)
 }else if(!plain){
  const levels=forest?[[4.25,0],[3.5,.9],[3.28,2.1],[2.16,2.86],[1.8,3.34]]:[[4.4,-.12],[3.82,.9],[2.69,2.37],[1.98,4.25],[1.64,4.82]]
  for(let j=0;j<levels.length-1;j++){
   const [r,y]=levels[j],[r2,y2]=levels[j+1];cyl(peak,0,(y+y2)/2,0,r,y2-y,mixColor(env.rock,1+j*.11),r2/r,16)
  }
  for(let i=0;i<37;i++){
   let a=i*pi*2/37,r=3.3+rand()*.54,h=1+rand()*1.27
   let stone=cyl(peak,sin(a)*r,h*.36,cos(a)*r,.49+rand()*.42,h,mixColor(env.rock,.44+rand()*.61),.57,6)
   stone.rotation.z=sin(a)*.45;stone.rotation.x=-cos(a)*.45
  }
  if(lava){
   cyl(peak,0,4.835,0,1.64,.07,'#ffba36',1,28,true)
   for(let i=0;i<32;i++){
    let a=i*pi/16
    ball(peak,sin(a)*1.66,4.79,cos(a)*1.66,.32,.14+rand()*.31,.29,mixColor(env.rock,.5+rand()))
   }
   for(let j=0;j<6;j++){
    let a=j*1.047-.19
    let pts=[[1.01,4.89],[1.78,5.01],[2.27,4.22],[2.87,2.62],[3.66,1.91],[4.3,1.15],[4.83,.12],[6.05,.03],[7.4,.03],[8.53,.05],[9.23,.53],[9.97,.51],[10.46,-1.18]]
    let last
    for(let i=0;i<pts.length;i++){
     const [r,y]=pts[i];a+=(rand()-.5)*.27
     let end=V(sin(a)*r,y,cos(a)*r)
     if(last){
      if(i<8){
       for(let k of [-1,1])for(let f=0;f<4;f++){
        let c=last.clone().lerp(end,f/4),r=.055+rand()*.094
        ball(peak,c.x+k*.21*cos(a),c.y+.043,c.z-k*.21*sin(a),r,.082,r,f%2?'#ff650a':'#ff9520',true)
       }
      }
      let len=last.distanceTo(end),mid=end.clone().lerp(last,.5),w=(i<7?.24:.12)*(j%2?.59:1)
      for(let k=0;k<2;k++){
       const b=box(peak,mid.x,mid.y+k*.036,mid.z,w*(k?1.18:2.65),k?.098:.12,len+.14,k?'#ffb329':'#ff3c0c',true);b.lookAt(peak.localToWorld(end.clone()).add(V(0,k*.036,0)))
      }
     }last=end
    }
   }
   flame=glow(peak,0,5.25,.53,8,'#ff500c',.89)
   const light=new T.PointLight('#ff5912',54,12);light.position.set(0,5.54,0);peak.add(light)
   for(let j=0;j<16;j++){let a=j*.87,r=.74+rand()*.7;ball(peak,r*sin(a),4.92,r*cos(a),.25,.27+rand()*.83,.21,j%2?'#ff6422':'#ffdb60',true)}
  }else if(ice){
   cyl(peak,0,6.02,0,1.81,3.56,white,.03,8)
   for(let k of [-1,1]){let g=G(peak,k*2.01,1.86,.3);g.scale.setScalar(1.74);gems(g,true)}
  }else{
   cyl(peak,0,3.38,0,1.72,.16,'#89b747')
   for(let i=0;i<15;i++){let a=i*2.4,r=rand()*2.86;pine(peak,sin(a)*r,r*cos(a),.61+rand()*.72);peak.children.at(-1).position.y=r<1.7?3.38:2.14}
   for(let j=-2;j<=2;j++)box(peak,j*.33,1.8,3,.34,.18,5.01,j%2?cyan:'#48bce2').rotation.x=.76
  }
 }else{
  for(let j=0;j<4;j++)cyl(peak,0,j*.32,0,3.27-j*.45,.34,mixColor(env.rock,1+j*.23),1,40)
  const display=G(peak,0,3.21,0);hoop(display,0,0,0,1.79,env.sea,true);hoop(display,0,0,0,1.69,cream).rotation.y=1.18
  ball(display,0,0,0,1.02,1.02,1.02,env.sea)
 }
 
 if(lava&&!Number.isInteger(book.center)&&book.center!=='empty'){
  for(let i=0;i<31;i++){
   let a=i*2.4,u=i/31,r=(.22+u*.68)*(.55+rand()*.55)
   let m=ball(peak,u*2.22+sin(a)*(.55+u*.79),5.35+u*3.5+cos(a)*.32,-.71-u*1.98+cos(a)*.71,r,r*.81,r,new T.Color('#56364c').lerp(new T.Color(env.sky),u))
   m.castShadow=false
  }
 }
 if(!plain)for(let i=0;i<120;i++){
  let m=ball(land,0,0,0,.03,.05,.03,lava?i%2?'#ffb43a':'#ff6d32':white,true)
  particles.push({m,p:rand(),a:rand()*pi*2,r:rand()*(i<46&&lava?1.42:18),s:.05+rand()*.19,hot:i<46&&lava})
 }
 if(!plain)for(let j=0;j<27;j++){
  let a=rand()*pi*2,r=23+rand()*11
  cyl(land,sin(a)*r,-2,cos(a)*r,2+rand()*3,3+rand()*7,mixColor(env.sky,1.45),.21,6)
 }
 // Batch repeated static meshes, leaving selectable objects and particles independent.
 land.updateMatrixWorld(true)
 const buckets=new Map(),moving=new Set(particles.map(v=>v.m))
 land.traverse(m=>{
  if(!m.isMesh||moving.has(m)||m.material.isShaderMaterial)return
  let key=m.geometry.uuid+m.material.type
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(m)
 })
 for(const list of buckets.values()){
  if(list.length<4)continue
  const item=list[0],batch=new T.InstancedMesh(item.geometry,item.material.isMeshBasicMaterial?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true}),list.length)
  batch.castShadow=batch.receiveShadow=item.castShadow
  list.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);batch.setColorAt(i,m.material.color);m.removeFromParent()})
  land.add(batch)
 }
 rebuild()
}
function rebuild(){
 if(!renderer)return
 instances.forEach(({group})=>dispose(group));instances=[]
 for(const o of book.objects){
  let hero=book.objects[book.center]===o,group=hero?G(root,0,.16,-1.74):G(root,o.x,0,o.z),model=G(group)
  model.rotation.y=(o.rotation??-15)*pi/180;model.scale.setScalar((o.scale||1)*(hero?1.74:1))
  machine(model,o)
  const h=new T.Box3().setFromObject(model).max.y
  let rim=hoop(group,0,.1,0,1.54*(o.scale||1),gold,true);rim.rotation.x=-pi/2
  if(hot.has(o)){
   let tone=o.type==='beacon'?cyan:'#ffd46e'
   glow(group,0,h*.7,1.22,Math.max(4.8,h*1.5),tone,.98)
   let lamp=new T.PointLight(tone,40,8);lamp.position.set(0,h*.52,1);group.add(lamp)
   if(o.type==='custom')for(const part of model.children){
    if(part.position.y>h/model.scale.y*.53){part.material=part.material.clone();part.material.emissive.set('#ffaf42');part.userData.lit=true}
   }
  }
  instances.push({o,group,model,h,rim})
 }
}
