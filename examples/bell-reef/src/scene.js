const $=id=>document.getElementById(id),canvas=$('world'),scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.13,190)
let renderer
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
catch(e){$('error').hidden=false;$('start').hidden=true;throw e}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
scene.fog=new T.FogExp2(0x18769b,.024)
const dist=Math.hypot,limit=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,damp=(a,b,r,d)=>mix(a,b,1-Math.exp(-r*d))
let seq=12547
const rand=()=>((seq=Math.imul(1664525,seq)+1013904223>>>0)/4294967296),span=(a,b)=>mix(a,b,rand()),pick=a=>a[Math.floor(rand()*a.length)]
const surface=24,home=sys.places[0]
let low=matchMedia('(prefers-reduced-motion:reduce)').matches,playing=false,entering=false,reveal=0,time=0,clock=0,modal='',pageTime=0
let level=0
const sea=G(scene),harbor=G(scene),far=G(scene),swimmers=G(scene)
const uTime={value:0},uSun={value:1},aperture={value:5.65},subject={value:V(0,0,0)}
const sun=new T.DirectionalLight(0xffedbf,2.55),skyLight=new T.HemisphereLight(0xc4fbff,0x98a2d4,1.5),rim=new T.DirectionalLight(0x66edff,1.52)
sun.position.set(23,42,-14);rim.position.set(-11,9,6)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-22,right:22,bottom:-22,top:22,near:.1,far:100});sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias=-.00036;sun.shadow.normalBias=.027
scene.add(sun,skyLight,rim,sun.target)
function seaShader(material,floor=false){
 material.customProgramCacheKey=()=>floor?'tidesand':'tidecoral'
 material.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{clock:uTime,day:uSun,aperture,subject})
  sh.vertexShader='varying vec3 localSea; varying vec3 lookSea;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nlocalSea=(modelMatrix*vec4(transformed,1.)).xyz;lookSea=mvPosition.xyz;')
  sh.fragmentShader=`varying vec3 localSea; varying vec3 lookSea; uniform float clock,day,aperture;uniform vec3 subject;
   float lightRipples(vec2 p) {
    float t=clock*.46;
    p+=.65*vec2(sin(p.y*1.5+t),cos(p.x*1.35+t))+.19*vec2(cos(p.y*2.+p.x-t),sin(p.x*3.+t));
    float n=abs(sin(p.y*2.+t)+cos(p.x*2.8-t)+.62*sin(p.x*3.1+p.y*2.2+t));
    return .55*exp(-n*10.)+.4*exp(-n*3.);
   }
  `+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   float borderD=distance(localSea.xz,vec2(0.,21.));
   if(borderD>aperture)discard;
   vec2 sxy=lookSea.xy-(subject.xy*lookSea.z/min(-.01,subject.z));
   float shadowD=length(sxy*vec2(.87,1.));
   if(lookSea.z>subject.z+1.1&&aperture>6.&&shadowD<1.68){
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(grain>.10+.90*smoothstep(.52,1.68,shadowD))discard;
   }`).replace('#include <opaque_fragment>',`
    float rays=lightRipples(localSea.xz*.91+localSea.y*.21);
    float band=sin(dot(localSea.xz,vec2(.84,.31))+clock*.47+sin(localSea.z*.61));
    outgoingLight*=vec3(.96,1.,1.)*(.94+band*.065);
    outgoingLight+=(.055+outgoingLight)*vec3(.45,1.,1.15)*rays*day*${floor?'.68':'.42'};
    ${floor?`float ridge=.5+.5*cos(localSea.z*5.6+1.7*sin(localSea.x*1.7)+sin(localSea.z*2.+localSea.x*.75));
    outgoingLight*=.956+.082*ridge;
    float edge=aperture-borderD;
    outgoingLight+=vec3(.31,1.8,2.0)*(exp(-edge*16.)*1.8+.29*exp(-edge*2.9));
    outgoingLight+=vec3(.4,.94,1.)*max(0.,1.-abs(edge-.27)*37.); `:''}
    #include <opaque_fragment>`)
 }
 return material
}
const rockMat=seaShader(new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide}))
const brightMat=seaShader(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
function bake(g){
 // Merge in the requested local frame. Keep emissive windows separate.
 g.updateWorldMatrix(true,true)
 const inverse=g.matrixWorld.clone().invert(),buckets=[[],[]]
 g.traverse(o=>{
  if(!o.isMesh||!o.visible||o.isInstancedMesh)return
  let m=o.material;if(Array.isArray(m))m=m[0]
  const a=o.geometry.attributes,mat=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)
  buckets[m.isMeshBasicMaterial?1:0].push({o,a,m,mat,count:o.geometry.index?.count||a.position.count})
 })
 for(let n=0;n<2;n++){
  const all=buckets[n];if(!all.length)continue
  const len=all.reduce((i,o)=>i+o.count*3,0),p=new Float32Array(len),c=new Float32Array(len),norm=new Float32Array(len)
  let j=0;const v=V(),co=new T.Color(),nm=new T.Matrix3()
  for(const {o,a,m,mat,count} of all){
   nm.getNormalMatrix(mat);const idx=o.geometry.index
   for(let k=0;k<count;k++){
    const q=idx?idx.getX(k):k
    v.fromBufferAttribute(a.position,q).applyMatrix4(mat).toArray(p,j)
    if(a.normal)v.fromBufferAttribute(a.normal,q).applyNormalMatrix(nm).toArray(norm,j)
    co.copy(m.color)
    if(a.color&&m.vertexColors){co.r*=a.color.getX(q);co.g*=a.color.getY(q);co.b*=a.color.getZ(q)}
    co.toArray(c,j);j+=3
   }
   o.removeFromParent()
  }
  const geo=new T.BufferGeometry()
  for(const [name,arr] of [['position',p],['color',c],['normal',norm]])geo.setAttribute(name,new T.BufferAttribute(arr,3))
  const m=new T.Mesh(geo,n?brightMat:rockMat);m.castShadow=m.receiveShadow=!n;g.add(m)
 }
 return g
}
function rod(g,p,q,r,color,r2=1,n=7,lit=false){
 const a=V(...p),b=V(...q),v=b.clone().sub(a),m=cyl(g,...a.lerp(b,.5).toArray(),r,v.length(),color,r2,n,lit)
 m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return m
}
function shard(g,x,y,z,w,h,d,c,f=false){return shape(g,'rounded',()=>new T.DodecahedronGeometry(1),c,x,y,z,w,h,d,f)}
function spotTexture(bubble=false){
 const a=document.createElement('canvas');a.width=a.height=96
 const ctx=a.getContext('2d'),gr=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [t,value] of (bubble?[[0,0],[.68,.04],[.83,.17],[.9,.65],[.94,0]]:[[0,.92],[.34,.7],[.75,.18],[1,0]]))gr.addColorStop(t,'rgba(255,255,255,'+value+')')
 ctx.fillStyle=gr;ctx.fillRect(0,0,96,96)
 if(bubble){ctx.strokeStyle='#fff';ctx.lineCap='round';ctx.lineWidth=7;ctx.beginPath();ctx.arc(48,48,34,-2.56,-1.89);ctx.stroke();ctx.lineWidth=3;ctx.beginPath();ctx.arc(48,48,38,.45,1.26);ctx.stroke()}
 return new T.CanvasTexture(a)
}
const spot=spotTexture(),soap=spotTexture(true)
const floorAt=(x,z)=>{
 const r=dist(x,z-21),q=smooth((r-5.25)/3.5)
 const b=.35*sin(.23*x+.14*z)+.32*cos(z*.34)+.25*sin(x*.48-z*.2)+.11*sin(.86*x+.2*z)
 return q*(b-.25+Math.max(0,dist(x,z)-32)*.35)-.046+.046*cos(x*2+z*.4)
}
function blot(g,x,z,w,h,a=.54,y=floorAt(x,z)+.09){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0x16315b,transparent:true,opacity:a,map:spot,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
 m.rotation.x=-pi/2;m.position.set(x,y,z);g.add(m);return m
}
const sandGeo=new T.PlaneGeometry(128,128,234,234);sandGeo.rotateX(-pi/2)
const sandColor=[]
for(let i=0;i<sandGeo.attributes.position.count;i++){
 const a=sandGeo.attributes.position,x=a.getX(i),z=a.getZ(i)
 a.setY(i,floorAt(x,z))
 const c=new T.Color('#ffcf8d').lerp(new T.Color('#87d6cb'),smooth((dist(x,z-21)-3)/15)*(.58+.35*sin(.29*x+.12*z)))
 c.multiplyScalar(1+.044*sin(14*x+z*2));sandColor.push(c.r,c.g,c.b)
}
sandGeo.setAttribute('color',new T.Float32BufferAttribute(sandColor,3));sandGeo.computeVertexNormals()
const sand=new T.Mesh(sandGeo,seaShader(new T.MeshStandardMaterial({vertexColors:true,roughness:1}),true));sand.receiveShadow=true;sea.add(sand)
const sky=new T.Mesh(new T.SphereGeometry(140,24,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{u:uTime,day:uSun,spread:aperture},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;uniform float u,day,spread;
 void main(){
  vec3 d=normalize(dir);float y=smoothstep(-.84,.62,d.y);
  float a=clamp((spread-5.65)/39.,0.,1.);
  vec3 c=mix(vec3(.015,.042,.17),vec3(.035,.365,.49),y);
  c=mix(c,mix(vec3(.018,.15,.29),vec3(.028,.59,.67),smoothstep(-.77,.44,d.y)),a);
  c+=vec3(.06,.18,.2)*pow(y,4.0);
  float f=(d.x*.85-d.z*.56)/(1.55-d.y);
  float ray=(sin(f*28.+sin(u*.24))+.5*sin(f*51.-u*.32)+.23*cos(f*134.+u*.6));
  c+=vec3(.024,.185,.18)*pow(y,2.0)*max(0.,ray);
  gl_FragColor=vec4(mix(c*vec3(.4,.48,.75),c,day),1.);
 }`
}));scene.add(sky)
const ceiling=new T.Mesh(new T.PlaneGeometry(204,204),new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{u:uTime,day:uSun},
 vertexShader:`varying vec2 uvv;void main(){uvv=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 uvv;uniform float u,day;
 void main(){
 vec2 p=uvv*.28;float t=u*.35;float wave=0.;
 for(int i=1;i<5;i++){p+=vec2(cos(p.y*1.43+t),sin(p.x*1.21-t))*.58;wave+=sin(p.y+t)*cos(p.x-t);p*=1.42;}
 vec3 c=mix(vec3(.01,.48,.66),vec3(.28,.87,.85),.5+wave*.135);
 c+=vec3(.29,.25,.18)*smoothstep(2.,3.8,wave);
 gl_FragColor=vec4(mix(c*vec3(.38,.4,.78),c,day),1.-smoothstep(18.,66.,length(uvv-cameraPosition.xz)));
 }`}))
ceiling.renderOrder=-1;ceiling.rotation.x=pi/2;ceiling.position.y=surface;far.add(ceiling)
const dustGeo=new T.BufferGeometry(),specks=[]
for(let i=0;i<2100;i++)specks.push(span(-46,46),span(.2,23.6),span(-46,46))
dustGeo.setAttribute('position',new T.Float32BufferAttribute(specks,3))
const dust=new T.Points(dustGeo,new T.PointsMaterial({map:spot,size:.135,color:0xc9ffff,opacity:.78,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
scene.add(dust)
// Four reef communities. Faces are batched by pigment before the world-space bake.
function makeReef(g,seed,style=0){
 let s=(seed*9301+17717+style*277)>>>0
 const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 const range=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)]
 const two=pi*2,paint=new Map()
 const rose=['#ac2158','#ec3252','#ff5659','#ff8373','#ffd49a']
 const honey=['#b03954','#f56524','#ff9920','#ffbe41','#fff5a8']
 const mauve=['#693399','#9556cf','#c079ff','#ef91ff','#fff1ef']
 const mint=['#095a78','#098888','#0cc697','#44eeae','#bdff91']
 const blue=['#0c4569','#127898','#0fb6ce','#41eee3','#b5fff8']
 function tri(color,a,b,c){
  if(!paint.has(color))paint.set(color,[])
  paint.get(color).push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
 }
 function quad(color,a,b,c,d){tri(color,a,b,c);tri(color,a,c,d)}
 function seam(c,a,b){
  for(let j=0;j<a.length;j++){
   const k=(j+1)%a.length
   quad(c,a[j],a[k],b[k],b[j])
  }
 }
 function disk(c,ring,center,back=false){
  ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length];if(back)tri(c,b,a,center);else tri(c,a,b,center)})
 }
 const ring=(n,f)=>Array.from({length:n},(_,j)=>f(two*j/n,j))
 function pebble(x,y,z,w,h,d,c,n=6){
  const p=rand()*two
  const layer=(r,k)=>ring(n,a=>{
   const e=r*range(.86,1.12)
   return V(x+cos(a+p)*w*e,y+h*(k+range(-.09,.09)),z-sin(a+p)*d*e)
  })
  const foot=layer(1,-.15),cap=layer(.68,.74)
  disk(c,foot,V(x,y-h,z),true);seam(c,foot,cap);disk(c,cap,V(x+.06*w,y+h,z))
 }
 function bead(pt,r,c){
  const pts=ring(4,a=>V(pt.x+r*cos(a),pt.y,pt.z-r*sin(a)))
  disk(c,pts,V(pt.x,pt.y+r,pt.z));disk(c,pts,V(pt.x,pt.y-r,pt.z),true)
 }
 // Sweep branches in a nearly vertical fan, using the tangent to keep each bent tube solid.
 function stem(points,radii,tones,n=5){
  let prev
  for(let j=0;j<points.length;j++){
   const p=points[j],last=points.length-1
   const axis=points[Math.min(last,j+1)].clone().sub(points[Math.max(j-1,0)]).normalize()
   const u=V(axis.y,-axis.x,0).normalize(),v=axis.clone().cross(u)
   const row=ring(n,a=>p.clone().addScaledVector(u,cos(a)*radii[j]).addScaledVector(v,sin(a)*radii[j]))
   if(prev)seam(tones[j-1],prev,row)
   if(j===last)disk(tones[j],row,p.clone().addScaledVector(axis,radii[j]*.55))
   prev=row
  }
 }
 function antlers(x,y,z,size,colors,fan=false){
  const P=(a,b,d)=>V(x+size*a,y+size*b,z+size*d)
  const m=colors
  stem([P(0,-.13,0),P(-.045,.26,.01),P(.02,.48,0)],[.16,.14,.095].map(v=>v*size),[m[0],m[1],m[2]],7)
  const many=fan?4:3
  for(let i=-many;i<=many;i++){
   const q=i/many,k=abs(q),side=i<0?-1:1
   const h=1.87-.65*k*k+range(-.11,.05),a=q*(fan?1.17:1.05)
   const d=range(-.23,.2)+(i%2?.17:-.09)
   const points=[P(0,.22+.16*(1-k),0),P(a*.44,.51,d*.23),P(a*.73,h*.58,d*.58),P(a,h*.76,d),P(a+range(-.07,.07),h-.09,d+.05),P(a+range(-.05,.06),h,d+.08)]
   const r=size*(fan?.71:1)
   stem(points,[.118,.097,.078,.068,.058,.039].map(v=>v*r),[m[1],m[1],m[2],m[2],m[3],m[4]])
   for(let j=0;j<(fan?3:2);j++){
    const b=points[1+j],k2=j===1?-side:side
    const dx=range(.135,.25)*size*k2,dy=size*range(.235,.41),dz=size*range(.055,.195)*(i%2?-1:1)
    const q1=b.clone().add(V(dx,.1*size,dz*.65))
    const q2=b.clone().add(V(dx*1.22,dy,dz))
    const q3=q2.clone().add(V(-.01,range(.04,.11)*size,dz*.27))
    stem([b,q1,q2,q3],[.074,.063,.052,.034].map(v=>v*r),[m[1],m[2],m[3],m[4]])
    if((i+j)%2===0){
     const q4=q1.clone().add(V(dx*.48,.08*size,.06*size))
     stem([q1,q4,q4.clone().add(V(0,.128*size,.03))],[.05*r,.045*r,.031*r],[m[2],m[3],m[4]])
    }
   }
  }
 }
 // Sponge chimneys. Each has a dark throat, a distinct rim, a fluted foot and a tilted opening.
 function chimneys(x,y,z,size,col,n){
  for(let i=0;i<n;i++){
   const a=2.4*i+.4,rad=i===0?0:size*range(.2,.41),r=size*range(.118,.187)
   const h=size*(i===0?1.36:range(.55,1.17)),dx=cos(a)*rad,dz=sin(a)*rad
   const layer=(t,u)=>ring(8,b=>{
    const l=r*u*(1+.045*sin(3*b+a))
    return V(x+dx*(.7+.83*t)+cos(b)*l,y+t*h-.27*cos(a+b)*l,z+dz*(.7+.83*t)-sin(b)*l)
   })
   let last=layer(-.08,.98)
   for(const [t,u,c] of [[.31,.79,0],[.86,.92,1],[.96,1.15,2],[1,1.08,3],[1,.7,4],[.84,.56,0]]){
    const row=layer(t,u);seam(col[c],last,row);last=row
   }
   disk('#40265d',last,V(x+dx*1.3,y+.63*h,z+dz*1.3))
  }
 }
 // Rippling growth margins of a small scroll coral.
 function plates(x,y,z,size,col,n){
  for(let i=0;i<n;i++){
   const a=i*2.36,span=size*(.72-.045*i),h=size*i*.126
   const ox=x+size*.2*cos(a),oz=z+size*.19*sin(a)
   const layer=(r,v)=>ring(14,b=>{
    const w=span*r*(1+.14*sin(4*b+a)+.095*cos(6*b-a))
    return V(ox+cos(b)*w,y+h+size*v+w*(.09*sin(4*b+a)+.09*cos(b-a)),oz-.92*sin(b)*w)
   })
   const inside=layer(.67,.145),lip=layer(.97,.195),edge=layer(1,.15)
   disk(col[1],inside,V(ox,y+h+.042*size,oz))
   seam(col[3],lip,inside);seam(col[4],edge,lip)
   disk(col[0],edge,V(ox,y+h-.156*size,oz),true)
  }
 }
 // Fold and twist along a center rib. A second face keeps the blades readable from below.
 function weeds(x,y,z,size,col,n){
  for(let i=0;i<n;i++){
   const a=2.39996*i+rand()*.45,phi=range(0,two),length=size*range(.54,1.21),spread=size*range(.25,.78),w=size*range(.053,.119)
   let last
   for(let j=0;j<5;j++){
    const t=j/4,swirl=.12*size*sin(t*5+phi)*t
    const p=V(x+cos(a)*(t*spread+swirl),y+length*t,z+sin(a)*(t*spread+swirl))
    const b=a+t*1.7,half=w*[.31,.95,1,.72,.035][j],u=V(-sin(b)*half,0,cos(b)*half)
    const row=[p.clone().sub(u),p.clone().add(V(cos(b)*half*.46,0,sin(b)*half*.46)),p.clone().add(u)]
    if(last)for(let k=0;k<2;k++){
     const c=col[Math.min(4,j-1+(i%2)+k)]
     quad(c,last[k],last[k+1],row[k+1],row[k]);quad(c,row[k],row[k+1],last[k+1],last[k])
    }
    last=row
   }
  }
 }
 function seaStar(x,y,z,r){
  const phase=range(0,two)
  const rays=ring(10,(a,i)=>{
   const u=r*(i%2?.38:range(.92,1.13))
   return V(x+u*cos(a+phase),y+(i%2?.045:.005),z-u*sin(a+phase))
  })
  const hub=V(x,y+r*.38,z)
  for(let i=0;i<10;i++){
   const tip=rays[i]
   tri(i%2?'#ff5c4f':'#ffa13b',tip,rays[(i+1)%10],hub)
   if(i%2===0)for(let j=1;j<4;j++)bead(hub.clone().lerp(tip,.18*j),r*(.068-.009*j),'#fff2a2')
  }
  disk('#d94045',rays,V(x,y-.015,z),true);bead(hub,.098*r,'#ffe8ae')
 }
 function shell(x,y,z,r){
  const hinge=V(x,y,z-r*.55)
  let last
  for(let i=0;i<=16;i++){
   const a=-1.18+i*.1475,t=i%2===0
   const tip=V(x+sin(a)*r,y+(t?.02:.055),z+r*(1.57*cos(a)-.55))
   const middle=hinge.clone().lerp(tip,.58);middle.y+=r*(t?.21:.37)
   if(last){
    const c=t?'#ffb08b':'#ffe9b4'
    tri('#ff8a78',hinge,middle,last[0]);quad('#ff8a78',last[0],middle,tip,last[1])
    tri(c,hinge,last[0],middle);quad(c,last[1],tip,middle,last[0])
   }
   last=[middle,tip]
  }
 }
 const stone=['#264575','#225586','#33689a','#317e99','#5266a3']
 pebble(.03,.16,-.04,1.44,.43,1.08,stone[0],9)
 for(let j=0;j<11;j++){
  const a=two*j/11,w=range(.34,.64)
  pebble(cos(a)*1.14,.066,sin(a)*.79,w,range(.21,.54),w*.89,pick(stone))
 }
 for(let j=0;j<18;j++){
  const a=j*2.4,w=range(.052,.21),r=range(1.54,1.89)
  pebble(cos(a)*r,.029,sin(a)*r*.9,w,.58*w,w*.83,pick(['#6184af','#529da7','#b0d9d2','#4794aa','#cababc']),4)
 }
 if(style===0){
  antlers(-.18,.4,-.11,1.085,rose)
  chimneys(1.035,.29,.38,.87,mauve,5)
  plates(-.7,.24,.58,.91,honey,5)
  weeds(-1.16,.2,-.04,1.05,mint,7)
  weeds(.63,.36,-.37,1.19,blue,8)
 }else if(style===1){
  antlers(.19,.42,-.17,1.035,honey,true)
  chimneys(-.92,.26,.17,.82,rose,5)
  plates(.66,.25,.56,.92,mauve,4)
  weeds(-.78,.25,-.45,1.44,blue,8)
  weeds(1.25,.08,.12,.81,mint,6)
 }else if(style===2){
  chimneys(.2,.37,-.07,1.54,mauve,9)
  chimneys(.78,.31,.63,.76,honey,5)
  plates(-.65,.23,.31,1.12,rose,7)
  weeds(-.72,.21,-.55,1.54,mint,10)
  weeds(1.3,.15,-.08,1.02,blue,7)
  weeds(-1.28,.11,.26,.87,mauve,6)
 }else{
  antlers(-.72,.24,.32,.73,mauve)
  weeds(.14,.39,-.16,1.69,mint,11)
  weeds(.91,.19,.07,1.32,blue,10)
  chimneys(-1.1,.22,-.37,.72,honey,4)
  plates(.55,.27,.54,1.05,rose,6)
 }
 weeds(.06,.22,.77,.56,mint,8)
 seaStar(range(-.3,.3),.052,1.43,.32)
 shell(.83,.046,1.31,.23)
 for(const [color,xyz] of paint){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,flatShading:true,roughness:.8}))
  mesh.castShadow=mesh.receiveShadow=true
  g.add(mesh)
 }
}
// Lost packet boat. The hull is lofted from a handful of hand-placed stations.
function makeWreck(g){
 const h=G(g,0,-.15,0)
 h.rotation.x=-.134; h.rotation.z=.043
 const rope='#dba568',oak='#834126',brass='#f3ac42',edge='#ffce61',tar='#452737',copper='#b04721',ivory='#ffe4ae',bell='#21415b'
 let seed=7713
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function spar(o,a,b,r,c,q=1,n=7){
  const u=V(...a),v=V(...b),p=u.clone().lerp(v,.5)
  const m=cyl(o,p.x,p.y,p.z,r,u.distanceTo(v),c,q,n)
  m.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize())
  return m
 }
 function cable(o,pts,r=.031,c=rope){
  for(let k=1;k<pts.length;k++)spar(o,pts[k-1],pts[k],r,c,1,5)
 }
 const plankColors=new Map()
 function panel(o,points,color){
  const geo=new T.BufferGeometry(),pos=[]
  for(let k=2;k<points.length;k++)pos.push(...points[0],...points[k-1],...points[k], ...points[k],...points[k-1],...points[0])
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals()
  const id=color.isColor?color.getHex():color
  if(!plankColors.has(id))plankColors.set(id,new T.MeshStandardMaterial({color,flatShading:true}))
  const mesh=new T.Mesh(geo,plankColors.get(id))
  o.add(mesh);mesh.castShadow=mesh.receiveShadow=true
 }
 function ring(o,x,y,z,r,t,c){
  return shape(o,'wreck-ring-'+t,()=>new T.TorusGeometry(1,t,6,14),c,x,y,z,r,r,r)
 }
 const frames=[[-6.42,1.36,3.29],[-5.1,1.85,3.08],[-3.2,2.08,2.74],[-1.16,2.22,2.56],[.84,2.22,2.55],[2.45,2.06,2.66],[4.45,1.62,2.91],[5.92,.88,3.21],[6.94,.08,3.64]]
 function hull([x,b,y],s,t,r=0){
  return [x*(.81+.19*t),-.42+t*(y+.42),s*(b*(.16+.84*Math.sqrt(1-(1-t)**2))+r)]
 }
 const planks=['#743334','#9f4630','#bf5731','#a2482a','#cf6932','#944528','#da7b3b','#bd5323']
 for(const side of [-1,1]){
  for(let i=1;i<frames.length;i++){
   const left=frames[i-1],right=frames[i]
   const at=(frame,t,r=0)=>hull(frame,side,t,r)
   panel(h,[at(left,0),at(right,0),at(right,1,-.29),at(left,1,-.29)],tar)
   for(let j=0;j<8;j++){
    const a=j/8,b=(j+1)/8-.003
    if(side===1&&i===5&&j>=3&&j<=6){
     // The damaged strakes end at different lengths.
     const p=at(left,a),q=at(left,b),u=at(right,a),v=at(right,b)
     panel(h,[p,[p[0]+rnd()*.45,p[1]+.06,p[2]],[q[0]+.23+rnd()*.62,q[1],q[2]],q],planks[j])
     panel(h,[u,[u[0]-.27-rnd()*.26,u[1]+.06,u[2]],[v[0]-.12,v[1],v[2]],v],planks[j])
    }else{
     const color=new T.Color(planks[j]).multiplyScalar(.85+.28*rnd())
     panel(h,[at(left,a),at(right,a),at(right,b,.028),at(left,b,.028)],color)
    }
   }
   for(const [t,r,c] of [[1,.135,tar],[1.03,.081,brass],[.81,.068,ivory],[.46,.11,tar],[.48,.041,brass]]){
    if(i===5&&side===1&&t<1)continue
    spar(h,at(left,t,.016),at(right,t,.016),r,c)
   }
   for(const [t,u] of [[.09,.28],[.28,.46],[.46,.78],[.78,1]]){
    spar(h,at(left,t,.028),at(left,u,.028),.071,oak)
   }
   for(const t of [.51,.76,.94]){
    const [x,y,z]=at(left,t,.104)
    box(h,x,y,z,.085,.087,.057,edge)
   }
   if(i!==5&&i!==8){
    const u=V(...at(left,.643,.067)),v=V(...at(right,.643,.067)),p=u.clone().lerp(v,.5)
    const win=G(h,p.x,p.y,p.z)
    win.rotation.y=-Math.atan2(v.z-u.z,v.x-u.x)
    ring(win,0,0,0,.266,.24,tar)
    ring(win,0,0,.065*side,.248,.166,brass)
    cyl(win,0,0,.014*side,.223,.085,i===1||i===3?'#56eacb':'#172738',1,15,i===1||i===3).rotation.x=pi/2
    box(win,0,0,.073*side,.04,.415,.03,oak)
   }
   const a=at(left,1),b=at(right,1)
   for(let j=0;j<5;j++){
    const k=j*.2,l=k+.195
    panel(h,[[a[0],a[1],a[2]*k],[a[0],a[1],a[2]*l],[b[0],b[1],b[2]*l],[b[0],b[1],b[2]*k]],['#d68e47','#de9f57','#c67738'][j%3])
   }
   if(i>1&&i!==5){
    const a1=[a[0],a[1]+.55,a[2]],b1=[b[0],b[1]+.55,b[2]]
    spar(h,a,a1,.064,oak);spar(h,b,b1,.064,oak)
    if(i!==6||side<0)spar(h,a1,b1,.057,copper)
   }
  }
 }
 for(const idx of [0,8])for(let j=0;j<8;j++){
  const end=(side,t)=>hull(frames[idx],side,t)
  const u=j/8,v=u+.125
  panel(h,[end(-1,u),end(1,u),end(1,v),end(-1,v)],planks[j])
 }
 spar(h,[5.57,-.38,0],[6.94,3.83,0],.155,oak)
 spar(h,[4.96,3,0],[7.83,4.23,0],.135,brass,.56)
 // Raised stern, lantern windows and a detached rudder.
 const aft=G(h,-5,3.05,0)
 box(aft,0,.45,0,2.36,1.34,2.85,oak)
 for(let s of [-1,1]){
  for(let j=-1;j<=1;j++){
   const x=j*.69
   box(aft,x,.6,s*1.44,.59,.7,.07,tar)
   box(aft,x,.59,s*1.49,.46,.53,.07,j===1?'#49cfbb':'#ffc050',true)
   box(aft,x,.58,s*1.54,.065,.59,.04,brass)
   box(aft,x,.55,s*1.55,.52,.066,.04,copper)
  }
  box(aft,0,.17,s*1.53,2.47,.115,.21,brass)
  box(aft,0,.99,s*1.53,2.49,.118,.21,brass)
 }
 box(aft,0,1.18,0,2.77,.21,3.31,tar)
 for(let j=0;j<9;j++)box(aft,j*.299-1.2,1.32,0,.29,.111,3.26,j%2?copper:'#c65325')
 for(let s of [-1,1]){
  for(let i=-1;i<=1;i++)box(aft,i*1.22,1.6,1.51*s,.111,.58,.112,oak)
  box(aft,0,1.9,1.51*s,2.66,.105,.105,brass)
 }
 box(h,-6.29,1.39,0,1.45,1.88,.24,oak).rotation.z=.41
 // Anchor chain running up to a cathead over the rail.
 spar(h,[4.45,3.18,.73],[4.65,3.18,2.16],.13,oak)
 spar(h,[4.45,2.86,1.59],[4.61,3.16,2.06],.081,brass)
 const anchor=G(h,4.17,1.97,2.09)
 anchor.rotation.z=-.37;anchor.rotation.y=.26
 for(let j=1;j<8;j++){
  const l=ring(anchor,0,.18*j,0,.094,.244,j%2?bell:brass)
  l.scale.y*=1.54;l.rotation.y=j%2?.3:1.32
 }
 ring(anchor,0,0,0,.16,.32,bell)
 spar(anchor,[0,-.15,0],[0,-1.44,0],.093,bell)
 spar(anchor,[-.49,-.39,0],[.49,-.39,0],.075,brass)
 for(const s of [-1,1]){
  cable(anchor,[[0,-1.44,0],[s*.48,-1.34,0],[s*.71,-1.02,0]],.088,bell)
  spar(anchor,[s*.64,-1.11,0],[s*.81,-.83,0],.18,bell,.06)
 }
 // Tapered mast, crow's nest, weathered stays and rope shrouds.
 const mast=G(h,-1.16,2.52,0)
 mast.rotation.z=.136
 spar(mast,[0,0,0],[0,7.13,0],.229,oak,.49,9)
 for(let i of [.14,.36,1.42,4.96,5.42,6.05,6.88])cyl(mast,0,i,0,.259-.015*i,.114,brass)
 cyl(mast,0,5.54,0,.285,.43,oak,2.56)
 cyl(mast,0,5.84,0,.739,.28,tar)
 cyl(mast,0,5.98,0,.763,.085,edge)
 spar(mast,[-3.51,5,0],[3.51,5,0],.11,tar)
 spar(mast,[-2.58,1.64,0],[2.48,1.64,0],.097,oak)
 for(const s of [-1,1]){
  cable(mast,[[0,6.05,0],[1.51*s,5.37,0],[3.41*s,5,0]])
  cable(mast,[[3.38*s,5,0],[2.59*s,3.84,-.18],[2.41*s,1.64,0]])
  for(const x of [-1,1])spar(mast,[x*.19,5.72,0],[x*.64,.1,s*2.06],.036,rope)
  for(let j=0;j<14;j++){
   const f=(j+1)/15,w=.19+.45*f
   spar(mast,[-w,5.72-5.62*f,s*2.06*f],[w,5.72-5.62*f,s*2.06*f],.027,rope)
  }
 }
 // Billowing striped canvas with torn bottom hem. Every other panel gets a brass eyelet.
 const length=[2.79,2.62,2.2,1.73,2.27,2.67,2.67,2.69,2.55,2.51,2.34,1.79,1.41,1.52,1.39,.77,1.2,1.96,2.29]
 const point=(i,t)=>[(i-9)*(.351-.075*t),4.92-length[i]*t,.215+.68*sin(t*2.71)+.052*sin(i*1.4+t)]
 for(let j=0;j<18;j++){
  for(let k=0;k<5;k++){
   const a=k/5,b=a+.2
   panel(mast,[point(j,a),point(j+1,a),point(j+1,b),point(j,b)],j%6<3?'#ff5936':'#ffe3a8')
  }
  if(j%2===0)spar(mast,point(j,0),[(j-9)*.351,5,0],.047,edge)
 }
 panel(mast,[[0,7.08,0],[.96,7.14,.09],[2.02,6.89,.38],[.91,6.57,.12],[0,6.49,0]],'#e83b29')
 // Broken foremast and a sliver of its jib.
 spar(h,[3.18,2.55,0],[4.63,5.69,.14],.176,oak,.52)
 spar(h,[4.61,5.61,.14],[4.61,5.99,.21],.09,rope,.12)
 cable(h,[[4.53,5.55,.15],[5.83,4.72,.18],[7.75,4.19,0]])
 panel(h,[[4.71,5.34,.14],[5.72,4.74,.18],[7.39,4.15,.08],[5.65,4.22,.39]],ivory)
 cable(h,[[-5.91,4.49,-1.1],[-4.32,5.68,-1.23],[-2.13,9.39,0]],.038)
 // A few sealed casks, barnacle clusters and volunteer kelp.
 for(const [base,x,y,z,angle] of [[h,2.31,2.59,-.76,.17],[h,-3.11,2.81,.86,-.08],[g,1.42,.19,2.89,1.16]]){
  const keg=G(base,x,y,z)
  keg.rotation.z=angle
  cyl(keg,0,.26,0,.309,.47,'#bc632e',1.22,9)
  cyl(keg,0,.73,0,.376,.47,'#96421d',.83,9)
  for(const a of [.12,.51,.87])cyl(keg,0,a,0,a===.51?.398:.351,.077,bell,1,9)
 }
 for(const [x,y,z] of [[-5,4.46,.18],[-2.77,2.72,1.73],[.33,2.57,1.96],[4.94,3,-.99],[-.54,2.56,-1.47]]){
  for(let k=0;k<7;k++){
   const r=.083+rnd()*.111,b=x+.55*rnd(),a=z+.37*rnd()
   cyl(h,b,y+r*.45,a,r,r*1.6,'#edc9a2',.7,7)
   cyl(h,b,y+r*1.26,a,r*.47,.02,tar,1,7)
  }
  for(let k=-2;k<3;k++){
   const a=k*.155,u=.54+rnd()*.83
   spar(h,[x+.3+a,y,z],[x+.26+a*1.7,y+u*.52,z-.045],.087,'#178471',1.25,5)
   spar(h,[x+.26+a*1.7,y+u*.52,z-.045],[x+.54+a*2,y+u,z+.11],.114,'#46c78b',.09,5)
  }
 }
}

// A pressurised ocean observatory. All glass is painted opaque in bands so
// legibility and draw order survive a merged low-poly mesh.
function makeLab(g){
 const cream='#fff1c9',white='#ffffec',rim='#f4b274',shell='#f65b30',red='#bd3b28'
 const steel='#295371',ink='#122e47',bolt='#8ec7be',yellow='#ffd161',light='#fff1a5'
 function strut(o,a,b,r,c,n=8){
  const u=V(...a),v=V(...b),p=u.clone().lerp(v,.5)
  const m=cyl(o,p.x,p.y,p.z,r,u.distanceTo(v),c,1,n)
  m.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize())
  return m
 }
 function drum(y,r,height,c,t=r,lit=false){
  return cyl(g,0,y,0,r,height,c,t/r,32,lit)
 }
 function trim(o,x,y,z,r,t,c){
  return shape(o,'bathysphere-ring-'+t,()=>new T.TorusGeometry(1,t,6,20),c,x,y,z,r,r,r)
 }
 function azimuth(a){
  const part=G(g); part.rotation.y=a;return part
 }
 // Inner bearing, ballast bottles, hollow octagonal truss and landing shoes.
 drum(.96,1.08,2.02,steel)
 drum(.23,1.37,.53,red,1.29);drum(1.6,1.18,.34,ink)
 for(let i=0;i<8;i++){
  const foot=azimuth((i+.5)*pi/4)
  cyl(foot,0,.12,3.21,.55,.39,ink,.83,10)
  cyl(foot,0,.35,3.21,.39,.143,yellow,1,10)
  strut(foot,[0,.31,3.21],[0,1.93,2.41],.235,steel)
  strut(foot,[0,1.07,2.83],[0,1.93,2.41],.318,shell)
  strut(foot,[0,.56,3.1],[0,1.2,1.02],.099,bolt)
  strut(foot,[0,.76,3.01],[1.69,1.92,1.69],.083,steel)
  if(i%2===0){
   cyl(foot,0,1.09,1.77,.315,1.23,yellow)
   for(const y of [.62,1.52])cyl(foot,0,y,1.77,.34,.118,red)
  }
 }
 // Two stepped skirts, a continuous luminous band, enamel walls and roof apron.
 drum(1.78,2.31,.5,steel,3)
 drum(2.05,3.27,.18,ink);drum(2.165,3.295,.07,'#8bfff3',3.295,true)
 drum(2.28,3.25,.17,shell)
 drum(2.49,3.15,.27,rim,2.78)
 drum(3.24,2.81,1.29,cream)
 drum(3.95,2.8,.22,shell,3.03)
 drum(4.14,3.09,.18,red)
 drum(4.29,3.115,.139,shell);drum(4.54,3,.4,cream,2.46)
 drum(4.78,2.5,.14,steel)
 drum(4.9,2.35,.123,white)
 for(let i=0;i<12;i++){
  const p=azimuth(i*pi/6)
  if(i!==0&&i!==3&&i!==9){
   cyl(p,0,3.23,2.799,.596,.126,ink,1,16).rotation.x=pi/2
   trim(p,0,3.23,2.885,.518,.135,steel)
   trim(p,0,3.23,2.946,.443,.083,bolt)
   cyl(p,0,3.23,2.911,.445,.075,i%4===0?'#77fff5':'#ffcb57',1,16,true).rotation.x=pi/2
   box(p,0,3.13,2.978,.86,.06,.083,steel)
   box(p,0,3.22,2.978,.065,.829,.083,steel)
   for(let j=0;j<6;j++)box(p,.517*sin(j*pi/3),3.23+.517*cos(j*pi/3),2.96,.068,.074,.074,white)
  }
  const ridge=azimuth((i+.5)*pi/6)
  box(ridge,0,3.2,2.808,.132,1.34,.116,rim)
  box(ridge,0,2.69,2.829,.167,.225,.123,red)
  box(ridge,0,4.12,3.089,.13,.185,.09,white)
  if(i!==0){
   box(p,0,2.759,3.16,.055,.87,.055,yellow)
   strut(p,[0,3.18,3.16],[1.58,3.18,2.735],.044,cream)
   strut(p,[0,2.8,3.16],[1.58,2.8,2.735],.033,cream)
  }
 }
 // Entrance hatch with a six-spoke dogging wheel.
 const hatch=G(g,0,3.15,2.83)
 cyl(hatch,0,0,.024,.876,.35,steel,1,20).rotation.x=pi/2
 trim(hatch,0,0,.189,.797,.145,ink)
 trim(hatch,0,0,.214,.723,.088,yellow)
 cyl(hatch,0,0,.18,.664,.22,shell,1,20).rotation.x=pi/2
 trim(hatch,0,0,.393,.373,.139,cream)
 for(let j=0;j<6;j++){
  const a=j*pi/3
  strut(hatch,[0,0,.384],[.356*cos(a),.356*sin(a),.384],.032,white)
  box(hatch,.79*cos(a),.79*sin(a),.311,.09,.09,.075,bolt)
 }
 cyl(hatch,0,0,.384,.152,.169,steel,1,9).rotation.x=pi/2
 box(g,0,2.317,3.355,2.19,.161,1.25,steel)
 for(let j=0;j<8;j++)box(g,j*.245-.857,2.407,3.525,.187,.037,.807,j%2?ink:bolt)
 for(const s of [-1,1]){
  box(g,s*.915,3.88,2.872,.29,.33,.31,ink)
  box(g,s*.915,3.88,3.055,.209,.224,.08,light,true)
  box(g,s*.396,1.161,3.966,.081,2.25,.081,steel)
  for(let j=0;j<2;j++)box(g,s*.396,2.635+j*.19,3.966,.084,.195,.084,yellow)
  const tank=azimuth(s*pi/2)
  for(let j=-1;j<=1;j+=2){
   const x=j*.416
   cyl(tank,x,3.32,2.91,.369,1.81,shell)
   for(const y of [2.59,3.16,3.97])cyl(tank,x,y,2.91,.387,.134,cream)
   cyl(tank,x,4.28,2.91,.335,.27,steel,.52)
   cyl(tank,x,4.48,2.91,.126,.19,yellow)
  }
 }
 for(let j=0;j<6;j++)box(g,0,j*.32+.28,3.976,.83,.076,.093,yellow)
 // The viewing dome catches a blue-to-cyan gradient and two offset reflected bars.
 for(let i=0;i<6;i++){
  const y=i*.291
  const r=f=>2.206*Math.sqrt(1-(f/1.76)**2)
  drum(4.96+y+.1455,r(y),.291,['#133956','#0f5879','#087a99','#219daf','#59c8bf','#abf0d1'][i],r(y+.291))
 }
 const domePoint=(a,f)=>[2.234*cos(f)*sin(a),4.96+1.789*sin(f),2.234*cos(f)*cos(a)]
 for(let i=0;i<8;i++){
  const a=(i+.5)*pi/4
  for(let j=0;j<8;j++)strut(g,domePoint(a,j*pi/16),domePoint(a,(j+1)*pi/16),.06,cream)
 }
 for(let i=0;i<2;i++){
  for(let j=0;j<4;j++){
   const p=(f)=>domePoint(-.24+i*.12+f*.148,.51+i*.115+f*(.43-i*.13))
   strut(g,p(j/4),p((j+1)/4),i?.038:.061,'#d5ffef')
  }
 }
 drum(6.664,.739,.17,cream,.558)
 drum(6.786,.551,.13,red)
 drum(6.95,.34,.22,steel)
 cyl(g,0,7.47,0,.111,.91,cream)
 cyl(g,0,7.79,0,.208,.128,steel)
 cyl(g,0,7.972,0,.139,.268,'#ff6832',1,9,true)
 // Off-centre dish and mast, with stays and focus probe.
 const aerial=G(g,-2,4.58,-1.3)
 cyl(aerial,0,1.32,0,.127,2.86,steel)
 for(let j=0;j<6;j++)cyl(aerial,0,.61+j*.34,0,.145,.245,j%2?shell:white)
 strut(aerial,[0,1.73,0],[.82,0,0],.062,bolt)
 const dish=G(aerial,0,2.72,0)
 dish.rotation.z=.71;dish.rotation.x=.54
 cyl(dish,0,.15,0,.258,.335,shell,3.397,22)
 cyl(dish,0,.351,0,.883,.16,cream,1.153,22)
 cyl(dish,0,.454,0,.907,.04,bolt,1,22)
 for(let i=0;i<3;i++){
  const a=i*2*pi/3
  strut(dish,[.741*sin(a),.478,.741*cos(a)],[0,1.14,0],.038,steel)
 }
 cyl(dish,0,1.16,0,.152,.26,red)
}
// A pocket research submersible. Hull station values increase towards the screw.
function makeSub(parent){
 const root=G(parent),hull=G(root),head=G(root,.035,.09,-1.308),screw=G(root,0,0,2.216)
 const gold='#ffb517',sunny='#ffd445',ochre='#bd5216',paint='#f04d2f',milk='#fff0ba',iron='#25314b',rim='#426283',copper='#ee8b39',black='#151a33',ice='#66ffff'
 const buckets=new Map(),eyes=[]
 // Store solids as vertex-coloured batches, keeping only the articulated assemblies separate.
 function part(g,geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,lit=false){
  const obj=new T.Mesh(geo,null)
  obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz)
  if(!buckets.has(g))buckets.set(g,[[],[]])
  buckets.get(g)[+lit].push([obj,new T.Color(c)])
  return obj
 }
 function seal(g,items,lit){
  if(!items.length)return
  const pos=[],norm=[],tint=[],ids=[]
  for(const [m,c] of items){
   m.updateMatrix()
   const a=m.geometry;a.applyMatrix4(m.matrix)
   const p=a.attributes.position,n=a.attributes.normal,base=pos.length/3
   for(let i=0;i<p.count;i++){
    pos.push(p.getX(i),p.getY(i),p.getZ(i));norm.push(n.getX(i),n.getY(i),n.getZ(i));tint.push(c.r,c.g,c.b)
   }
   if(a.index)for(let j=0;j<a.index.count;j++)ids.push(a.index.getX(j)+base)
   else for(let j=0;j<p.count;j++)ids.push(j+base)
   a.dispose()
  }
  const mesh=new T.BufferGeometry()
  for(const [k,v] of [['position',pos],['normal',norm],['color',tint]])mesh.setAttribute(k,new T.Float32BufferAttribute(v,3))
  mesh.setIndex(ids)
  const material=lit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.035,emissive:0x0a0609})
  const m=new T.Mesh(mesh,material)
  m.castShadow=m.receiveShadow=!lit;g.add(m)
 }
 function orb(g,c,x,y,z,w,h,d,lit=false){
  const n=w>.34?24:w>.085?14:8
  const m=part(g,new T.SphereGeometry(1,n,n/2+1),c,x,y,z,0,0,0,lit)
  m.scale.set(w,h,d);return m.rotation
 }
 function disk(g,c,x,y,z,r,h,axis='z',lit=false){
  return part(g,new T.CylinderGeometry(r,r,h,r>.24?32:14),c,x,y,z,axis==='z'?pi/2:0,0,axis==='x'?pi/2:0,lit)
 }
 function ring(g,c,x,y,z,r,t,axis='z',lit=false){
  return part(g,new T.TorusGeometry(r,t,7,r>.55?40:24),c,x,y,z,axis==='y'?pi/2:0,axis==='x'?pi/2:0,0,lit)
 }
 function hose(g,c,r,points,lit=false){
  const path=new T.CatmullRomCurve3(points.map(point=>V(...point)))
  return part(g,new T.TubeGeometry(path,points.length*3,r,7,false),c,0,0,0,0,0,0,lit)
 }
 function shell(c,rz){
  const lathe=new T.LatheGeometry(rz.map(([r,z])=>new T.Vector2(r,z)),40)
  part(hull,lathe,c,0,0,0,pi/2).scale.z=.93
 }
 // Turned enamel shell, raised bands, rear bearing housing.
 shell(gold,[[.89,-1.085],[1,-1.045],[1.075,-.91],[1.115,-.68],[1.13,-.43],[1.12,.12],[1.085,.5],[1.035,.76],[.94,1.05],[.77,1.37],[.59,1.54],[.41,1.64],[0,1.65]])
 shell(milk,[[1.102,.46],[1.08,.59],[1.052,.765],[1.035,.8]])
 shell(paint,[[1.043,.79],[.996,.94],[.966,1.035]])
 shell(ochre,[[.848,1.25],[.81,1.32]])
 shell(iron,[[.664,1.49],[.65,1.60],[.46,1.78],[.42,1.92],[.16,2.07],[0,2.07]])
 for(const [z,r,c,t] of [[-.95,1.049,ochre,.043],[-1.02,1.012,sunny,.05],[.45,1.097,ochre,.016],[1.47,.68,copper,.045],[1.69,.545,rim,.048]]){
  ring(hull,c,0,0,z,r,t).scale.y=.932
 }
 // Forward observation dome and rubber gasket.
 disk(hull,iron,0,0,-1.062,.919,.164)
 disk(hull,'#275573',0,0,-1.146,.87,.018)
 ring(hull,'#31a3ab',0,0,-1.162,.793,.025)
 ring(hull,black,0,0,-1.122,.918,.059)
 ring(hull,copper,0,0,-1.165,.962,.037)
 for(let i=0;i<16;i++){
  const a=i*pi/8;orb(hull,milk,.954*sin(a),.954*cos(a),-1.2,.027,.027,.014)
 }
 const bubble=new T.SphereGeometry(.902,40,20,0,pi*2,0,pi/2)
 bubble.rotateX(-pi/2)
 const cover=new T.Mesh(bubble,new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec3 N; varying vec3 P; void main(){vec4 v=modelViewMatrix*vec4(position,1.); P=v.xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*v;}',
  fragmentShader:'varying vec3 N; varying vec3 P; void main(){vec3 n=normalize(N); float f=pow(1.-max(0.,dot(n,normalize(-P))),2.5);float ref=smoothstep(.69,1.,n.y);gl_FragColor=vec4(.35+ref*.51,.91,1.,.045+f*.58+ref*.31);}'
 }))
 cover.position.z=-1.143;cover.renderOrder=2;root.add(cover)
 for(const [a,b,x,r] of [[.19,.88,.83,.036],[.44,.96,.65,.017],[2.8,3.18,.84,.011]]){
  const pts=Array.from({length:8},(_,i)=>{const t=a+(b-a)*i/7;return [x*sin(t),x*cos(t),-1.143-Math.sqrt(.91*.91-x*x)]})
  hose(hull,'#e3ffff',r,pts,true)
 }
 // Pip, the ginger tabby. The headset cups ride with the head and the paws stay on the yoke.
 const fur='#fc9d45',stripe='#bd5129',chin='#fff4ce',ink='#311c33'
 orb(hull,'#166788',0,-.393,-1.33,.45,.39,.32)
 orb(hull,paint,.01,-.254,-1.45,.419,.14,.356)
 orb(hull,copper,0,-.3,-1.796,.074,.073,.035)
 orb(head,fur,0,0,0,.565,.472,.424)
 orb(head,chin,0,-.157,-.097,.514,.311,.339)
 for(const s of [-1,1]){
  // Sculpted triangular ears, with inset pink lining.
  const prism=(r,h,d,c,x,y,z)=>{
   const f=new T.Shape()
   f.moveTo(-r,0);f.lineTo(s*r*.63,h);f.lineTo(r,0);f.closePath()
   part(head,new T.ExtrudeGeometry(f,{depth:d,bevelSegments:3,bevelSize:.031,bevelThickness:.026}),c,x,y,z,0,-s*.17,0)
  }
  prism(.183,.348,.204,fur,s*.338,.268,-.105)
  prism(.092,.202,.017,'#f06a5a',s*.362,.333,-.141)
  for(let i=0;i<2;i++)orb(head,stripe,s*.49,.186-i*.102,-.101,.062,.034,.096)
  const eye=G(head,s*.228,.024,-.398)
  eyes.push(eye)
  orb(eye,ink,0,0,0,.071,.097,.054)
  orb(eye,'#fff9e7',.014,.036,-.049,.023,.026,.011,true)
  orb(eye,'#ffb27e',-.019,-.041,-.05,.012,.009,.008,true)
  orb(head,'#f78671',s*.335,-.113,-.351,.088,.039,.018).y=-s*.28
  orb(head,chin,s*.074,-.134,-.406,.112,.076,.053)
  hose(head,ink,.011,[[0,-.127,-.459],[s*.062,-.171,-.461],[s*.108,-.144,-.459]])
  for(let i=0;i<2;i++)hose(head,ink,.009,[[s*.399,-.123-.063*i,-.312],[s*.483,-.119-.075*i,-.3],[s*.614,-.088-.132*i,-.277]])
  disk(head,iron,s*.545,-.007,.019,.186,.118,'x')
  disk(head,paint,s*.61,-.007,.019,.15,.043,'x')
  disk(head,milk,s*.637,-.007,.019,.09,.024,'x')
  orb(hull,iron,s*.276,-.391,-1.64,.049,.188,.043)
  orb(hull,chin,s*.283,-.359,-1.664,.117,.097,.106)
  for(const side of [-1,1])orb(hull,'#ffc080',s*.283+.043*side,-.366,-1.759,.012,.044,.009)
 }
 for(let i=-1;i<=1;i++)orb(head,stripe,i*.118,.338,-.265,.04,.102-.021*abs(i),.034).x=.68
 orb(head,ink,0,-.09,-.451,.059,.04,.029)
 // A tiny sailor's cap, cocked to port.
 const cap=G(head,.013,.428,.015);cap.rotation.set(-.14,.03,.127)
 disk(cap,iron,0,0,0,.228,.122,'y')
 orb(cap,milk,0,.078,0,.309,.147,.275)
 orb(cap,iron,0,.006,-.172,.227,.031,.175)
 orb(cap,gold,0,.023,-.235,.044,.044,.019)
 // Side observation ports, paired lamps, tanks and landing skids.
 const planes=[]
 for(const s of [-1,1]){
  disk(hull,iron,s*1.094,.075,-.30,.358,.154,'x')
  ring(hull,ochre,s*1.176,.075,-.30,.3,.049,'x')
  disk(hull,'#174769',s*1.185,.075,-.30,.273,.032,'x')
  orb(hull,'#2c93a0',s*1.203,.075,-.30,.059,.236,.236)
  orb(hull,'#9afffa',s*1.245,.176,-.386,.021,.045,.079,true).x=-.68
  for(let i=0;i<8;i++)orb(hull,milk,s*1.227,.075+.302*sin(i*pi/4),-.3+.302*cos(i*pi/4),.012,.021,.021)
  const x=s*.81
  orb(hull,iron,x,-.514,-.925,.279,.256,.385)
  disk(hull,paint,x,-.51,-1.186,.24,.158)
  ring(hull,sunny,x,-.51,-1.268,.188,.042)
  orb(hull,'#fffbc1',x,-.51,-1.285,.169,.169,.057,true)
  glow(root,x,-.51,-1.371,1.08,'#ffcc4b',.64)
  const sx=s*.641
  hose(hull,iron,.077,[[sx,-.885,-1.258],[sx,-1.074,-1.111],[sx,-1.132,-.713],[sx,-1.132,.799],[sx,-1.044,1.152]])
  for(const z of [-.689,.563]){
   disk(hull,ochre,sx,-.914,z,.076,.391,'y')
   disk(hull,milk,sx,-1.072,z,.079,.07,'y')
  }
  const edge=s*.898
  orb(hull,paint,edge,-.34,.462,.329,.286,.954)
  for(const z of [.073,.892])ring(hull,milk,edge,-.34,z,.293,.039)
  disk(hull,iron,edge,-.34,1.307,.179,.142)
  ring(hull,sunny,edge,-.34,1.383,.156,.034)
  disk(hull,'#ffc25e',edge,-.34,1.39,.117,.031,'z',true)
  const fin=G(root,s*1.055,-.15,.628);planes.push(fin)
  const blade=new T.Shape()
  blade.moveTo(0,-.235);blade.bezierCurveTo(.49,-.2,.875,.277,.847,.542)
  blade.quadraticCurveTo(.8,.68,.484,.489);blade.lineTo(0,.29);blade.closePath()
  part(fin,new T.ExtrudeGeometry(blade,{depth:.078,bevelSize:.036,bevelThickness:.024,bevelSegments:2,curveSegments:6}),gold,0,0,0,pi/2)
  // Flipped fin is mirrored after sealing to retain outward normals.
  fin.scale.x=s
  orb(fin,paint,.729,-.04,.438,.105,.084,.168).y=-.65
  orb(fin,milk,.55,-.04,.265,.038,.079,.208).y=-.62
  // Guard rails and a flexible air hose on each shoulder.
  hose(hull,iron,.031,[[s*.654,.756,-.595],[s*.729,.926,-.51],[s*.729,.925,.299],[s*.659,.774,.442]])
  hose(hull,rim,.047,[[s*.516,.591,1.033],[s*.481,.64,1.354],[s*.326,.316,1.696],[s*.342,.222,1.936]])
  for(let k=0;k<3;k++){
   const z=.152*k-.09
   orb(hull,iron,s*.822,.724,z,.028,.128,.04).z=s*.8
  }
 }
 // Roof hatch, bent periscope and two-colour antenna.
 disk(hull,ochre,0,.986,-.071,.433,.144,'y')
 disk(hull,sunny,0,1.07,-.071,.358,.128,'y')
 ring(hull,milk,0,1.131,-.071,.298,.031,'y')
 hose(hull,iron,.096,[[0,1.078,-.047],[0,1.4,-.047],[0,1.541,-.105],[0,1.585,-.294]])
 disk(hull,paint,0,1.585,-.312,.174,.266)
 ring(hull,milk,0,1.585,-.439,.142,.034)
 disk(hull,iron,0,1.585,-.458,.114,.038)
 orb(hull,ice,0,1.585,-.478,.076,.075,.031,true)
 disk(hull,copper,0,1.213,-.047,.132,.161,'y')
 disk(hull,iron,-.365,.929,.708,.103,.183,'y')
 hose(hull,iron,.021,[[-.365,.997,.708],[-.365,1.278,.818],[-.365,1.544,.961]])
 orb(hull,paint,-.365,1.544,.961,.073,.073,.073)
 // Ducted, curved four-blade screw with a lit inner rim.
 for(const s of [-1,1]){
  hose(hull,iron,.063,[[.3*s,0,1.79],[.622*s,0,1.929],[.658*s,0,2.221]])
  orb(hull,paint,0,s*.716,1.402,.096,.411,.414).x=s*.311
  orb(hull,milk,0,s*.746,1.373,.105,.398,.064).x=s*.311
 }
 for(const [r,t,z,c] of [[.62,.082,2.144,iron],[.61,.065,2.272,paint],[.61,.039,2.34,milk]])ring(hull,c,0,0,z,r,t)
 ring(hull,ice,0,0,2.257,.538,.021,'z',true)
 disk(hull,iron,0,0,2.098,.156,.41)
 for(let i=0;i<4;i++){
  const a=pi*i/2
  const blade=orb(screw,sunny,.299*cos(a),.299*sin(a),0,.258,.112,.058)
  blade.order='ZXY';blade.z=a+.34;blade.x=.54
 }
 orb(screw,paint,0,0,.113,.174,.174,.214)
 orb(screw,milk,0,0,.302,.076,.076,.043)
 for(const [group,sets] of buckets)sets.forEach((pieces,i)=>seal(group,pieces,!!i))
 buckets.clear()
 function animate(t,dt,speed,turn,vertical,low){
  const k=low?0:1
  screw.rotation.z-=dt*(speed*1.36+(low?0:.81))
  head.rotation.y=-.37+k*(.084*sin(t*.77)+turn*.102)
  head.rotation.x=.126+k*(.046*sin(t*1.75)+vertical*.012)
  head.rotation.z=k*.039*cos(t*1.44)
  const blink=low?1:1-.94*Math.pow(Math.max(0,cos(t*1.349+2.11)),480)
  for(const e of eyes)e.scale.y=blink
  for(const f of planes)f.rotation.x=k*(vertical*.047+f.scale.x*turn*.14)
 }
 animate(1,0,0,0,0,false)
 return {root,animate}
}
// Indexed skins with separate joint transforms for the schooling fish.
function reefSkin(){
 const p=[],c=[],ix=[],palette=new Map()
 function add(x,y,z,tint){
  const k=p.length/3
  p.push(x,y,z)
  if(!palette.has(tint))palette.set(tint,new T.Color(tint))
  const color=palette.get(tint)
  c.push(color.r,color.g,color.b)
  return k
 }
 function grid(columns,rows,sample,closed=true){
  const start=p.length/3
  for(let i=0;i<=columns;i++){
   for(let j=0;j<rows;j++){
    sample(i,j)
    if(i===0||(!closed&&j===rows-1))continue
    const a=start+rows*(i-1)+j,b=start+rows*(i-1)+(j+1)%rows
    ix.push(a,b,b+rows,a,b+rows,a+rows)
   }
  }
 }
 function puff(x,y,z,w,h,d,color,n=8,k=4){
  grid(k,n,(i,j)=>{
   const u=pi*i/k,v=pi*2*j/n
   add(x+w*sin(u)*cos(v),y+h*sin(u)*sin(v),z-d*cos(u),color)
  })
 }
 function fin(path,color,base=color){
  const ids=path.map(([x,y,z],i)=>add(x,y,z,i<2?base:color))
  for(let i=2;i<ids.length;i++)ix.push(ids[0],ids[i-1],ids[i])
 }
 function finish(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geo.setIndex(ix);geo.computeVertexNormals()
  return geo
 }
 return {add,grid,puff,fin,finish}
}
function makeManta(parent){
 const root=G(parent),body=reefSkin(),{grid,add,puff,fin}=body
 const ink='#132b58',indigo='#224a90',blue='#1974b8',sky='#68deed',pale='#d3fcf3',lip='#69bfdd'
 // Front to back surface of a swept wing. Convex shoulders, a narrow trailing edge.
 function at(x,f,under=false){
  const q=abs(x)/5,front=-1.91+.93*q+1.53*q*q-.24*Math.exp(-((q-.2)**2)/.009)
  const back=2.1-2.97*q+1.55*q*q
  const z=front+(back-front)*f
  const height=(.066+.168*(1-q)+.474*Math.exp(-q*q/.055))*(1-.95*q**8)
  const y=.192*q*q-.059*f+.107*sin(pi*f)*(1-q)+(under?-.63:1)*height*Math.sqrt(Math.max(0,4*f*(1-f)))*(1.18-.55*f)
  return [x,y,z]
 }
 grid(52,32,(i,j)=>{
  const x=10*(i/52-.5),f=(1-cos(j*pi/16))/2,u=abs(x)/5
  const color=j>16?(j>28?lip:pale):j===0?sky:j===1?lip:j===16?ink:
    f>.76?indigo:u>.92?blue:u<.25?indigo:u<.62?blue:indigo
  add(...at(x,f,j>16),color)
 })
 // Spots are actual patches on the skin. They bend with exactly the same wave.
 function spot(x,f,r,c){
  const center=at(x,f)
  const [,,end]=at(x,1),[,,start]=at(x,0)
  const path=[]
  for(let j=0;j<9;j++){
   const p=at(x+r*cos(2*pi*j/9),f+r*sin(-2*pi*j/9)/(end-start))
   p[1]+=.015
   path.push(p)
  }
  fin(path,c)
 }
 for(const s of [-1,1]){
  for(const [x,f,r] of [[.37,.18,.073],[.58,.24,.11],[.7,.31,.071],[.95,.58,.078],[.95,.67,.061],[.66,.56,.11],[.62,.645,.06],[.42,.606,.045],[1.38,.25,.1],[1.63,.22,.06],[1.95,.19,.08],[2.3,.178,.11],[2.75,.16,.078],[3.03,.17,.06],[3.32,.15,.047],[3.63,.143,.033],[1.39,.63,.04],[1.64,.571,.071],[1.93,.544,.092],[2.245,.559,.059],[2.65,.52,.04],[2.91,.481,.068],[3.3,.46,.04],[3.65,.43,.063],[4.025,.4,.042]]){
   spot(s*x,f,r,r>.075?pale:sky)
  }
  // Pale slashes near the shoulders.
  grid(12,2,(i,j)=>{
   const u=i/12,x=s*(.72+1.1*u),f=.417-.257*u+.069*j*sin(pi*u)
   const q=at(x,f);q[1]+=.012
   add(...q,j?pale:sky)
  },false)
  // Rolled cephalic lobes, with pale lining and swept tips.
  grid(12,14,(i,j)=>{
   const u=1-i/12,a=2*pi*j/14,r=.32-.226*u
   const x=.875-.287*u-.177*sin(pi*u)
   add(s*(x+r*cos(a)),.066-.27*sin(pi*u)+.045*u+r*.7*sin(a),-1.495-u*1.48,j>6?lip:j<2?sky:blue)
  })
  puff(s*.59,.106,-2.975,.094,.067,.031,ink)
  puff(s*1.128,.16,-1.564,.25,.185,.31,indigo,12,6)
  puff(s*1.248,.19,-1.71,.153,.147,.163,'#ffe58d')
  puff(s*1.292,.212,-1.765,.122,.113,.135,'#0e2344')
  puff(s*1.317,.265,-1.861,.038,.036,.034,'#f9fff0')
  for(let k=0;k<5;k++){
   const f=.248+k*.06
   grid(6,2,(i,j)=>{
    const q=at(s*(.23+.66*i/6),f+.034*sin(i*pi/6)+.017*j,true)
    q[1]-=.013
    add(...q,lip)
   },false)
  }
 }
 puff(0,-.068,-1.883,.638,.108,.097,ink,20)
 puff(0,-.132,-1.924,.579,.039,.091,pale,20)
 fin([[0,.07,1.149],[0,.0,2.247],[0,.555,2.074],[0,.7,1.94],[0,.364,1.594]],blue,ink)
 grid(32,8,(i,j)=>{
  const a=j*pi/4,u=i/32,r=.112*(1-u)+.013
  add(r*cos(a),.017+r*sin(a),1.729+4.58*u,i>28?sky:i%5===0?blue:ink)
 })
 const geo=body.finish(),mesh=new T.Mesh(geo,rockMat)
 mesh.castShadow=true;mesh.receiveShadow=true
 root.add(mesh)
 const attr=geo.attributes.position,rest=attr.array.slice(),out=attr.array
 attr.setUsage(T.DynamicDrawUsage)
 geo.boundingSphere=new T.Sphere(V(0,0,1.31),7.2)
 // A traveling curvature wave. Tips lag the shoulders, tails follow the stroke.
 function animate(t){
  const wave=t*2.06
  for(let i=0;i<rest.length;i+=3){
   const x=rest[i],y=rest[i+1],z=rest[i+2],q=abs(x)*.2,r=Math.max(0,z-1.94)
   const stroke=sin(wave-q*1.83-.292*z),bend=q*q*stroke
   out[i]=x*(1-.154*bend*bend)+.124*r*sin(t*1.49-r*.99)
   out[i+1]=y+2.20*bend+.085*r*sin(wave-r*.83)+.11*cos(wave-.255*z)
   out[i+2]=z+.129*bend
  }
  attr.needsUpdate=true;geo.computeVertexNormals()
 }
 return {root,animate}
}
const reefFishCache=[]
function makeFish(parent,style=0){
 if(!reefFishCache[style]){
  const body=reefSkin(),tail=reefSkin()
  const clown=style===0,angel=style===1
  const dark='#1d2452',white='#fffad5',base=clown?'#ff7424':angel?'#ffcf19':'#41e7cf'
  const edge=clown?'#ff4c22':angel?'#fff15a':'#327dc6'
  const h=clown?.177:angel?.265:.133,w=angel?.095:.122
  const bands=clown?[-.445,-.409,-.323,-.254,-.232,-.175,-.15,-.013,.01,.103,.128,.216,.238,.306]:
                    [-.437,-.387,-.31,-.263,-.211,-.128,-.036,.036,.142,.231,.306]
  const paints=clown?[base,base,dark,white,white,dark,base,dark,white,white,dark,base,base,base]:
                  angel?[base,edge,dark,dark,base,base,base,edge,base,base,base]:
                    [edge,edge,base,base,dark,base,base,base,edge,white,edge]
  body.grid(bands.length-1,10,(i,j)=>{
   const u=(bands[i]+.45)/.76,a=2*pi*j/10
   const rad=(.16+.92*Math.sqrt(Math.max(0,sin(pi*u))))*(1-.68*u*u)*(angel?1.085:1)
   const z=bands[i]+.041*sin(a)*sin(pi*u)
   body.add(w*rad*cos(a),h*rad*sin(a),z,(!clown&&sin(a)<-.7)?white:(!clown&&!angel&&j===0)?white:paints[i])
  })
  body.puff(0,0,-.418,.056,.043,.049,base,6,3)
  for(const s of [-1,1]){
   const x=angel?.084:.103
   body.puff(x*s,.047,-.318,.023,.048,.046,dark,6,3)
   body.puff((x+.015)*s,.064,-.337,.011,.012,.011,white,4,2)
   body.fin([[s*w*.9,0,-.214],[s*w*.97,-.059,-.127],[s*.221,-.098,.027],[s*.199,-.06,.034]],edge,base)
   body.fin([[0,h*.88*s,-.157],[0,h*.48*s,.168],[0,h*(angel?1.82:1.31)*s,angel?.243:.031],[0,h*1.26*s,-.042]],clown?dark:edge,base)
   if(angel)body.fin([[0,-.157,-.162],[0,-.174,-.092],[s*.057,-.372,.229]],white,base)
  }
  const length=angel?.206:.244
  for(const s of [-1,1]){
   const l=clown?.106:angel?.128:.159
   const coords=[[0,0,-.03],[0,.045*s,0],[0,l*s,length*.73],[0,l*s,length],[0,(clown?.039:0)*s,clown?length:length*.54]]
   tail.fin(coords,clown?dark:edge,base)
   tail.fin([[.001,.013*s,.02],[.001,l*s*.78,length*.74],[.001,l*s*.77,length*.85],[.001,.012*s,length*.57]],base,base)
  }
  reefFishCache[style]=[body.finish(),tail.finish()]
 }
 const root=G(parent),a=new T.Mesh(reefFishCache[style][0],rockMat),b=new T.Mesh(reefFishCache[style][1],rockMat)
 b.position.z=.286
 root.add(a,b)
 const animate=t=>{
  const wave=t*(9.5+style*.65)
  a.rotation.y=.079*sin(wave)
  b.rotation.y=.526*sin(wave-.93)
  b.position.x=.286*sin(a.rotation.y)
 }
 return {root,animate}
}
const reefs=[],obstacles=[],bells=[],jellies=[],shoals=[]
for(let i=0;i<8;i++){
 const obj=new T.Group();makeReef(obj,i+19,i%4);bake(obj);reefs.push(obj.children.find(o=>o.isMesh))
}
function outcrop(g,x,z,scale,kind,rx=0,y=floorAt(x,z)-.12){
 const item=reefs[kind%8].clone()
 item.position.set(x,y,z);item.rotation.y=rx;item.scale.setScalar(scale)
 g.add(item)
}
function solid(x,z,r,y1,y2){obstacles.push({x,z,r,y1,y2})}
const little=G(harbor)
function star(g,x,y,z,r,color){
 const core=G(g,x,y,z);core.rotation.y=span(-3,3)
 for(let i=0;i<5;i++){
  const a=i*pi*.4,v=G(core);v.rotation.y=a
  shard(v,0,0,.34*r,.25*r,.135*r,.56*r,color).rotation.x=.13
  for(let j=0;j<3;j++)ball(v,0,.124*r,(.2+j*.18)*r,.041*r,.04*r,.042*r,'#ffe297')
 }
}
function shell(g,x,y,z,s){
 const o=G(g,x,y,z);o.rotation.y=span(0,6)
 for(let i=-4;i<=4;i++){
  const p=G(o);p.rotation.y=i*.22
  ball(p,0,.02,s*.47,s*.143,s*(.19-abs(i)*.024),s*.47,i%2?'#f79577':'#ffe5b6').rotation.x=-.09
 }
}
for(let i=0;i<117;i++){
 const a=span(0,6.284),r=span(.65,5.41),x=r*sin(a),z=21+r*cos(a),l=span(.026,.16)
 shard(little,x,floorAt(x,z)+.019,z,l,l*.48,l*1.32,pick(['#ffe3b1','#ec905d','#f4b771','#a47872','#eceac9'])).rotation.y=a
}
for(const [x,z,s] of [[2.7,19.45,.57],[3.67,21,.23],[.68,17.12,.44],[-1.51,21.57,.32],[1.84,23.56,.35]])star(little,x,.04,z,s,'#ff603d')
for(const [x,z,s] of [[2,17.9,.77],[-.72,18.35,.48],[3.23,20.3,.44],[3.9,22.3,.56],[.3,23.9,.67]])shell(little,x,.05,z,s)
bake(little)
for(const [x,z,s,i,yaw] of [[.6,24.9,1.12,1,2.23],[-2.5,24.23,1.64,0,2.45],[-4,21.98,1.06,2,2.04],[-3.68,19.56,.77,4,1.9],[2.9,23.72,.73,3,2.5],[4.7,22.4,.49,2,2.72],[1.72,16.75,.34,1,1.23]]){
 outcrop(harbor,x,z,s,i,yaw,-.1);blot(harbor,x,z,4.8*s,3.9*s,.66,.065)
}
const shore=G(far),scenery=G(far)
for(let k=0;k<57;k++){
 const a=k*2*pi/57,x=48*sin(a),z=48*cos(a),h=span(4,22)
 const hue=pick(['#366496','#397698','#3e89a4','#1d5488','#285678'])
 cyl(shore,x,h*.5-2,z,span(3.8,7.4),h,hue,span(.54,.92),7).rotation.x=span(-.15,.15)
 shard(shore,x,h-2,z,4.6,1.78,4.16,'#458e93')
}
const avoid=(x,z)=>(abs(x)<4.3&&z<31&&z>-12)||sys.places.some(p=>dist(p.x-x,p.z-z)<7.8||dist(p.x-x,p.landZ-z)<5.4||abs(p.x-x)<4&&z>p.z&&z<p.landZ)
for(let k=0;k<136;k++){
 const a=span(-pi,pi),r=Math.sqrt(rand())*44,x=r*sin(a),z=r*cos(a)
 if(avoid(x,z)||dist(x,z-21)<11||dist(x,z+1)<8)continue
 const big=k%3===0,s=big?span(1.19,1.68):span(.44,1.15),h=floorAt(x,z),y=big?span(1.6,4.5):0
 if(big){
  const o=G(shore,x,h-.11,z);o.rotation.y=span(-pi,pi)
  for(let j=0;j<3;j++){
   const rv=1-j*.15
   shard(o,.19*j,y*(.18+j*.27),.2,rv*3.3,y*.56,rv*2.86,pick(['#315387','#486491','#364d82','#3887a3'])).rotation.y=span(-.32,.32)
  }
  solid(x,z,2.05,-5,y+h+.72)
 }
 outcrop(scenery,x,z,s,k%8,span(-pi,pi),h+y-.08)
}
for(let i=0;i<880;i++){
 const x=span(-40,40),z=span(-40,40),s=span(.06,.63)
 if(avoid(x,z))continue
 shard(shore,x,floorAt(x,z),z,s,.7*s,s*1.24,pick(['#489fa5','#ffba8a','#d79578','#4d88ac','#c68780'])).rotation.y=x
}
for(let j=0;j<92;j++){
 const x=span(-41,41),z=span(-41,41)
 if(avoid(x,z))continue
 const h=span(.5,2.3)
 for(let k=0;k<12;k++){
  const px=x+span(-1,1),pz=z+span(-1,1),b=h*span(.36,1)
  const v=shard(shore,px,floorAt(px,pz)+b*.36,pz,.16,b*.69,.07,pick(['#0a936e','#27bd94','#57d393','#99e667']))
  v.rotation.set(span(-.4,.4),k*.61,span(-.48,.48))
 }
}
bake(shore)
const portal=G(far,0,0,-1)
for(let side of [-1,1]){
 for(let j=0;j<4;j++){
  const h=1.21-j*.05
  const rock=shard(portal,side*(4.92+.09*j),j*1.23,-.08*j,1.62*h,1.69,1.92*h,pick(['#538591','#466c8e','#528b9a']))
  rock.rotation.y=j*.7
 }
 solid(side*5.08,-1,1.53,-5,5.55)
}
for(let i=0;i<15;i++){
 const a=(i+.5)*pi/15,x=5*cos(a),y=3.65+4.76*sin(a)
 const v=G(portal,x,y,0);v.rotation.z=a-pi*.5
 const col=pick(['#70bdb9','#62a8ae','#70a2b7','#4e86a1'])
 const o=cyl(v,0,0,0,1.3,1.95,col,1.39,6);o.scale.z*=1.31;o.scale.x*=.47
 box(v,0,.02,1.45,1,.48,.15,'#e49854')
 box(v,0,.04,1.56,.22,.22,.12,'#9cfff6',true).rotation.z=pi*.25
 if(i>0&&i<14)solid(x,-1,.82,y-.94,y+1.05)
}
for(let k=0;k<2;k++){
 const ring=shape(portal,'arch'+k,()=>new T.TorusGeometry(4.05+k*.19,.049,6,44,pi),k?'#fcba55':'#85ffef',0,3.58,1.15,1,1,.97,k===0)
 for(let i of [-1,1])cyl(portal,i*(4.05+k*.19),1.78,1.15,.053,3.6,k?'#ffb754':'#7bfff0',1,8,k===0)
}
for(let j=-4;j<=4;j++){
 const v=G(portal,0,8.5,.5);v.rotation.z=j*.253
 ball(v,0,1.04,0,.4,1.33,.32,j%2?'#ff8f72':'#ffbe85')
}
ball(portal,0,8.86,1.65,.82,.82,.82,'#fff4bd',true)
bake(portal)
const eye=glow(portal,0,8.89,2.1,6.8,'#ff9761',.71)
for(let i of [-1,1]){
 outcrop(scenery,i*5.6,1,1.48,i<0?0:5,0)
 outcrop(scenery,i*4.63,-1.18,1.23,i<0?1:0,.2,5.7)
 outcrop(scenery,i*6.7,7.5,1.64,i<0?5:4,0)
 outcrop(scenery,i*7.8,14.5,1.38,i<0?0:2,.3)
 outcrop(scenery,i*4.18,12.6,.73,i<0?7:5,0)
}
const sunken=G(far,-23,-.3,-16);makeWreck(sunken);bake(sunken)
for(let i=-2;i<=2;i++)solid(-23+i*2.5,-16,2.18,-5,3.65)
solid(-24.2,-16,.5,2,9.36)
const lab=G(far,23,-.34,-10);makeLab(lab);bake(lab);solid(23,-10,3.7,-5,6.55);solid(23,-10,1,6.4,8.7)
const beacon=glow(lab,0,8.8,0,5,'#68ffee',.2)
const hub=G(lab,0,8.43,0)
for(let s of [-1,1]){
 rod(hub,[0,0,0],[s*1.67,0,0],.065,'#f1cf8b')
 ball(hub,s*1.67,0,0,.2,.2,.2,'#53fff6',true)
}
bake(hub)
for(const [x,z,s,k,yaw] of [[-29,-12,1.7,4,.2],[-17,-13,1.46,2,1],[-26,-10,1,1,0],[18,-8,1.42,0,.72],[27.4,-6,1.55,5,-.5],[-31,16,2.35,2,1],[-19,17,1.7,3,0],[4,-34,1.6,0,0],[10,-31,1.84,1,0]]){
 outcrop(scenery,x,z,s,k,yaw)
}
const chest=G(far,-20.45,floorAt(-20.45,-10)+.66,-10),cap=G(chest,0,.45,-.61)
box(chest,0,0,0,2.16,1.08,1.29,'#a44331')
for(let i=-1;i<=1;i++){
 box(chest,i*.85,.04,.67,.18,1.12,.1,'#ffc55c')
 box(cap,i*.85,.28,.62,.19,.6,1.39,'#ffce69')
}
for(let i of [-1,1])box(chest,0,i*.43,.68,2.23,.133,.13,'#fd9847')
box(cap,0,.26,.64,2.21,.59,1.34,'#cd5031')
box(cap,0,.39,1.36,.82,.54,.06,'#fff0b8')
for(let i of [-1,1])box(cap,i*.18,.41,1.405,.48,.046,.07,'#b73329').rotation.z=i*.52
// Airmail tag 77 is riveted to the underside. Only the real lid reveals it.
const mailTag=G(cap,0,-.05,.716)
mailTag.rotation.x=pi/2
box(mailTag,0,0,0,1.82,1.04,.051,'#9b402c')
box(mailTag,0,0,.029,1.72,.951,.02,'#fff1bf',true)
for(const side of [-1,1]){
 for(let i=-3;i<=3;i++){
  box(mailTag,.214*i,side*.402,.046,.129,.072,.012,i%2?'#d13b2b':'#145178',true).rotation.z=.35
 }
 ball(mailTag,side*.717,0,.05,.051,.051,.021,'#bc6a26')
 const x=side*.282, ink='#12355a'
 box(mailTag,x,.228,.05,.445,.121,.018,ink,true)
 box(mailTag,x+.034,-.041,.051,.139,.535,.018,ink,true).rotation.z=-.46
}
bake(mailTag)
for(let i=0;i<16;i++)ball(chest,span(-.91,.91),.51,span(-.47,.47),.21,.13,.24,'#ffdf62',true)
const chestGlow=glow(chest,0,.62,.41,4.7,'#ffbb54',.22)
solid(-20.45,-10,1.09,-3,chest.position.y+1)
function seaBell(x,y,z){
 const g=G(far,x,y,z),base=G(g),w=G(base)
 cyl(w,0,.03,0,.57,.9,'#ff6429',.7,14);cyl(w,0,-.28,0,.65,.2,'#ffe9ac')
 cyl(w,0,-.47,0,.69,.16,'#273550');cyl(w,0,.49,0,.45,.15,'#413156')
 cyl(w,0,.8,0,.238,.56,'#ffcf40',.72,10,true)
 for(let i=0;i<4;i++)cyl(w,.38*cos(i*pi*.5),.83,.38*sin(i*pi*.5),.035,.63,'#db932e')
 cyl(w,0,1.17,0,.45,.18,'#f57830',.52)
 hoop(w,0,1.38,0,.173,'#ffdd73');bake(w)
 let light=glow(base,0,.9,.2,2.81,'#ffb52b',.76)
 const from=V(x,floorAt(x,z),z)
 const rope=new T.Mesh(new T.CylinderGeometry(.032,.032,1,5),new T.MeshStandardMaterial({color:0x53364f}))
 far.add(rope)
 bells.push({g,base,light,rope,from,home:g.position.clone(),vel:V(),lock:0})
}
seaBell(.76,3.02,13);seaBell(-18.1,3.65,-6.2);seaBell(17,3.7,-3.5);seaBell(-28.45,3.91,24)
function jelly(x,y,z,hue){
 const g=G(far,x,y,z),hood=G(g)
 const mat=new T.MeshPhongMaterial({color:hue,transparent:true,opacity:.72,emissive:hue,emissiveIntensity:.35,shininess:48,depthWrite:false,side:T.DoubleSide})
 const shell=new T.Mesh(new T.SphereGeometry(1,20,12,0,2*pi,0,pi*.53),mat);hood.add(shell)
 const arms=G(g)
 for(let i=0;i<12;i++){
  const a=i*pi/6
  ball(hood,sin(a)*.92,-.07,cos(a)*.92,.16,.157,.16,i%2?'#ffadfc':'#fff8c4',true)
  for(let j=0;j<5;j++){
   const p=v=>[.72*sin(a)+.165*sin(2*a+v*1.08),-.1-v*(.43+.14*cos(3*a)),.65*cos(a)+.17*cos(1.7*a+v)]
   rod(arms,p(j),p(j+1),.035,i%2?hue:'#ffbded',.8,5,true)
  }
 }
 bake(arms);const spark=glow(g,0,.25,0,4.6,hue,.68)
 const bell=ball(hood,0,.13,0,.69,.34,.69,'#fffcd9',true)
 jellies.push({g,hood,arms,mat,spark,y,x,z,active:false})
}
jelly(-23.55,4.64,21,'#ff8ec7');jelly(-24.94,4.56,15.7,'#ae9aff');jelly(-23.21,4.59,10.1,'#54ffec')
jelly(-28,6.14,17.9,'#6ee5ff');jelly(-20.8,6.58,12.4,'#ff92b3')
const manta=makeManta(swimmers)
function school(parent,x,y,z,n,type,s){
 const shoal=G(parent,x,y,z)
 const list=[]
 for(let i=0;i<n;i++){
  const f=makeFish(shoal,type),p=V(span(-1.7,1.7),span(-.71,.72),span(-1,1))
  f.root.scale.setScalar(s*span(.7,1.22));list.push({f,p,v:V()})
 }
 shoals.push({shoal,list,x,y,z})
}
school(harbor,-1.85,3.8,24.54,4,1,.58);school(harbor,3.25,2.05,21.27,3,0,.64)
school(swimmers,-2,4.54,7.22,9,2,.79);school(swimmers,3.4,5.4,2,6,0,.81)
school(swimmers,18,4.9,-6,7,1,.91);school(swimmers,-21,6.1,-11,7,0,.72)
school(swimmers,-19.5,4.3,19,6,1,.76);school(swimmers,-6.5,7.8,-15,11,2,.92)
school(swimmers,20,6.5,22,10,0,.88)
const vessel=makeSub(scene),sub=vessel.root,pos=sub.position
const shade=blot(scene,0,21,5.5,6.3,.58)
const sonarMesh=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 uniforms:{fade:{value:0}},vertexShader:`varying float facing;void main(){vec4 p=modelViewMatrix*vec4(position,1.);facing=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying float facing;uniform float fade;void main(){gl_FragColor=vec4(.18,.91,1.,fade*(.022+pow(1.-facing,4.)));}`}))
scene.add(sonarMesh);sonarMesh.visible=false
const bubbles=[],spray=new T.SpriteMaterial({map:soap,transparent:true,depthWrite:false,opacity:.73,color:0xb7ffff})
for(let i=0;i<104;i++){
 const b=new T.Sprite(spray);scene.add(b);b.visible=false;bubbles.push({b,life:0,v:V()})
}
let bi=0
function emit(p,n=1,strength=1){
 if(low)return
 for(let k=0;k<n;k++){
  const b=bubbles[bi++%bubbles.length];b.life=span(1.1,3.1);b.sz=span(.065,.29)*strength
  b.b.position.copy(p);b.v.set(span(-.35,.35),span(.64,1.51),span(-.3,.3)).multiplyScalar(strength)
  b.b.scale.setScalar(b.sz);b.b.visible=true
 }
}
// Light passes through water in soft shafts. The band on the sand follows
// the same radius as the opening mask. Both effects fade in world space.
const halo=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
 uniforms:{aperture},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float aperture;varying vec2 p;void main(){
 float d=abs(length(p)*(aperture+2.)*2.-aperture);
 gl_FragColor=vec4(.18,.87,1.,(.61*exp(-4.3*d)+.25*exp(-1.6*d))*(1.-smoothstep(6.,15.,aperture)));}`
}))
halo.position.set(0,-.065,21);halo.rotation.x=-pi/2;scene.add(halo)
const rays=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{u:uTime,sun:uSun},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 v;void main(){gl_Position=vec4(position.xy,0.,1.);v=uv;}`,
 fragmentShader:`varying vec2 v;uniform float u,sun;void main(){
 float y=v.y,x=(v.x-.72)/(2.1-y)+.013*sin(u*.28);
 float w=sin(x*35.)+.39*sin(63.*x+u*.2)+.16*sin(x*123.-u*.48);
 float fine=pow(.5+.5*sin(x*167.+u*.2),7.)+.41*pow(.5+.5*sin(x*328.-u*.3),5.);

 float l=(.32+.68*sun)*y*y*(.038+.138*smoothstep(-.46,1.37,w)+.05*fine*smoothstep(-.25,.45,w));
 gl_FragColor=vec4(.48,.91,1.,l);}`
}))
rays.frustumCulled=false;rays.renderOrder=18;scene.add(rays)
const sunpool=new T.PointLight(0xff9950,6,6)
scene.add(sunpool);sunpool.position.set(2,2,18.5)
const portLight=new T.PointLight(0x69e8ff,17,7)
scene.add(portLight);portLight.position.set(0,4,2)
const openingBubbles=new T.Group();scene.add(openingBubbles)
for(let k=0;k<63;k++){
 const m=new T.Sprite(spray);m.position.set(span(-14,14),span(.1,10),span(12,34))
 if(dist(m.position.x,m.position.z-21)<7)continue
 m.scale.setScalar(span(.055,.235));openingBubbles.add(m)
}
