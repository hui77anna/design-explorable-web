const $=id=>document.getElementById(id), el=$('world'),TAU=2*pi
let seed=sys.seed
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const range=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)]
const between=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)), damp=(n,t,h,dt)=>t+(n-t)*Math.exp(-h*dt)
let renderer
try{renderer=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance',alpha:false})}
catch(error){
 document.body.textContent='无法开启 3D 画面。请在启用 WebGL 和硬件加速的浏览器中打开《月萤之森》。'
 document.body.style.padding='12vw'
 throw error
}
renderer.outputColorSpace=T.SRGBColorSpace
const forest=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.05,260)
const sight={value:V(0,-1,-8)}
// Open a soft-edged sight line through foreground branches, leaving the rest of the tree in place.
function clearView(mat){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uRider=sight
  shader.vertexShader='varying vec3 eyeV;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\neyeV=mvPosition.xyz;')
  shader.fragmentShader='varying vec3 eyeV;uniform vec3 uRider;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    float k=dot(eyeV,uRider)/dot(uRider,uRider);
    if(k<.98){
      float r=length(eyeV-uRider*k);
      float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      float zone=1.0-smoothstep(.19,.81,k);
      float blocker=smoothstep(1.58+zone*2.,2.07+zone*3.,r);
      if(blocker*smoothstep(.26,.44,k)<=dither)discard;
    }`)
 }
 return mat
}
function painted(plain,clip=false){
 let mat=plain?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9,side:T.DoubleSide})
 return clip?clearView(mat):mat
}
function arrays(group,pos,col,material,normal){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 if(normal)geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 else if(!material.isMeshBasicMaterial)geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,material);group.add(mesh)
 return mesh
}
// Collapse small stationary meshes into vertex-painted geometry per lighting model.
function bake(group,clip=false,chunk=0){
 group.updateWorldMatrix(true,true)
 const inv=group.matrixWorld.clone().invert(),map=new Map(),gone=[],p=V(),n=V(),tint=new T.Color()
 group.traverse(o=>{
  if(!o.isMesh||!o.visible||o.material.transparent||o.material.map||Array.isArray(o.material)||o.isInstancedMesh)return
  const a=o.geometry.attributes,idx=o.geometry.index,m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),nm=new T.Matrix3().getNormalMatrix(m)
  const plain=!!o.material.isMeshBasicMaterial
  const bin=chunk?Math.floor(m.elements[12]/chunk)+','+Math.floor(m.elements[14]/chunk)+':'+plain:plain
  if(!map.has(bin))map.set(bin,{v:[],c:[],n:[],plain})
  let out=map.get(bin)
  for(let j=0,count=idx?idx.count:a.position.count;j<count;j++){
   const i=idx?idx.getX(j):j
   p.fromBufferAttribute(a.position,i).applyMatrix4(m)
   out.v.push(p.x,p.y,p.z);tint.copy(o.material.color)
   if(a.color)tint.multiply(new T.Color().fromBufferAttribute(a.color,i))
   out.c.push(tint.r,tint.g,tint.b)
   if(!plain&&a.normal){n.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();out.n.push(n.x,n.y,n.z)}
  }
  gone.push(o)
 })
 for(const o of gone)o.removeFromParent()
 const palette=[painted(false,clip),painted(true,clip)]
 map.forEach(({v,c,n,plain})=>arrays(group,v,c,palette[+plain],n.length===v.length?n:null))
 return group
}
const haloTexture=(()=>{
 const a=document.createElement('canvas');a.width=a.height=128
 const c=a.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [t,a] of [[0,1],[.16,.72],[.39,.29],[.68,.08],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
 return new T.CanvasTexture(a)
})()
function shine(g,x,y,z,w,c,opacity=.75){
 const s=new T.Sprite(new T.SpriteMaterial({map:haloTexture,color:c,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending}))
 s.position.set(x,y,z);s.scale.setScalar(w);g.add(s);return s
}
const blot=new T.MeshBasicMaterial({map:haloTexture,color:0x101338,transparent:true,depthWrite:false,opacity:.76,side:T.DoubleSide})
const disc=new T.PlaneGeometry()
function shadow(g,x,y,z,w,h=w,mat=blot){
 const a=new T.Mesh(disc,mat);a.rotation.x=-pi/2;a.position.set(x,y,z);a.scale.set(w,h,1);g.add(a);return a
}
function taper(g,a,b,r,s,color,sides=7,lit=false){
 const d=b.clone().sub(a),m=a.clone().lerp(b,.5)
 const o=cyl(g,m.x,m.y,m.z,r,d.length(),color,s/r,sides,lit)
 o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}

;
// Nell, the post witch. Seat at the origin, nose facing local -Z.
function makeRider(parent){
 const root=G(parent),body=G(root),hatPivot=G(root,0,.68,-.14),head=G(hatPivot)
 const purple='#4c39ac',navy='#2a2158',violet='#7a48d7',ink='#291a37',red='#ff4836',cream='#ffefc5',gold='#ffbd41',sun='#ffe598'
 const skin='#ffbc83',copper='#bd4d26',ginger='#ed7e33',brown='#623449',boot='#512537'
 const up=V(0,1,0)
 function shaft(g,a,b,r,R,c,n=9,lit=false){
  const A=V(...a),d=V(...b).sub(A),m=A.addScaledVector(d,.5)
  const mesh=cyl(g,m.x,m.y,m.z,r,d.length(),c,R/r,n,lit)
  mesh.quaternion.setFromUnitVectors(up,d.normalize());return mesh
 }
 function surface(g,points,colour,lit=false){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.computeVertexNormals()
  const mat=lit?new T.MeshBasicMaterial({color:colour}):new T.MeshStandardMaterial({color:colour,roughness:.82,flatShading:true})
  const mesh=new T.Mesh(geo,mat)
  g.add(mesh);return mesh
 }
 // Stacked cross sections with wind curling the brim over the right braid.
 function profile(g,levels,palette,n,warp=false){
  function point([x,y,z,w,d=w],i){
   const u=i*2*pi/n
   return [x+w*sin(u),y+(warp?Math.max(0,w-.32)*(.19*sin(2*u+.45)+.15*sin(u-.2)):0),z+d*cos(u)]
  }
  for(let j=1;j<levels.length;j++){
   const p=[]
   for(let i=0;i<n;i++){
    const a=point(levels[j-1],i),b=point(levels[j-1],i+1),c=point(levels[j],i+1),d=point(levels[j],i)
    p.push(...a,...b,...c,...a,...c,...d)
   }
   surface(g,p,palette[j-1])
  }
 }
 function star(g,x,y,z,r,colour=sun){
  const a=G(g,x,y,z)
  const b=ball(a,0,0,0,.41*r,r,.21*r,colour,true)
  b.rotation.z=-.15
  ball(a,0,0,0,.81*r,.28*r,.22*r,colour,true).rotation.z=-.15
  return a
 }
 // Hand-carved ash broom, bronze ferrules and tapered, slightly curled straw.
 const handle=[[0,.24,-1.24],[0,.183,-1.03],[0,.105,-.55],[0,-.052,-.1],[0,-.069,.36],[0,-.115,.83]]
 for(let i=1;i<handle.length;i++)shaft(body,handle[i-1],handle[i],.046,.043,i===2?'#bb6338':'#9a4829')
 for(const z of [-1.18,-1.1,-.93,-.87,-.81,-.75,-.69,-.63]){
  let h=.18-(z+1)*.185
  shaft(body,[0,h,z],[0,h-.004,z+.027],.049,.05,z<-.95?gold:brown)
 }
 ball(body,0,.25,-1.24,.067,.065,.077,gold)
 ball(body,0,.273,-1.3,.049,.05,.07,'#90fff4',true)
 shaft(body,[0,-.09,.57],[0,-.114,.83],.058,.115,brown)
 const straw=['#c56723','#ffa72b','#eb8f24','#eab54b','#ffdd76','#e18e24']
 for(let i=0;i<30;i++){
  const a=i*2.4,r=.085+.17*Math.sqrt(i/29),x=sin(a)*r,y=cos(a)*r*.76
  const mid=[.87*x,-.133+.8*y,1.35+.07*sin(a)]
  const end=[x,-.095+y+.054*cos(i*4),1.68+.17*sin(7*i)]
  shaft(body,[x*.215,-.11+y*.22,.72],mid,.041,.067,straw[i%6],6)
  shaft(body,mid,end,.068,.004,straw[i%6],6)
 }
 for(const [z,r,c] of [[.71,.112,gold],[.78,.124,navy],[.845,.138,red],[.905,.152,gold]]){
  shaft(body,[0,-.114,z],[0,-.116,z+.067],r,r+.012,c,12)
 }
 star(body,0,.048,.94,.075)
 // Boots, striped stockings, bent knees and gloved hands on the rising shaft.
 for(const s of [-1,1]){
  const knee=[s*.174,-.197,-.236]
  shaft(body,[s*.11,.052,0],knee,.123,.1,navy)
  ball(body,...knee,.099,.102,.1,navy)
  shaft(body,knee,[s*.19,-.46,.019],.075,.066,cream)
  for(let i=0;i<3;i++){
   const y=-.248-i*.058,z=-.195+i*.058
   shaft(body,[s*.18,y,z],[s*.183,y-.024,z+.024],.077,.077,'#bd474c')
  }
  shaft(body,[s*.186,-.39,-.044],[s*.202,-.6,.13],.098,.068,boot)
  shaft(body,[s*.186,-.37,-.061],[s*.19,-.432,.005],.11,.11,'#a14229')
  shaft(body,[s*.186,-.40,-.028],[s*.19,-.425,-.004],.113,.113,gold)
  const foot=G(body,s*.198,-.618,.071);foot.rotation.x=-.44
  ball(foot,0,0,-.043,.089,.09,.164,boot)
  ball(foot,0,-.05,-.046,.094,.053,.163,ink)
  const elbow=[s*.228,.214,-.235],hand=[s*.044,.13,-.565+(s+1)*.048]
  shaft(body,[s*.16,.405,-.122],elbow,.11,.082,purple)
  ball(body,...elbow,.083,.085,.085,purple)
  shaft(body,elbow,hand,.082,.1,violet)
  const wrist=V(...elbow).lerp(V(...hand),.765)
  shaft(body,wrist.toArray(),hand,.105,.083,cream)
  ball(body,...hand,.075,.086,.082,boot)
 }
 profile(body,[[0,.028,.04,.235,.222],[0,.279,-.042,.154,.138],[0,.408,-.091,.22,.181],[0,.495,-.125,.118]], [navy,purple,purple],12)
 for(let i=0;i<3;i++)ball(body,0,.21+i*.07,-.196-i*.029,.019,.019,.015,gold,true)
 profile(body,[[0,-.053,.165,.354,.347],[0,-.021,.163,.356,.342],[0,.012,.16,.351,.33],[0,.084,.117,.298,.29],[0,.445,-.055,.219,.174],[0,.47,-.088,.143]], [navy,gold,purple,purple,navy],14,true)
 star(body,0,.102,.401,.071)
 ball(body,0,.444,-.121,.258,.097,.232,'#ce2d39')
 ball(body,0,.493,-.133,.243,.078,.214,red)
 ball(body,0,.453,-.347,.046,.046,.018,gold)
 // Copper bob, fringe, flyaway curls, cheeks, amber eyes.
 ball(head,0,.048,.034,.337,.336,.321,copper)
 ball(head,0,-.013,-.049,.283,.247,.265,skin)
 for(const s of [-1,1]){
  ball(head,.107*s,-.022,-.292,.035,.055,.025,ink)
  ball(head,.109*s,-.005,-.314,.012,.015,.007,cream,true)
  ball(head,.165*s,-.078,-.246,.048,.02,.02,'#f87862').rotation.y=-s*.6
  ball(head,s*.284,-.06,-.032,.049,.066,.054,skin)
  ball(head,s*.289,-.128,-.033,.026,.04,.025,sun,true)
  for(let i=0;i<4;i++){
   let x=s*(.255-.061*i)
   ball(head,x,.125+.018*i,-.172-.042*i,.095,.135,.088,i%2?ginger:copper).rotation.z=-.46*s
  }
  ball(head,s*.252,.027,-.162,.078,.183,.095,ginger).rotation.x=.22
 }
 for(let j=-3;j<=3;j++){
  const m=ball(head,.081*j,-.014,.266-.016*j*j,.111,.205,.102,j%2?ginger:'#d66024')
  m.rotation.x=-.37;m.rotation.z=-j*.071
 }
 for(const s of [-1,1])shaft(head,[s*.03,-.104,-.287],[0,-.116,-.286],.006,.006,brown)
 // Moon hat with undulating brim, piped gold edge, vermilion sash and curled peak.
 const hat=G(head,0,.172,0)
 hat.rotation.z=-.059;hat.rotation.x=-.055
 profile(hat,[[0,-.008,0,.05],[0,-.006,0,.385],[0,-.022,0,.645,.596],[0,-.009,0,.668,.611],[0,.009,0,.67,.613],[0,.026,0,.645,.598],[0,.059,0,.366],[0,.083,0,.36],[.005,.177,0,.321],[.006,.197,0,.316],[.039,.375,.02,.248],[.124,.558,.054,.164],[.258,.668,.092,.104],[.382,.676,.131,.057],[.49,.598,.18,.002]], [navy,navy,purple,gold,violet,purple,'#9c3331',red,gold,purple,'#453578',purple,violet,purple],24,true)
 // A gold crescent moon, lifted clear of the cloth and following the cone's taper.
 const moon=G(hat,-.004,.337,.307)
 moon.rotation.x=-.32;moon.rotation.z=.24
 const p=[]
 function arc(i,inside){
  let u=pi*.5+i*pi/16
  return [cos(u)*(inside?.089:.132)+(inside?.035:0),sin(u)*.125,0]
 }
 for(let i=0;i<16;i++){
  const a=arc(i,false),b=arc(i+1,false),c=arc(i+1,true),d=arc(i,true)
  p.push(...a,...b,...c,...a,...c,...d)
 }
 surface(moon,p,'#ffe179',true)
 star(moon,.068,0,.015,.073)
 star(hat,.172,.269,.266,.045)
 star(hat,-.179,.258,.215,.033)
 star(hat,.12,.524,.258,.036)
 star(hat,.024,.31,-.292,.079)
 for(let i=0;i<14;i++){
  let a=i*pi/7
  ball(hat,.348*sin(a),.124,.348*cos(a),.014,.021,.014,sun,true)
 }
 shaft(hat,[.476,.607,.177],[.48,.48,.179],.006,.006,gold)
 star(hat,.48,.438,.18,.063)
 bake(body);bake(head)
 const plaits=[-1,1].map(s=>{
  const base=G(root,s*.234,.602,.003),braid=G(base)
  for(let i=0;i<7;i++){
   const size=.084-i*.006
   const curl=ball(braid,s*(.024*(i%2)+.023*i),-i*.067,i*.06,size,size*1.15,size*1.2,i%2?ginger:copper)
   curl.rotation.z=(i%2?1:-1)*s*.6
  }
  ball(braid,s*.168,-.422,.379,.062,.05,.061,red)
  ball(braid,s*.181,-.475,.45,.042,.093,.055,ginger).rotation.x=-.77
  bake(braid);return base
 })
 // Free end of scarf with a moving crease and a pale embroidered stripe.
 const ribbons=[]
 for(let k=0;k<2;k++){
  let n=15,geo=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array((n+1)*6),3)
  const indices=[],colour=[]
  for(let i=0;i<=n;i++){
   let col=new T.Color(i===n-2?cream:k?'#f73239':'#ff4a35')
   colour.push(col.r,col.g,col.b,col.r,col.g,col.b)
   const j=i*2
   if(i<n)indices.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  geo.setAttribute('position',buf)
  geo.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  geo.setIndex(indices)
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,emissive:'#80221a',emissiveIntensity:.55}))
  root.add(m);m.frustumCulled=false
  ribbons.push({buf,geo,n,k})
 }
 function animate(t,dt,speedNorm=0,turnNorm=0,riseNorm=0,reduced=false){
  let v=Math.min(1,Math.abs(speedNorm)),w=turnNorm
  if(reduced){t=0;v=w=0;riseNorm=0}
  hatPivot.rotation.y=-w*.21+.042*sin(1.47*t)
  hatPivot.rotation.x=-v*.061+.024*sin(t*2)
  plaits.forEach((a,k)=>{
   a.rotation.x=-v*.44-.116*sin(3.2*t+.7*k)
   a.rotation.y=.25*w+.069*cos(1.86*t+1.52*k)
  })
  for(const {buf,geo,n,k} of ribbons){
   for(let i=0;i<=n;i++){
    let u=i/n,phase=t*(4+3*v)-u*8+k
    const x=-.123-u*(.604-.28*v-.23*k)+u*(.114*sin(phase)+w*.39)
    const y=.462+u*(-.14+.224*v+.081*sin(phase+1)-.15*k-.06*riseNorm)
    const z=.05+u*(1.07+.25*v-.32*k)
    const a=.64+.57*cos(phase*.88),r=(.097-.025*k)*(1-.23*u)
    for(let j=0;j<2;j++)buf.setXYZ(i*2+j,x+(2*j-1)*r*cos(a),y+(2*j-1)*r*sin(a),z-(j&&i===n?.065:0))
   }
   buf.needsUpdate=true;geo.computeVertexNormals()
  }
 }
 animate(0,0)
 return {root,animate,headPivot:hatPivot}
}

;
function makeHouse(parent){
 const home=G(parent), tau=2*pi, bark='#70403d',wood='#b75c33',beam='#783935',umber='#472639',plaster='#ffe5a7',brass='#ffbc37',glass='#ffcd58',bright='#fff6c5'
 let seed=179
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const loop=(n,fn,offset=0)=>{for(let i=0;i<n;i++) fn(i*tau/n+offset,i)}
 function ray(g,a,b,r,c,top=1,n=7,lit=false){
  const d=V(...b).sub(V(...a)),m=cyl(g,...V(...a).addScaledVector(d,.5).toArray(),r,d.length(),c,top,n,lit)
  m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m
 }
 function radial(a,r,y=0,g=home){
  const f=G(g,r*sin(a),y,r*cos(a));f.rotation.y=a;return f
 }
 function disk(g,x,y,z,r,h,c,n=16,lit=false){
  const m=cyl(g,x,y,z,r,h,c,1,n,lit);m.rotation.x=pi/2;return m
 }
 function lamp(g,x,y,z,size){
  const l=G(g,x,y,z);l.scale.setScalar(size)
  cyl(l,0,0,0,.19,.42,bright,.9,6,true)
  cyl(l,0,.285,0,.26,.18,brass,.24,6)
  cyl(l,0,-.25,0,.13,.13,wood,1.8,6)
  loop(3,a=>cyl(l,.172*sin(a),0,.172*cos(a),.021,.44,beam,1,4))
  ball(l,0,-.34,0,.065,.08,.065,glass,true)
  glow(g,x,y,z+.18*size,2.2*size,'#ff8028',.4)
 }
 // Buttress roots wrap around a tapering trunk, with small shelf fungi.
 cyl(home,0,1.12,0,2.2,2.9,bark,.81,11)
 loop(11,(a,i)=>{
  const f=radial(a,0),r=3.2+rand()*1.15
  ray(f,[0,1.8,1.22],[.17,.33,2.46],.83,i%2?beam:bark,.64)
  ray(f,[.17,.33,2.46],[rand()-.55,-.15,r],.59,i%2?beam:bark,.24)
  ray(f,[0,.85,1.92],[0,2.01,3.94],.19,wood,.8)
  if(i%2){
   for(let k=0;k<3;k++)ball(f,-.32+k*.19,.53+k*.27,2.77-k*.22,.4,.1,.32,['#ff6a3d','#fe983c','#ffcc5d'][k])
  }
 })
 // Raised veranda and open landing.
 cyl(home,0,1.93,0,3.66,.33,umber,1.19,24)
 cyl(home,0,2.064,0,4.46,.22,wood,1,24)
 cyl(home,0,2.15,0,4.49,.054,brass,1,24)
 cyl(home,0,2.213,0,4.5,.074,'#d47a4a',1,24)
 loop(24,(a,i)=>{
  const f=radial(a,4.28,2.25)
  box(f,0,-.003,-.45,.022,.012,1.13,wood)
  if(i<2||i>22)return
  box(f,0,.33,0,.115,.77,.115,beam)
  cyl(f,0,.731,0,.105,.1,brass,.87,6)
  if(i===2||i===22)lamp(f,0,1.086,0,1)
  if(i===2)return
  const b=radial(a-pi/24,4.243,2.25)
  box(b,0,.64,0,1.14,.11,.12,wood)
  box(b,0,.155,0,1.14,.08,.08,wood)
  if(i%2)box(b,0,.395,0,.31,.31,.084,brass).rotation.z=pi/4
 })
 // Polygonal half-timbered hall with backlit bays.
 const face=3.14
 cyl(home,0,3.86,0,3.25,3.26,plaster,1,12).rotation.y=pi/12
 for(const [y,h,r,c] of [[2.39,.29,3.36,beam],[2.61,.14,3.35,wood],[5.25,.31,3.4,beam],[5.44,.1,3.44,brass]]){
  cyl(home,0,y,0,r,h,c,1,12).rotation.y=pi/12
 }
 loop(12,(a,i)=>{
  if(!i)return
  const f=radial(a,face,2.28)
  if(i!==11)box(radial(a+pi/12,3.22),0,3.85,0,.17,3.16,.21,beam)
  if(i===1||i===11)return
  if(i===3||i===9){
   ray(f,[-.83,.33,.06],[.83,2.87,.06],.096,wood)
   ray(f,[.83,.33,.06],[-.83,2.87,.06],.096,wood)
   box(f,0,1.6,.15,.35,.35,.08,brass).rotation.z=pi/4
   return
  }
  box(f,0,1.5,.067,1.29,1.65,.19,beam)
  box(f,0,1.5,.19,1.03,1.38,.07,glass,true)
  box(f,0,1.5,.25,.072,1.42,.08,wood)
  box(f,0,1.63,.25,1.06,.074,.08,wood)
  box(f,0,.68,.23,1.41,.145,.44,wood)
  box(f,0,2.44,.23,1.46,.16,.61,'#29626c').rotation.x=.27
  if(i%2===0)glow(f,0,1.52,.36,2.5,'#ff813c',.22)
 })
 for(const side of [-1,1]){
  const f=radial(side*.61,3.17,0)
  box(f,0,3.65,.09,.18,2.77,.15,beam)
  ray(f,[0,4.33,.08],[0,5.25,1.06],.09,wood)
  ray(f,[0,4.59,.65],[0,4.18,.65],.023,umber)
  lamp(f,0,3.95,.65,1.18)
 }
 // Arched door and sunlit fanlight.
 const entry=G(home,0,2.25,3.04)
 for(const [r,z,c,on] of [[1.187,.016,umber,false],[1.08,.12,wood,false],[.982,.196,brass,false],[.9,.219,glass,true]]){
  disk(entry,0,1.602,z,r,.145,c,22,on)
  box(entry,0,.801,z,2*r,1.602,.145,c,on)
 }
 for(let i=-4;i<=4;i++){
  const f=box(entry,.184*i,.748,.301,.172,1.49,.088,i%2?'#16a894':'#138882')
 }
 box(entry,0,1.49,.366,1.84,.113,.119,beam)
 for(let i=-2;i<=2;i++){
  const a=i*.55
  ray(entry,[0,1.518,.341],[.918*sin(a),1.6+.918*cos(a),.341],.031,wood)
 }
 for(const y of [.31,1.16]){
  box(entry,-.58,y,.377,.59,.082,.064,umber)
  ball(entry,-.325,y,.409,.04,.04,.04,brass)
 }
 box(entry,.56,.794,.369,.24,.24,.065,brass).rotation.z=pi/4
 ball(entry,.56,.794,.44,.118,.118,.118,brass)
 // No. 77. The oval house number sits on the rail below the fanlight.
 const address=G(entry,0,1.66,.446)
 for(const [r,z,c] of [[.362,0,umber],[.336,.042,brass],[.291,.068,'#163c42']]){
  disk(address,0,0,z,r,.064,c,24).scale.x*=1.84
 }
 for(const x of [-.425,.425])ball(address,x,0,.111,.035,.035,.024,brass)
 // Cut the two sevens from the same brass pattern, with a curved foot.
 const seven=new T.Shape()
 seven.moveTo(-.128,.178);seven.lineTo(.122,.178);seven.lineTo(.122,.125)
 seven.quadraticCurveTo(.006,-.032,.002,-.178);seven.lineTo(-.088,-.178)
 seven.quadraticCurveTo(-.061,-.018,.048,.114);seven.lineTo(-.072,.114)
 seven.lineTo(-.093,.069);seven.lineTo(-.128,.069);seven.closePath()
 for(const x of [-.159,.159]){
  shape(address,'house-seven',()=>new T.ExtrudeGeometry(seven,{
   depth:.017,bevelThickness:.005,bevelSize:.005,bevelSegments:1,curveSegments:5
  }),bright,x,0,.106,1,1,1,true)
 }
 glow(entry,0,1.94,.456,2.8,'#ff9340',.21)
 // Draped lights on the edge facing the approach.
 for(const s of [-1,1]){
  let last
  for(let i=0;i<=9;i++){
   const a=i*.155, point=[s*sin(a)*4.16,5.43-.7*sin(i*pi/9),cos(a)*4.16]
   if(last)ray(home,last,point,.018,umber,1,4)
   if(i>0)ball(home,point[0],point[1]-.07,point[2],.076,.11,.076,i%3?bright:'#ff805b',true)
   last=point
  }
 }
 // Rhythmic tile bands bend gradually toward one side of the crown.
 function roof(g,rows,segments){
  for(let j=0;j<rows.length-1;j++){
   const [r,h,x]=rows[j],[r1,h1,x1]=rows[j+1]
   const palette=['#df462c','#f96d2f','#ed552c','#f98a37','#df3822','#ff5f27','#ec6026']
   const row=G(g,x,h,0)
   cyl(row,0,-.065,0,r,.15,j?'#ad2b39':beam,.973,segments)
   if(!j)cyl(row,0,-.112,0,r+.012,.06,brass,1,segments)
   loop(segments,(a,i)=>{
    const sample=(angle,R,Y,X)=>[X+R*sin(angle),Y,R*cos(angle)]
    const w=tau/segments
    const pts=[sample(a,r*.998,0,0),sample(a+w*.18,r*1.016,-.065,0),sample(a+w*.5,r*1.026,-.088,0),sample(a+w*.82,r*1.016,-.065,0),sample(a+w,r*.998,0,0),sample(a,r1*.96,h1-h,x1-x),sample(a+w*.5,r1*.98,h1-h+.034,x1-x),sample(a+w,r1*.96,h1-h,x1-x)]
    const p=new T.BufferGeometry()
    p.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3))
    p.setIndex([0,1,5,5,1,6,1,2,6,2,3,6,3,4,7,6,3,7])
    p.computeVertexNormals()
    row.add(new T.Mesh(p,new T.MeshStandardMaterial({color:palette[(i*3+j*5+((i*i+j)%3))%7],flatShading:true,roughness:.9})))
   })
  }
 }
 roof(home,[[4.45,5.57,0],[3.72,5.98,0],[3.11,6.44,-.05],[2.5,6.99,-.11],[1.86,7.61,-.18],[1.27,8.17,-.08],[.72,8.63,.21],[.34,8.94,.61],[.025,9.19,1.22]],32)
 ball(home,1.24,9.2,0,.19,.19,.19,brass)
 const chimney=G(home,-2.11,7.08,-.43)
 chimney.rotation.z=.108
 box(chimney,0,0,0,.744,2.36,.72,beam)
 for(let i=0;i<5;i++)box(chimney,.13*(i%2?1:-1),.92-.282*i,.365,.39,.14,.052,wood)
 box(chimney,0,1.15,0,.938,.31,.94,wood)
 box(chimney,0,1.315,0,.737,.05,.737,umber)
 // Toadstool-shaped dormer sign in a gilded roundel.
 const dorm=G(home,0,6.246,3.78)
 disk(dorm,0,0,-.712,1.055,1.81,beam)
 disk(dorm,0,0,.216,.966,.157,brass)
 disk(dorm,0,0,.308,.851,.131,'#17445a')
 const sign=G(dorm,0,0,.39)
 cyl(sign,0,-.263,0,.236,.623,glass,.673,9,true)
 ball(sign,0,-.504,0,.236,.13,.22,glass,true)
 cyl(sign,0,.202,0,.635,.406,glass,.538,16,true)
 ball(sign,0,.396,0,.363,.169,.23,glass,true)
 ball(sign,0,0,0,.642,.076,.4,bright,true)
 for(const s of [-1,1]){
  ball(sign,.276*s,.187,.437,.074,.074,.068,bright,true)
  box(sign,.494*s,-.366,.014,.141,.141,.092,brass,true).rotation.z=pi/4
 }
 ball(sign,0,.315,.365,.107,.107,.1,bright,true)
 glow(sign,0,0,.38,3.33,'#ffa344',.14)
 // Fit a turning staircase around the landing, with two exposed stringers.
 const grain=['#d5793c','#f4a554','#c96934','#e98a44']
 function steps(a,r,y){return [r*sin(a),y,r*cos(a)]}
 const treadAngle=.108
 let prev,hand
 for(let i=0;i<13;i++){
  const a=.045-i*treadAngle,r=4.63+.046*i,y=2.19-i*.174
  const q=radial(a,r,y)
  for(let j=0;j<2;j++){
   box(q,(j-.5)*.272,0,0,.264,.133,1.34,grain[(i+2*j)%4])
   for(const side of [-1,1])cyl(q,(j-.5)*.272,.068,.529*side,.025,.012,beam,1,5)
  }
  if(i%3===0){
   const h=steps(a,r+.59,y+.81)
   box(q,0,.381,.593,.113,.88,.113,beam)
   cyl(q,0,.856,.593,.125,.113,brass,.51,6)
   if(hand)ray(home,hand,h,.068,wood)
   hand=h
   if(i===12)lamp(q,0,1.202,.593,1.14)
   if(i>0&&i<12)box(q,0,-y*.5-.08,0,.244,y+.08,.274,bark)
  }
  const pair=[steps(a,r+.45,y-.139),steps(a,r-.45,y-.139)]
  if(prev)pair.forEach((b,j)=>ray(home,prev[j],b,.141,beam,1,6))
  prev=pair
 }
 box(home,.597,2.206,4.43,1.22,.095,.75,'#e68d40')
 // Small round belfry with a scalloped red roof and a forked pennant.
 const turret=G(home,3.13,0,.86)
 cyl(turret,0,3.65,0,1.19,2.37,plaster,.96,10)
 cyl(turret,0,4.42,0,1.31,2.5,wood,.93,10)
 cyl(turret,0,5.27,0,1.25,3.42,'#ffdf99',.88,10)
 for(const [y,r,w,c] of [[3.54,1.38,.21,beam],[3.69,1.39,.13,brass],[4.04,1.29,.16,beam],[6.34,1.23,.14,wood],[6.68,1.33,.24,beam]]){
  cyl(turret,0,y,0,r,w,c,1,10)
 }
 for(let j=-1;j<5;j++){
  const a=(j+.5)*pi/5,f=radial(a,1.13,4.28,turret)
  box(f,0,.633,.016,.73,1.24,.135,beam)
  box(f,0,.633,.085,.523,1.02,.048,'#ffde78',true)
  box(f,0,.633,.122,.07,1.17,.074,wood)
  box(f,0,.764,.122,.59,.066,.077,wood)
  box(f,0,-.033,.084,.778,.139,.307,wood)
  box(f,0,1.38,0,.379,.379,.15,brass).rotation.z=pi/4
  box(radial(a+.314,1.23,5.1,turret),0,0,0,.103,2.28,.134,beam)
 }
 roof(turret,[[1.774,6.84,0],[1.32,7.136,0],[.943,7.536,.067],[.628,7.95,.123],[.326,8.449,.223],[.04,8.795,.304]],16)
 cyl(turret,.31,9.018,0,.039,1.54,brass,.82,8)
 ball(turret,.31,8.779,0,.178,.195,.178,brass)
 ball(turret,.31,9.833,0,.079,.08,.079,brass)
 const pennant=new T.BufferGeometry()
 pennant.setAttribute('position',new T.Float32BufferAttribute([
  .3,9.678,0,.3,9.099,0,1.01,9.547,-.18,1.01,9.015,-.18,1.84,9.662,.054,1.44,9.317,0,1.71,9.137,.063
 ],3))
 pennant.setIndex([0,1,2,2,1,3,2,3,5,2,5,4,5,3,6]);pennant.computeVertexNormals()
 turret.add(new T.Mesh(pennant,new T.MeshStandardMaterial({color:'#ff2744',side:T.DoubleSide})))
 box(turret,.69,9.336,-.049,.201,.201,.061,'#fff8b2').rotation.z=pi/4
 // Copper cap and masonry on the chimney.
 for(let j=0;j<4;j++){
  const a=pi/2*j+pi/4
  cyl(chimney,sin(a)*.39,1.546,cos(a)*.39,.054,.476,umber,1,6)
 }
 cyl(chimney,0,1.914,0,.849,.401,'#529378',.164,4).rotation.y=pi/4
 ball(chimney,0,2.154,0,.138,.133,.138,brass)
 // Planters spill over the edge of the deck, leaving the fanlight clear.
 function leaf(g,x,y,z,a,b,c,col){
  return shape(g,'heartLeaf',()=>new T.IcosahedronGeometry(1,0),col,x,y,z,a,b,c)
 }
 const herbs=['#176852','#39944f','#87bb39','#b2d948']
 function sprig(g,x,y,z,size,blossom){
  const l=G(g,x,y,z)
  l.scale.setScalar(size)
  loop(7,(a,i)=>{
   const k=radial(a,.108,.136,l)
   leaf(k,0,0,0,.082,.234,.055,herbs[i%4]).rotation.x=.949+.376*sin(a*7+1.5)
  })
  if(blossom){
   const f=G(l,0,.28,.121)
   loop(5,a=>leaf(f,.077*sin(a),.073*cos(a),0,.069,.066,.057,blossom))
   leaf(f,0,0,.04,.055,.056,.047,'#ffe44c')
  }
 }
 function ivy(g,x,y,z,len){
  let old=[x,y,z]
  for(let k=1;k<=len;k++){
   const spot=[x+.094*sin(k),y-k*.159,z+.053*cos(k)]
   ray(g,old,spot,.017,herbs[0],1,4)
   const s=k%2?1:-1
   leaf(g,spot[0]+s*.082,spot[1],spot[2],.108,.196,.052,herbs[k%4]).rotation.z=s*.65
   old=spot
  }
 }
 function planter(g,width=1.13){
  box(g,0,0,0,width,.315,.375,'#2b826e')
  box(g,0,.167,0,width+.082,.109,.46,'#5c392b')
  for(let j=-1;j<=1;j+=2)box(g,j*width*.374,0,.193,.056,.335,.054,brass)
  for(let j=-2;j<=2;j++)sprig(g,j*width*.19,.105,.032*sin(j),.95+.226*cos(j*4),['#fff5db','#ff5566','#ffb61e','#f0325f','#fff2ae'][j+2])
  ivy(g,-.215,.168,.276,5);ivy(g,.243,.138,.2,3)
 }
 for(const a of [-.7,.724,-1.116,-2.23,2.04])planter(radial(a,4.358,2.91))
 for(let j=0;j<2;j++)planter(radial(.67*j+.32,1.326,4.261,turret),.78)
 for(const side of [-1,1]){
  const pot=radial(side*.411,3.832,2.25)
  cyl(pot,0,.272,0,.224,.547,'#d64a2e',1.5,9)
  cyl(pot,0,.559,0,.367,.129,'#ff9054',1,9)
  sprig(pot,0,.533,0,1.77,'#fff2e3')
 }
 for(const [a,length] of [[-.76,5],[-.811,7],[-.868,4],[-1.41,9],[-1.49,5],[.807,4],[.843,6],[2.92,4]]){
  const clump=radial(a,4.439,5.55)
  sprig(clump,0,-.065,0,1.29)
  ivy(clump,0,.054,.092,length)
 }
 // Ember-gold door knocker and woven welcome mat.
 box(entry,0,.009,.895,1.62,.02,.738,'#a6322f')
 for(const s of [-1,1]){
  box(entry,0,.026,.895+.26*s,1.54,.014,.04,'#ffc86a')
  box(entry,.68*s,.026,.895,.045,.015,.569,'#ffc86a')
 }
 box(entry,0,.03,.895,.262,.012,.262,'#fdb54e').rotation.y=pi/4
 for(const a of [-.82,-1.32,1.16,2.74,3.42]){
  const root=radial(a,3.36,.13)
  for(let j=-2;j<=2;j++){
   leaf(root,.4*j,.16,.134*cos(j),.45,.39+.185*cos(j*1.2),.512,herbs[j%2?1:0])
   if(j%2===0)sprig(root,.4*j,.43,.245,1.32,'#ffc842')
  }
 }
 // Back trunk parts into limbs above the chimney.
 ray(home,[0,3.7,-1],[-.5,9.17,-2.43],1.99,bark,.68,10)
 ray(home,[-.5,8.73,-2.43],[.33,13.09,-1.8],1.42,beam,.58,10)
 loop(8,(a,i)=>{
  const r=4.8+rand()*.95,y=11.38+rand()*1.7
  const x=sin(a)*r,z=cos(a)*r*.93-1.13
  const base=[-.25,8.45+rand()*1.13,-2.22],mid=[x*.63,10.64+rand()*.8,z*.64-.65]
  ray(home,base,mid,.629,bark,.7)
  ray(home,mid,[x,y,z],.46,beam,.45)
  if(i%2===0){
   const pt=[x*.91,y-.9,z]
   ray(home,pt,[pt[0],pt[1]-1.72,z],.025,wood,1,4)
   lamp(home,pt[0],pt[1]-2,z,.9)
  }
 },.3927)
 const pinks=['#ffc68b','#ff9690','#ff6c78','#fc6273','#e04669','#b92c53']
 function cloud(x,y,z,r){
  ball(home,x,y,z,r*1.13,r*.77,r,pinks[2+Math.floor(rand()*3)])
  for(let k=0;k<13;k++){
   const u=rand()*1.85-.9,a=rand()*tau,h=Math.sqrt(1-u*u),b=r*(.34+rand()*.33)
   const xx=x+h*cos(a)*r*.96,yy=y+u*r*.64,zz=z+h*sin(a)*r*.9
   const m=ball(home,xx,yy,zz,b*1.16,b*.78,b,pinks[Math.min(5,Math.floor(2.27-2.11*u+rand()))])
   m.rotation.set(rand()*.61,rand()*tau,rand()*.59)
   if(k%3===0){
    const branch=G(home,xx+b*.92*cos(a),yy+b*.26,zz+b*.861*sin(a))
    for(let i=0;i<6;i++)leaf(branch,sin(i*2.4)*b*.62,cos(i*2.4)*b*.31,.329*sin(i*2.7),.317*b,.326*b,.285*b,pinks[i%3])
   }
  }
 }
 loop(12,(a,i)=>cloud(4.74*sin(a),12.03+.739*sin(a*3)+rand()*.9,-1.01+4.59*cos(a),1.56+rand()*.56))
 loop(7,(a,i)=>cloud(2.65*sin(a),13.68+rand()*.65,-.88+2.73*cos(a),1.87))
 cloud(0,14.47,-.69,2.29)
 return home
}

;
// The round window, counter and books are a separate, warm-lit miniature stage.
function makeShop(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,16/9,.09,34)
 scene.background=new T.Color('#231628')
 function resize(a){
  camera.aspect=a
  const w=Math.max(1,1.65/a)
  camera.fov=360/pi*Math.atan(.364*w)
  const x=-1.48+6*.364*w*a*.4
  camera.position.set(x,2.22,6.2)
  camera.lookAt(x,1.53,0)
  camera.updateProjectionMatrix()
 }
 resize(16/9)
 const stage=G(scene),sides=[-1,1]
 const dark='#3a202d',oak='#8a4430',honey='#cc793a',gold='#ffbe56',cream='#fff2c4'
 let seed=8209
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function diamond(g,x,y,z,s,c,flat=false){
  const d=G(g,x,y,z)
  for(const a of sides)cyl(d,0,a*s*.5,0,s*.52,s,c,0,4,flat).rotation.x=a<0?pi:0
  return d
 }
 function light(c,k,x,y,z,r){
  const m=new T.PointLight(c,k,r,2)
  m.position.set(x,y,z);scene.add(m);return m
 }
 scene.add(new T.HemisphereLight('#ffe8dc','#af6b90',1.27))
 const sun=new T.DirectionalLight('#ffdea4',1.78)
 sun.position.set(-2,4,3);scene.add(sun)
 light('#81f6ff',8,-1.7,2.93,-1.03,5.8)
 light('#ffac48',2.8,-2.86,1.64,1.19,3.7)
 light('#83faff',1.4,-.18,1.24,1.16,2.75)
 // Well-worn timber wall with a glazed moon dial.
 box(stage,0,1,-2.56,22,10,.25,dark)
 for(let i=-14;i<15;i++)box(stage,i*.65,1,-2.4,.63,9,.2,i%2?'#733743':'#572537')
 const pane=G(stage,-2.04,2.44,-2)
 const disk=(g,r,z,c,f=true)=>cyl(g,0,0,z,r,.03,c,1,56,f).rotation.x=pi/2
 disk(pane,1.75,0,'#273173')
 for(let j=0;j<2;j++)for(let i=-8;i<=8;i++){
  const x=i*.194,h=Math.sqrt(1.66*1.66-x*x)
  const y=(-.32+random()*.57)-.37*j
  for(let n=0;n<3;n++)cyl(pane,x,Math.max(-h,y-n*.24),.03+j*.038,.24,.73,j?'#20516b':'#397f96',0,6,true)
 }
 for(let i=0;i<56;i++){
  const a=random()*6.28,r=Math.sqrt(random())*1.59
  diamond(pane,sin(a)*r,cos(a)*r,.12,.015+random()*.044,'#a6fbff',true)
 }
 ball(pane,-.96,.84,.103,.309,.309,.018,'#dcfffb',true)
 ball(pane,-.86,.90,.13,.27,.27,.018,'#273173',true)
 for(const a of sides)box(pane,a*1.18,0,.18,.064,2.45,.08,dark)
 box(pane,0,.42,.16,3.29,.071,.084,dark)
 hoop(pane,0,0,.155,1.765,oak)
 hoop(pane,0,0,.235,1.675,honey)
 hoop(pane,0,0,.323,1.59,dark)
 for(let i=0;i<24;i++)diamond(pane,1.624*sin(i*pi/12),1.624*cos(i*pi/12),.465,.047,gold)
 const inks=['#883459','#175261','#b95a38','#342644','#8c3a32','#824385','#337160']
 const jewels=['#47f6cd','#f790c6','#fbaa58','#ad7aff']
 function bottle(g,x,y,z,s,c){
  const b=G(g,x,y,z);b.scale.setScalar(s)
  cyl(b,0,.052,0,.19,.1,dark,1.2)
  cyl(b,0,.19,0,.224,.19,c,.96,10,true)
  cyl(b,0,.35,0,.215,.15,c,.42,10)
  cyl(b,0,.47,0,.097,.10,'#6db9af')
  cyl(b,0,.531,0,.13,.065,gold)
  cyl(b,0,.609,0,.095,.098,oak,1.23)
  cyl(b,0,.121,0,.224,.039,honey)
  diamond(b,0,.235,.227,.096,dark)
  diamond(b,0,.235,.263,.062,gold)
  ball(b,-.127,.32,.157,.023,.052,.018,cream,true)
 }
 for(const side of sides){
  const shelf=G(stage,side<0?-6.04:2.04,0,-1.63)
  box(shelf,0,1.6,-.42,4.06,5.7,.18,'#251630')
  for(let row=0;row<=5;row++){
   const y=row*.81+.14
   box(shelf,0,y,0,4,.137,.89,oak)
   box(shelf,0,y,.45,4,.04,.04,honey)
   let x=-1.89
   while(x<1.63){
    if(random()<.2&&x<1.45){
     bottle(shelf,x+.25,y+.07,0,.69+random()*.25,jewels[Math.floor(random()*4)])
     x+=.52
    }else{
     const h=.38+random()*.26,w=.108+random()*.147,z=random()*.12-.08
     box(shelf,x+w/2,y+.07+h/2,z,w-.012,h,.52,inks[Math.floor(random()*inks.length)])
     for(let y1 of [.16,h-.02])box(shelf,x+w/2,y+y1,z+.261,w*.94,.025,.015,gold)
     x+=w
    }
   }
  }
  for(let x of [-2,2]){
   box(shelf,x,2,0,.23,6,1.03,dark)
   box(shelf,x,2,.52,.095,6,.08,oak)
   for(let i=0;i<6;i++)diamond(shelf,x,.14+.81*i,.61,.082,gold)
  }
 }
 for(let i=0;i<19;i++){
  const x=i*.501-5.5,y=4.29+.44*sin(i*.67)
  if(i>0)box(stage,x-.255,4.29+.44*sin((i-.5)*.67),-.73,.582,.024,.024,dark).rotation.z=.52*cos((i-.5)*.67)
  cyl(stage,x,y-.131,-.73,.012,.27,dark)
  diamond(stage,x,y-.35,-.73,.16,'#ffe494',true)
  if(i<13)glow(scene,x,y-.365,-.6,1.04,'#ffaa39',.57)
 }
 // Polished counter with a star-embroidered runner.
 box(stage,0,-.17,1.4,14,1.73,2.2,dark)
 for(let n=0;n<6;n++)box(stage,0,.71,.55+n*.36,14,.184,.353,n%2?'#a45233':'#91402e')
 box(stage,0,.68,2.545,14,.22,.099,oak)
 box(stage,0,.72,2.604,14,.047,.032,gold)
 for(let i=-11;i<12;i++){
  box(stage,.47*i,.184,2.542,.433,.69,.065,oak)
  diamond(stage,.47*i,.426,2.643,.066,gold)
 }
 box(stage,-1.48,.813,1.52,1.43,.029,2.11,'#513160')
 box(stage,-1.48,.517,2.64,1.43,.62,.048,'#513160')
 for(const a of sides){
  box(stage,-1.48+a*.63,.83,1.52,.021,.014,2.11,gold)
  box(stage,-1.48+a*.63,.517,2.67,.021,.62,.014,gold)
 }
 for(let i=-5;i<=5;i++)diamond(stage,-1.48+i*.111,.55,2.684,.074,gold)
 const candle=(x,z,h)=>{
  cyl(stage,x,.852,z,.17,.09,honey,1.25)
  cyl(stage,x,.89+h*.5,z,.118,h,'#ffe3a6')
  ball(stage,x,1+h,z,.062,.16,.068,'#fff79c',true)
  glow(scene,x,h+1.04,z+.08,1.3,'#ff9429',.98)
 }
 candle(-2.95,.975,.67);candle(-2.72,1.36,.31)
 for(let i=0;i<3;i++){
  const book=G(stage,-.1,.905+.182*i,1.02)
  book.rotation.y=(i-1)*.145-.12
  box(book,0,0,0,.96,.154,.69,'#edc883')
  for(const a of sides)box(book,0,a*.078,0,1,.025,.73,inks[i])
  box(book,-.49,0,0,.06,.18,.73,inks[i])
  box(book,-.22,-.03,.37,.074,.125,.046,'#a43050')
 }
 bottle(stage,-.23,1.359,1.1,1.21,jewels[0])
 bottle(stage,.164,1.359,.93,.72,jewels[1])
 glow(scene,-.23,1.6,1.37,1.22,'#53ffe1',.56)
 for(let i=0;i<7;i++){
  const x=-.55+.11*i,h=.25+random()*.38
  const spike=G(stage,x,.81,1.86+random()*.24)
  spike.rotation.z=(i-3)*.19
  cyl(spike,0,h*.5,0,.077,h,i%2?'#9b55eb':'#7853c9',.91,5)
  cyl(spike,0,h+.074,0,.071,.149,i%2?'#f7b4ff':'#74c0fe',0,5,true)
 }
 glow(scene,-.24,1.285,2.22,1.34,'#bb79ff',.55)
 for(let i=0;i<15;i++){
  const x=-1.38+random()*.75,z=1.73+random()*.54
  cyl(stage,x,.854+.018*(i%3),z,.076,.032,gold)
 }
 bake(stage)
 // The shopkeeper has a separate head, two eyelids and two mobile ears.
 const cat=G(scene,-1.48,.81,.23),body=G(cat),head=G(cat,0,.962,0)
 const fur='#442950',chest='#ffe1b0',earTips=[],eyes=[]
 ball(body,0,.014,0,.524,.734,.411,'#185056')
 ball(body,0,.179,.107,.498,.38,.414,'#319e8c')
 for(const a of sides){
  ball(body,.42*a,.13,.311,.223,.246,.298,'#228f89')
  ball(body,.411*a,.126,.596,.184,.133,.184,chest)
  for(let i=-1;i<2;i++)ball(body,.411*a+i*.081,.083,.724,.057,.069,.067,chest)
 }
 cyl(body,0,.362,0,.504,.151,'#a53144',.9)
 diamond(body,0,.311,.54,.154,gold)
 diamond(body,0,.311,.593,.085,'#6fffff',true)
 bake(body)
 const face=G(head)
 ball(face,0,0,0,.754,.603,.593,fur)
 for(const a of sides){
  const ear=G(head,.391*a,.348,0)
  earTips.push(ear)
  const spike=cyl(ear,0,.3,0,.279,.93,fur,.084,7)
  spike.scale.z=.202
  const inner=cyl(ear,0,.305,.097,.211,.687,'#ed8097',.028,7)
  inner.scale.z=.089;inner.rotation.x=-.138
  ball(ear,0,.757,0,.037,.064,.043,gold)
  if(a<0)hoop(ear,-.164,.259,.073,.098,gold)
  bake(ear)
  ball(face,.473*a,-.146,.219,.293,.232,.285,fur)
  ball(face,.436*a,-.166,.478,.091,.049,.032,'#f69a8e',true)
  ball(face,.098*a,-.179,.531,.143,.1,.066,chest)
  for(const i of [0,1])box(face,.646*a,-.135-i*.091,.425,.326,.013,.014,'#ffc884',true).rotation.z=(.12-i*.24)*a
  const eye=G(head,.288*a,.009,.533)
  eye.rotation.y=a*.25
  eyes.push(eye)
  ball(eye,0,0,0,.195,.228,.088,'#201229',true)
  ball(eye,0,.001,.019,.164,.195,.089,'#ffc94e',true)
  ball(eye,-a*.014,.029,.059,.129,.155,.079,'#210f2f',true)
  ball(eye,-.049,.107,.129,.046,.047,.019,'#ffffed',true)
  ball(eye,.045,-.033,.132,.019,.02,.012,cream,true)
  bake(eye)
 }
 const nose=cyl(face,0,-.132,.619,.068,.079,'#963351',0,3)
 nose.rotation.z=pi
 diamond(face,0,.338,.486,.124,gold,true).rotation.x=-.54
 for(const a of sides)diamond(face,.125*a,.328,.475,.043,gold,true)
 bake(face)
 const motes=[]
 for(let i=0;i<30;i++){
  const m=diamond(scene,-4+random()*6,.91+random()*2.8,.48+random(),.012+random()*.015,'#ffe593',true)
  motes.push([m,m.position.y])
 }
 function animate(t,dt,reduced){
  const u=reduced?0:t
  head.position.y=.962+.021*sin(2.25*u)
  head.rotation.set(.025+.034*sin(u*1.21),.161+.062*sin(.82*u),.043*sin(1.1*u))
  const blink=reduced?0:Math.max(0,1-Math.abs((u+1.6)%3.97-.173)/.108)
  for(let i=0;i<2;i++){
   eyes[i].scale.y=1-.94*blink
   earTips[i].rotation.z=(1-2*i)*(.36+.025*sin(2.23*u+i)+.139*blink)
  }
  motes.forEach(([m,y],i)=>{
   m.position.y=y+.122*sin(u*.82+i)
   m.scale.setScalar(.56+.429*cos(u*1.51+i*13))
  })
 }
 animate(0,0,true)
 return {scene,camera,animate,resize}
}

;
// Planted in groups, leaving alternating gaps along the two edges of the road.
function makeMeadow(parent){
 const garden=G(parent),petals=[],shades=[],cache=new Map(),circle=2*pi
 let local=174
 const rnd=()=>((local=Math.imul(local,1664525)+1013904223>>>0)/4294967296)
 const between=(a,b)=>a+(b-a)*rnd(),choose=a=>a[Math.floor(rnd()*a.length)]
 const around=(origin,a,r,y)=>V(origin.x+sin(a)*r,origin.y+y,origin.z+cos(a)*r)
 const at=(x,z)=>V(x,altitude(x,z),z)
 const pigment=h=>{if(!cache.has(h))cache.set(h,new T.Color(h));return cache.get(h)}
 function face(a,b,c,h,j=h,k=h){
  petals.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
  for(let hex of [h,j,k]){let color=pigment(hex);shades.push(color.r,color.g,color.b)}
 }
 function stalk(a,b,r,c){
  for(let i=0;i<4;i++){
   let theta=i*pi/2,A=around(a,theta,r,0),B=around(a,theta+pi/2,r,0)
   let C=around(b,theta+pi/2,r*.72,0),D=around(b,theta,r*.72,0)
   face(A,B,C,c);face(A,C,D,c)
  }
 }
 const jade=['#348852','#5ba149','#709e3d','#338869','#549447']
 function leaf(a,b,ang,width,c){
  let p=a.clone().lerp(b,.59),m=p.clone()
  p.y+=width*.57
  const l=around(m,ang-pi*.5,width,0),r=around(m,ang+pi*.5,width,0)
  face(a,l,p,'#28683b',c,c);face(a,p,r,'#266337',c,c)
  face(p,l,b,c,c,'#a4c846');face(p,b,r,c,'#9ac456',c)
 }
 function rosette(p,len,n){
  for(let i=0;i<n;i++){
   let a=i*2.4+.2,h=len*between(.32,.9),r=len*between(.29,.81)
   leaf(p,around(p,a,r,h),a,.19*len,choose(jade))
  }
 }
 function fern(p,size){
  for(let j=0;j<7;j++){
   let a=2.399*j, r=between(.35,1.05)*size,h=size*between(.32,.64)
   const point=u=>around(p,a,r*u,h*Math.sin(u*2.25))
   let last=p
   for(let i=1;i<=6;i++){
    const u=i/6,b=point(u),l=(.85-.55*u)*.39*size
    stalk(last,b,.014*size,'#94b948')
    for(let d of [-1,1]){
     const aa=a+d*1.04,tip=around(b,aa,l,l*.54)
     const mid=around(b,aa,l*.51,l*.24),lo=around(mid,aa-1.57,.046*size,0),hi=around(mid,aa+1.57,.046*size,0)
     face(b,lo,tip,'#2a8a5f','#46ad62','#92ca46')
     face(b,tip,hi,'#2a8a5f','#92ca46','#329051')
    }
    last=b
   }
  }
 }
 function flower(p,h,r,palette){
  const sunny=palette==='gold',a=between(0,circle)
  const center=around(p,a,h*.21,h)
  stalk(p,center,sunny?.028:.014,'#53833c')
  for(let i=0;i<(sunny?4:2);i++){
   let b=p.clone().lerp(center,.25+i*.13),theta=a+i*2.51
   leaf(b,around(b,theta,h*.28,h*.11),theta,h*.081,'#6ca443')
  }
  const normal=V(between(-.54,.48),sunny?between(.42,.87):between(.71,1.6),between(.56,1.05)).normalize()
  const axisX=V().crossVectors(V(0,1,0),normal).normalize(),axisY=V().crossVectors(normal,axisX)
  function petal(ang,k,lift){
   return center.clone().addScaledVector(axisX,k*r*cos(ang)).addScaledVector(axisY,k*r*sin(ang)).addScaledVector(normal,r*lift)
  }
  let petalsN=sunny?12:palette==='blue'?5:7
  const [tip,bud,core]=sunny?['#ffda3e','#ed7b16','#803719']:palette==='blue'?['#d8cfff','#7856de','#fff6ae']:palette==='peach'?['#ffbf9e','#ee5045','#ffcb42']:['#fffde4','#ffdc9e','#ff9d14']
  for(let j=0;j<petalsN;j++){
   const b=a+circle*j/petalsN,spread=pi/petalsN,k=between(.89,1.08)
   let u=petal(b,.16,0),left=petal(b-.95*spread,.68,.12),right=petal(b+.95*spread,.68,.12)
   const B=petal(b-spread*.44,k,.18),C=petal(b+spread*.44,k,.18),D=petal(b,.65,.035)
   face(u,left,D,bud,tip,tip);face(u,D,right,bud,tip,tip)
   face(left,B,D,tip);face(B,C,D,tip);face(D,C,right,tip)
   const coreR=sunny?.46:.31
   face(petal(b,coreR,.086),petal(b+2*spread,coreR,.086),petal(0,0,.32),core,core,sunny?'#cb741a':'#fff069')
  }
 }
 function patch(x,z,r,count,type){
  let p=at(x,z)
  for(let i=0;i<count;i++){
   const a=2.4*i,d=r*Math.sqrt(i/count),q=around(p,a,d,0)
   if(Math.hypot(q.x,q.z-17)<4.41||q.x< -3.34||Math.abs(q.x-pathX(q.z))<2.12)continue
   q.y=altitude(q.x,q.z)-.046
   let k=between(.72,1.24)
   rosette(q,.38*k,5)
   const gold=type==='gold'&&i<4
   flower(q,(gold?1.08:.52)*k,(gold?.329:.152)*k,gold?'gold':type==='gold'||i%5===2?'cream':type)
  }
 }
 for(let cluster of [
  [-2.83,1.5,.77,9,'gold'],[-2.55,2.54,.55,6,'cream'],[-2.56,6.42,.52,7,'blue'],
  [-2.75,9.12,.77,9,'cream'],[-2.67,11,.42,4,'blue'],[-2.89,12.74,.6,8,'peach'],
  [-2.49,15.5,1.11,14,'cream'],[-2.78,16.43,.81,8,'gold'],[-2.61,19.87,.82,10,'blue'],
  [3.74,.22,1.18,14,'cream'],[4.42,2.32,.71,8,'peach'],[4.84,3.36,.91,10,'gold'],
  [3.18,7.34,.91,9,'blue'],[3.96,8.4,.77,8,'cream'],[3.5,11.48,1.15,13,'gold'],
  [4.89,12.12,.81,9,'cream'],[3.94,14,.61,5,'peach'],[4.3,15.85,.52,7,'cream'],
  [5.55,17.56,1.11,13,'blue'],[3.76,19.4,.84,10,'cream'],[7.7,16.1,.98,10,'gold'],
  [6.45,8.35,.89,9,'peach'],[8.66,3.02,1.42,17,'cream']
 ])patch(...cluster)
 for(let [x,z,s] of [[-2.8,.44,.78],[-2.8,8.4,.93],[-2.94,14.47,.76],[-2.58,18.4,1.06],[4.44,10.37,1.28],[3.66,8.88,.7],[5.61,14.28,1.34],[4.16,18.15,1.04],[7.86,6.37,.92],[4.03,1.06,.81]]){
  fern(at(x,z),s)
  for(let i=0;i<3;i++){
   let xx=x+(x<0?-1:1)*between(.22,.7),zz=z+between(-.58,.64)
   const w=s*between(.23,.62)
   let stone=ball(garden,xx,altitude(xx,zz)-w*.16,zz,w,w*.73,w*.81,choose(['#95a4a0','#9facc1','#758f97','#a1aaa0']))
   stone.rotation.y=rnd()*pi
  }
 }
 for(let i=0;i<760;i++){
  let z=between(-.25,21),x=pathX(z)+(rnd()<.5?-1:1)*between(1.94,4.45)
  if(x< -3.36||Math.abs(z-5)<1.52)continue
  const p=at(x,z);p.y-=.046
  const h=between(.14,.46)
  for(let j=0;j<6;j++){
   let a=j*2.4+x,v=around(p,a,h*between(.14,.62),h*between(.64,1.22))
   let u=around(p,a,h*.21,0)
   face(around(u,a-1.57,.023,0),around(u,a+1.57,.023,0),v,'#497832','#5e9d45',choose(['#cee85a','#c6da5c','#95cf41']))
  }
 }
 const sign=G(garden,3.45,altitude(3.45,6.94),6.94)
 sign.rotation.set(0,-.21,-.06)
 cyl(sign,0,.92,0,.097,2.08,'#73401f',.89,7)
 cyl(sign,0,1.95,0,.126,.096,'#d6a05a',1,7)
 cyl(sign,0,2.044,0,.108,.129,'#99633a',.21,7)
 for(let i=0;i<3;i++)cyl(sign,0,1.05+i*.044,0,.114,.042,'#ffda8b',1,7)
 box(sign,0,1.51,.12,1.32,.47,.13,'#8e4821')
 box(sign,0,1.51,.193,1.2,.39,.026,'#c87a39')
 // A white-painted arrow toward the door and a small acorn crest.
 box(sign,-.175,1.51,.214,.43,.064,.027,'#fff4c1')
 for(let d of [-1,1]){
  box(sign,-.336,1.51+d*.05,.221,.17,.063,.023,'#fff5d0').rotation.z=d*.74
  ball(sign,d*.565,1.51,.209,.027,.027,.026,'#654a41')
 }
 ball(sign,.3,1.47,.22,.098,.117,.045,'#ffdd83')
 ball(sign,.3,1.55,.23,.129,.067,.05,'#6b351c')
 leaf(V(.3,1.59,.227),V(.44,1.68,.224),0,.049,'#abc241')
 const planes=new T.BufferGeometry()
 planes.setAttribute('position',new T.Float32BufferAttribute(petals,3))
 planes.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 planes.computeVertexNormals()
 garden.add(new T.Mesh(planes,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})))
 bake(garden,true)
 const butterflies=[]
 for(let [x,z,c] of [[-2.38,15.3,'#f99722'],[3.32,10.5,'#65ecff'],[3.85,11.03,'#ffba2b'],[-2.74,1.8,'#ffaf27'],[2.7,2.2,'#77dfff']]){
  const b=G(parent),wings=[]
  for(let side of [-1,1]){
   const wing=G(b)
   for(let j=0;j<2;j++){
    const r=j?.1:.15,a=side*(j?.096:.128),y=j?.064:-.081
    const border=ball(wing,a,0,y,r,.022,r*.74,'#302842')
    border.rotation.y=side*(j?.42:-.57)
    const cell=ball(wing,a,.003,y,r*.78,.027,r*.55,c,true)
    cell.rotation.y=border.rotation.y
   }
   bake(wing)
   wings.push(wing)
  }
  butterflies.push({b,wings,x,z,y:altitude(x,z)+1.22})
 }
 return (t,reduced)=>{
  let u=reduced?0:t
  for(const {b,wings,x,z,y} of butterflies){
   let phase=x*7+z
   b.position.set(x+.85*cos(phase+u*1.17),y+.43*sin(phase+u*2.08),z+.62*sin(phase+u*1.4))
   b.rotation.set(.21,phase-u*1.24,.36*sin(phase+u*1.6))
   wings[1].rotation.z=.64+.62*sin(phase+u*17.7)
   wings[0].rotation.z=-wings[1].rotation.z
  }
 }
}

;
// The mill is its own local frame. The wheel, skiff and birds move independently.
function makeMill(parent){
 const angle=.255,root=G(parent,-12,0,-6),g=G(root)
 root.rotation.y=angle
 const oak='#954027',beam='#68313a',light='#e5984c',wood='#b65d2e',pine='#197e82',glass='#263852',wall='#ffedbb',gold='#ffc140',stone=['#837987','#a29897','#cab1a0','#857787'],tile=['#dc3924','#f25c25','#f88337','#e24924','#c83821']
 const bar=(obj,a,b,r,c)=>taper(obj,V(...a),V(...b),r,r,c,8)
 function hit(x,z,r,h){fence(-12+x*cos(angle)+z*sin(angle),-6+z*cos(angle)-x*sin(angle),r,-1,h)}
 hit(-1.04,0,2.62,5.7);hit(1.08,0,2.64,5.7);hit(-1.45,3.03,2.17,4.05);hit(0,0,2.13,6.87)
 // Rubble footing, butter-colored plaster and mortise beams.
 box(g,0,0,0,5.7,1.92,4.55,'#746376')
 for(let j=0;j<3;j++)for(let k=0;k<8;k++){
  const s=j%2?.23:0
  box(g,-2.54+k*.715+s,.02+j*.36,2.25,.684,.336,.29,stone[(j+3*k)%4])
 }
 box(g,0,2.55,0,5.44,3.50,4.35,wall)
 for(let i=0;i<9;i++)box(g,0,4.43+i*.25,0,5.52-i*.607,.28,4.33,wall)
 for(const side of [-1,1]){
  for(const x of [-2.68,.38,2.68])box(g,x,2.52,side*2.16,.19,3.6,.2,beam)
  for(const h of [.88,4.26])box(g,0,h,side*2.18,5.7,.22,.24,oak)
  for(const x of [-1.31,1.31])box(g,x,4.94,side*2.19,.15,1.40,.16,oak)
  for(const z of [-2,-.03,2])box(g,side*2.7,2.55,z,.18,3.45,.17,beam)
  for(const h of [.88,3.86])box(g,side*2.72,h,0,.17,.2,4.58,oak)
  const end=G(g,0,0,side*2.25);end.rotation.y=side===1?0:pi
  cyl(end,0,5.24,0,.697,.17,oak,1,24).rotation.x=pi/2
  cyl(end,0,5.24,.094,.56,.06,glass,1,24).rotation.x=pi/2
  hoop(end,0,5.24,.17,.52,gold)
  for(let j=0;j<2;j++)box(end,0,5.24,.174,1.08,.065,.073,light).rotation.z=pi*j/2
  for(const depth of [-1.04,1.04]){
   const w=G(g,side*2.78,2.49,depth);w.rotation.y=side*pi/2
   box(w,0,0,0,1.14,1.49,.1,oak)
   box(w,0,0,.065,.88,1.28,.09,pine)
   for(const d of [-1,1]){
    box(w,d*.21,.32,.1,.34,.46,.06,'#ffe697',true)
    box(w,d*.21,-.29,.1,.34,.49,.06,'#ffb343',true)
    box(w,d*.76,0,.06,.37,1.28,.15,pine)
    for(let j=0;j<6;j++)box(w,d*.76,-.49+j*.19,.145,.3,.057,.07,'#6ac4a9')
   }
   box(w,0,-.78,.18,1.62,.17,.51,wood)
   for(let j=0;j<7;j++){
    ball(w,(j-3)*.18,-.6,.24,.18,.21,.21,j%2?'#71ae42':'#84c541')
    ball(w,(j-3)*.18,-.42+.09*cos(j*2),.28,.093,.108,.098,j%3?'#fff0bd':'#f25255')
   }
  }
 }
 // Overlapping courses of clay shingles on each pitch, with tile crests.
 for(const sign of [-1,1]){
  const roof=G(g,0,6.86,0)
  roof.rotation.z=-sign*.738
  box(roof,sign*2.26,0,0,4.62,.25,5.46,beam)
  for(let j=0;j<8;j++){
   for(let k=0;k<10;k++){
    const z=(k-4.5)*.535
    box(roof,(j*.55+.375)*sign,.23,z,.737,.135,.524,tile[(j*2+k*2+k*j*7)%5]).rotation.z=-sign*.093
    box(roof,(j*.55+.375)*sign,.28,z+.242,.736,.143,.094,'#ef6830').rotation.z=-sign*.093
   }
  }
  for(const d of [-1,1]){
   box(roof,sign*2.25,-.025,2.71*d,4.73,.33,.145,wood)
   box(roof,sign*2.25,.105,2.795*d,4.72,.096,.068,light)
  }
 }
 for(let i=0;i<12;i++)cyl(g,0,7.12,(i-5.5)*.46,.209,.448,i%2?'#f57433':'#ee5727',1,8).rotation.x=pi/2
 box(g,-1.42,6.53,-1.02,.72,2.12,.77,'#be6551')
 for(let j=0;j<5;j++)box(g,-1.42+(j%2?.12:-.12),6.26+j*.26,-.635,.41,.125,.086,'#f39765')
 box(g,-1.42,7.58,-1.02,1.04,.23,1.04,wall)
 box(g,-1.42,7.74,-1.02,.71,.15,.77,beam)
 // Painted door and awning.
 box(g,1.55,1.95,2.25,1.64,2.32,.26,beam)
 for(let i=0;i<7;i++)box(g,1.55+(i-3)*.194,1.94,2.414,.178,2.16,.12,i%2?pine:'#268d87')
 for(const h of [1.3,2.57])box(g,1.03,h,2.49,.52,.115,.07,beam)
 ball(g,2.02,1.88,2.55,.108,.104,.105,gold)
 box(g,1.53,2.54,2.51,.474,.474,.07,'#ffda77',true).rotation.z=pi/4
 for(let i=0;i<7;i++){
  const x=.57+i*.33,c=i%2?'#fff2cf':'#ed532a'
  box(g,x,3.52,2.75,.33,.118,1.23,c).rotation.x=.25
  cyl(g,x,3.334,3.33,.172,.123,c,1,12).rotation.x=pi/2
 }
 for(const x of [.67,2.4])bar(g,[x,2.83,2.33],[x,3.31,3.22],.053,oak)
 // Flanged wheel with open spokes, bright iron bolts and scoops.
 const wheel=G(root,-1.45,1.928,3.117)
 for(const side of [-1,1]){
  const rail=G(wheel,0,0,side*.385)
  for(let i=0;i<16;i++){
   const a=i*pi/8,seat=G(rail);seat.rotation.z=a
   box(seat,0,1.824,0,.774,.213,.19,i%2?wood:'#c76a37')
   box(seat,0,1.96,0,.795,.064,.194,beam)
   if(i%2===0)box(seat,0,.926,0,.183,1.68,.113,oak)
   ball(seat,0,1.82,.112*side,.071,.071,.046,gold)
   if(side>0)box(seat,0,2.014,-.386,.108,.434,1.08,light).rotation.z=.21
  }
 }
 for(const [r,d,z,c] of [[.24,1.73,0,oak],[.484,1.05,0,beam],[.319,.26,.59,light],[.19,.086,.744,gold]])cyl(wheel,0,0,z,r,d,c,1,12).rotation.x=pi/2
 bake(wheel,true)
 // Finger pier and mooring cleats.
 for(let j=0;j<16;j++){
  const z=2.55+j*.391
  box(g,1.66,.755,z,1.96+.066*sin(j),.158,.377,[wood,'#ce7942','#d68846','#d57a42'][j%4])
  for(let x of [.97,2.35])cyl(g,x,.84,z,.037,.017,beam,1,6)
 }
 for(let side of [-1,1]){
  const x=1.66+side*.925
  box(g,x,.54,5.51,.235,.242,6.36,beam)
  for(let i=0;i<4;i++){
   const z=2.91+1.783*i
   cyl(g,x,.35,z,.133,1.82,oak,1,9)
   cyl(g,x,1.11,z,.154,.13,wall,1,9)
   cyl(g,x,1.255,z,.119,.023,light,1,9)
   if(side>0&&i<3){
    for(let j=0;j<5;j++)bar(g,[x,1.13-.18*sin(j*pi/5),z+.357*j],[x,1.13-.18*sin((j+1)*pi/5),z+.357*(j+1)],.029,'#f3c788')
   }
  }
 }
 const lamp=G(g,2.57,0,8.23)
 cyl(lamp,0,1.78,0,.085,1.44,wood)
 cyl(lamp,0,2.51,0,.252,.14,beam,1,6)
 cyl(lamp,0,2.81,0,.19,.5,'#ffe88f',1,6,true)
 cyl(lamp,0,3.16,0,.334,.265,'#25707b',.18,6)
 ball(lamp,0,3.36,0,.086,.086,.086,gold)
 hit(2.57,8.23,.53,3.35)
 bake(g,true)
 // White skiff with turquoise strakes, two seats, a pair of oars and a red buoy.
 const boat=G(root,-.19,.083,6.44)
 for(const [y,s,c] of [[0,.92,pine],[.13,1.0,wall],[.245,1.05,'#318f8b'],[.292,.86,wood]]){
  const hull=cyl(boat,0,y,0,s*.59,.192,c,1.066,10)
  hull.scale.z=s*1.55
 }
 for(let z of [-.59,.43])box(boat,0,.44,z,1.07,.12,.224,'#f7ad60')
 for(let side of [-1,1]){
  bar(boat,[side*.4,.51,-.59],[side*.72,.22,1.45],.038,wood)
  box(boat,side*.71,.242,1.336,.162,.086,.485,light).rotation.y=side*.183
 }
 hoop(boat,0,.504,.42,.27,'#fc5339').rotation.x=pi/2
 bake(boat,true)
 // Ducklings follow a shallow arc nearby.
 const flock=G(parent,-15,-.046,4.35),birds=[]
 for(let i=0;i<4;i++){
  const bird=G(flock),c=i?'#ffd349':'#fff8cf'
  bird.scale.setScalar(i?.64:1)
  ball(bird,0,.151,0,.467,.263,.29,c)
  ball(bird,.293,.45,0,.257,.246,.228,c)
  ball(bird,.545,.405,0,.145,.073,.145,'#f57922')
  for(let s of [-1,1]){
   ball(bird,.371,.493,s*.209,.045,.05,.041,'#1c2544')
   ball(bird,-.095,.188,s*.236,.265,.125,.09,i?'#ee8d25':'#ffe3a1')
  }
  bake(bird);birds.push(bird)
 }
 const spray=Array.from({length:12},()=>ball(root,0,0,0,.038,.059,.039,'#c8ffff',true))
 return (time,reduced)=>{
  const t=reduced?0:time
  wheel.rotation.z=t*.39
  boat.position.y=.083+.036*sin(t*2.17)
  boat.rotation.z=.056*sin(t*1.8);boat.rotation.y=-.103+.058*sin(t*.79)
  birds.forEach((bird,i)=>{
   const a=t*.35-i*.37
   bird.position.set(2.34*sin(a),.018*sin(a*14),1.66*cos(a))
   bird.rotation.y=Math.atan2(1.66*sin(a),2.34*cos(a))
  })
  spray.forEach((s,i)=>{
   const u=(t*1.21+i*.395)%1
   s.position.set(-.59+u*(.71+.24*sin(i*11)),u*(1-u)*(1.65+.47*sin(i*4)),3.17+sin(i*8)*(.4+.31*u))
   s.scale.setScalar(.064*(1-u*u))
  })
 }
}

;
// A small paved clearing. Coordinates are local to the opening garden.
function makeGarden(parent){
 const g=G(parent),{cos,sin,exp,hypot,max,min,PI}=Math
 let state=190204
 const rnd=(lo=0,hi=1)=>lo+(hi-lo)*((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const choose=a=>a[Math.floor(rnd(0,a.length))]
 const ink='#312141',indigo='#41395d',brass='#bf632e',gold='#ffb738',ivory='#fff4c5'
 const P=[],C=[]
 const tri=(a,b,c,u,v=u,w=u)=>{P.push(...a,...b,...c);C.push(u.r,u.g,u.b,v.r,v.g,v.b,w.r,w.g,w.b)}
 const tint=c=>new T.Color(c)
 const leaf=(p,t,s,w,h,c)=>{
  const [x,y,z]=p,a=sin(t),b=cos(t)
  const tip=[x+a*s,y+h,z+b*s], l=[x+a*s*.54-b*w,y+h*.66,z+b*s*.54+a*w],r=[x+a*s*.54+b*w,y+h*.66,z+b*s*.54-a*w]
  const mid=[x+a*s*.52,y+h*.72+w*.4,z+b*s*.52],shade=c.clone().multiplyScalar(.42)
  tri(p,mid,l,shade,c,c);tri(l,mid,tip,c);tri(p,r,mid,shade,c,c);tri(r,tip,mid,c)
 }
 function nug(g,x,y,z,w,h,d,c,f=false){
  return shape(g,'gardenRock',()=>new T.IcosahedronGeometry(1,0),c,x,y,z,w,h,d,f)
 }
 // Lay irregular flagstones by intersecting bisectors with the circle.
 const lawn=(x,z)=>max(-.75*x-.52*z-1.17+.22*cos(3*z)+.16*sin(4*x),-z-2.56+.24*sin(x*2),x*.62-z*.82-2.8,-x+.32*z-2.86+.21*sin(z*3),.69*x+.85*z-3.63+.14*cos(3*x))
 const limit=4.245,centres=[]
 for(let i=-6;i<=6;i++)for(let j=-7;j<=7;j++){
  const x=(i+(j%2)*.48)*.82+rnd(-.16,.16),z=j*.69+rnd(-.16,.16)
  if(hypot(x,z)<5.1)centres.push([x,z])
 }
 const edge=Array.from({length:112},(_,i)=>[limit*sin(i*PI/56),limit*cos(i*PI/56)])
 const rock=['#ffbc75','#ffbf76','#ffc785','#ffcb85','#ffc582','#ffc982','#fbb371','#ffcc90']
 const moss=['#94b432','#849d27','#6c9536','#89b534','#a3bf32']
 cyl(g,0,.006,0,limit,.01,'#cd834e',1,96)
 for(const [x,z] of centres){
  let poly=edge
  for(const [xx,zz] of centres){
   const dx=xx-x,dz=zz-z,q=dx*dx+dz*dz
   if(!q||q>6)continue
   let n=[]
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length]
    const p=(a[0]-x)*dx+(a[1]-z)*dz-q*.5,t=(b[0]-x)*dx+(b[1]-z)*dz-q*.5
    if(p<=0)n.push(a)
    if((p<=0)!==(t<=0))n.push([a[0]+(b[0]-a[0])*p/(p-t),a[1]+(b[1]-a[1])*p/(p-t)])
   }
   poly=n
  }
  if(poly.length<3)continue
  const centre=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0])
  const [mx,mz]=centre,d=lawn(mx,mz),bed=d>.1
  const y=bed?rnd(.09,.15):rnd(.052,.072)
  const tone=tint(choose(bed?moss:rock)).multiplyScalar(1-.47*exp(-((mx+1.78)**2+(mz+1.79)**2)/2)-.35*exp(-((mx-2.25)**2+(mz+1.8)**2)/.68))
  const bevel=tone.clone().multiplyScalar(.92),shade=tone.clone().multiplyScalar(.58)
  const point=(a,k,y)=>[mx+(a[0]-mx)*k,y,mz+(a[1]-mz)*k]
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],A=point(a,.937,y),B=point(b,.937,y),L=point(a,.988,y-.02),R=point(b,.988,y-.02),U=point(a,1,.009),W=point(b,1,.009)
   tri([mx,y,mz],A,B,tone);tri(A,L,R,bevel);tri(A,R,B,bevel);tri(L,U,W,shade);tri(L,W,R,shade)
  }
 }
 for(let i=0;i<2600;i++){
  const x=rnd(-4,4),z=rnd(-4,3.5),d=lawn(x,z)
  if(hypot(x,z)>3.88||d<-.09)continue
  if(i%6===0){
   const a=rnd(.1,.25)
   nug(g,x,.11,z,a,a*.68,a*.85,choose(['#537937','#729f37','#89a534'])).rotation.y=rnd(0,5)
  }
  const t=rnd(0,6),v=rnd(.18,.48)
  for(let j=0;j<4;j++){
   const phi=t+j*1.68,w=rnd(.024,.068)
   const b=[x+sin(phi)*.09,.065,z+cos(phi)*.09],tip=[x+sin(phi)*rnd(.1,.26),rnd(.65,1.1)*v+.115,z+cos(phi)*rnd(.1,.26)]
   tri([b[0]-w*cos(phi),b[1],b[2]+w*sin(phi)],[b[0]+w*cos(phi),b[1],b[2]-w*sin(phi)],tip,tint('#4b6a35'),tint('#668421'),tint(choose(['#b0cb30','#f2d83e','#d2de43','#96bf38'])))
  }
  if(i%11===0){
   const k=rnd(.035,.067),h=v+.15,petal=tint(choose(['#fff6be','#fff2c5','#fcc034','#ff9576']))
   tri([x-.019,.1,z],[x+.019,.1,z],[x,h,z],tint('#486c35'))
   for(let j=0;j<6;j++)leaf([x,h,z],j*1.047+t,k*1.48,k*.51,k*.74,petal)
   nug(g,x,h+.025,z,k*.55,k*.55,k*.55,'#ffb834',true)
  }
 }
 for(let i=0;i<85;i++){
  const x=rnd(-3.1,3),z=rnd(-2.4,3.4)
  if(hypot(x,z)>3.8||lawn(x,z)>-.15||hypot(x,z)<1.1)continue
  if(i%4===0)nug(g,x,.081,z,.127,.057,.077,choose(['#e79358','#fac48a','#fff1c2']))
  else leaf([x,.076,z],rnd(0,6),rnd(.059,.16),rnd(.019,.049),.012,tint(choose(['#ff8668','#ff8c68','#ffb467','#fa7b6a','#ffedad'])))
 }
 // Carved wood and a six-pane lantern with a crescent brass finial.
 const lamp=G(g,-2.77,0,.7)
 shadow(g,-2.77,.16,.7,1.48,1)
 for(const [h,r,d,f,c,n] of [[.153,.31,.28,.88,indigo,7],[.33,.27,.08,.8,brass,8],[.394,.225,.063,.95,gold,8],[.446,.214,.06,.76,ink,8]])
  cyl(lamp,0,h,0,r,d,c,f,n)
 const pole=[[0,.44,0,.173],[.06,.65,-.04,.143],[-.039,.963,.017,.131],[.009,1.22,0,.114]]
 for(let j=1;j<pole.length;j++){
  const a=pole[j-1],b=pole[j]
  taper(lamp,V(...a),V(...b),a[3],b[3],'#aa4e32',7)
 }
 for(let i=0;i<19;i++){
  const a=i*.42,h=.42+.037*i,xx=.05*sin(i*.33)
  const q=t=>V(xx+sin(t)*.159,h+(t-a)*.09,cos(t)*.159)
  taper(lamp,q(a),q(a+.42),.02,.02,'#556f3e',5)
  if(i%2===0)leaf([q(a).x,h,q(a).z],a+.51,.155,.07,.075,tint(i%4?'#9cc337':'#77ae41'))
 }
 for(const [h,r,d,f,c] of [[1.185,.153,.11,1,gold],[1.26,.183,.13,1.84,indigo],[1.34,.337,.063,.97,gold],[1.393,.298,.054,1,ink],[1.692,.28,.56,1.26,'#ffe781'],[1.974,.387,.076,1,ink],[2.035,.421,.057,1.06,gold],[2.134,.453,.16,.344,indigo],[2.216,.162,.036,.81,brass],[2.25,.105,.06,.64,gold]]){
  const o=cyl(lamp,0,h,0,r,d,c,f,6,h===1.692);o.rotation.y=PI/6
 }
 for(let j=0;j<6;j++){
  const a=(j+.5)*PI/3,q=(t,r,y)=>V(sin(t)*r,y,cos(t)*r)
  taper(lamp,q(a,.279,1.39),q(a,.362,1.969),.03,.037,brass,5)
  taper(lamp,q(a,.446,2.057),q(a,.155,2.214),.018,.012,gold,5)
  const s=G(lamp);s.rotation.y=a-PI/6
  box(s,0,1.685,.29,.123,.123,.021,brass).rotation.z=.785;box(s,0,1.689,.306,.063,.063,.012,ivory,true).rotation.z=.785
  for(const k of [-1,1]){
   taper(s,V(.153*k,1.411,.248),V(0,1.51,.268),.014,.015,brass,5)
   taper(s,V(.17*k,1.969,.302),V(0,1.861,.3),.014,.015,brass,5)}
 }
 for(let j=0;j<12;j++){
  const arc=i=>{let t=PI*(.27+i*1.46/12);return V(.098*cos(t),2.373+.098*sin(t),0)}
  const width=i=>.003+.026*sin(i*PI/12)
  taper(lamp,arc(j),arc(j+1),width(j),width(j+1),gold,6)
 }
 shine(lamp,0,1.698,.329,1.36,'#ff9330',.75)
 shine(lamp,0,1.685,.345,.56,'#ffb431',.61)
 // Different leather bindings, raised corners and a little flask of captured sky.
 const desk=G(g,2.58,0,-1.56);desk.rotation.y=-.28
 shadow(g,2.25,.16,-1.8,1.93,1.42)
 for(const dx of [-1,1])for(const dz of [-1,1]){
  taper(desk,V(dx*.494,.061,dz*.329),V(dx*.375,.763,dz*.226),.067,.096,'#764135',7)
  if(dz>0)box(desk,dx*.46,.299,0,.068,.09,.592,'#905031')
 }
 box(desk,0,.631,0,1.019,.161,.583,'#773932')
 for(let j=-1;j<=1;j++)box(desk,0,.75,j*.267,1.34,.1,.258,j?'#b96432':'#d37833')
 for(let j=0;j<3;j++){
  const b=G(desk,-.143,.88+j*.157,.018);b.rotation.y=[.125,-.132,.32][j]
  const c=['#184355','#972f34','#3e255e'][j],w=.918-j*.131
  box(b,0,0,0,w-.047,.12,.477,'#ffe0a3')
  for(const s of [-1,1]){
   box(b,0,.068*s,0,w,.026,.524,c)
   box(b,.5*w*s-s*.062,.068*s,.193,.122,.034,.136,gold)
   box(b,s*w*.29,0,.281,.035,.146,.015,brass)
  }
  box(b,0,0,.249,w,.135,.055,c)
  box(b,0,0,.282,.063,.068,.015,gold).rotation.z=.785
 }
 const bottle=G(desk,.458,.81,.007)
 ball(bottle,0,.169,0,.166,.158,.166,'#26e9db',true)
 cyl(bottle,0,.325,0,.092,.123,'#45fdee',.7,9,true)
 cyl(bottle,0,.367,0,.092,.047,gold,1,10)
 cyl(bottle,0,.423,0,.062,.072,'#91482e',1.27,7)
 nug(bottle,-.064,.204,.131,.035,.044,.02,'#e1fff9',true)
 shine(bottle,0,.187,.138,.702,'#21f6fe',.55)
 for(const [x,z,s] of [[-2.98,-.572,.81],[-3.336,-.236,.5],[-1.778,-.688,.51]]){
  const g1=G(g,x,.114,z);g1.scale.setScalar(s)
  cyl(g1,0,.231,0,.139,.419,'#ffedac',.7,8)
  ball(g1,0,.395,0,.348,.066,.348,'#fff3cd')
  ball(g1,0,.496,0,.354,.213,.354,'#f33825')
  for(let j=0;j<7;j++)nug(g1,.274*sin(j*.9),.614,.274*cos(j*.9),.063,.047,.065,ivory)
  nug(g1,0,.695,0,.083,.03,.09,ivory)
 }
 for(let i=0;i<54;i++){
  const u=rnd(0,TAU),r=rnd(1.4,4.04),x=r*cos(u),z=r*sin(u)
  if(lawn(x,z)>.02)continue
  const scale=rnd(.04,.092)
  const o=nug(g,x,.081,z,scale,.016,.5*scale,choose(['#f78649','#ff9d67','#ca6027','#df7544','#fff1b5']))
  o.rotation.y=rnd(0,TAU)
 }
 arrays(g,P,C,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}))
 return g
}

;
// A wind-trained, flowering maple. Branch ridges and multi-tiered leaf sprays are in tree space.
function makePetalTree(parent,x,y,z,scale=1,variant=0){
 const g=G(parent,x,y,z),wood=G(g),hero=variant===0
 g.scale.setScalar(scale)
 let salt=(63473+variant*6735+Math.floor(x*73+z*11)*(hero?0:1))>>>0
 const rnd=()=>((salt=(Math.imul(1664525,salt)+1013904223)>>>0)/4294967296)
 const r=(a,b)=>a+(b-a)*rnd(),ang=()=>TAU*rnd()
 const colors=[
  [0x2e485e,0x7a3263,0xc03b71,0xf55168,0xff756b,0xff976b,0xffcc86],
  [0x274551,0x586139,0x8a9925,0xbdbd24,0xf8cd3f,0xffdf51,0xffed85],
  [0x24415c,0x17656e,0x199177,0x38bd83,0x84d665,0xb9df56,0xe6ef83]
 ][variant].map(t=>new T.Color(t))
 const bPos=[],bCol=[]
 // Twist each longitudinal strip a little around the direction of growth.
 function bough(ctrl,n=7){
  const ribs=Array.from({length:n},()=>[r(.84,1.12),new T.Color([0x683143,0x793746,0x533046,0x814043,0x6f3d43][Math.floor(rnd()*5)])])
  const p=ctrl.map(([i,j,k])=>V(i,j,k))
  let prev,side=V(0,0,1)
  for(let i=0;i<ctrl.length;i++){
   const axis=p[Math.min(i+1,p.length-1)].clone().sub(p[Math.max(i-1,0)]).normalize()
   if(Math.abs(side.dot(axis))>.98)side=V(0,1,0)
   const across=side.clone().cross(axis).normalize()
   side=axis.clone().cross(across).normalize()
   const ring=ribs.map(([w],j)=>{
    const a=j*TAU/n+i*.17,h=w*ctrl[i][3]
    return p[i].clone().addScaledVector(side,h*cos(a)).addScaledVector(across,h*sin(a))
   })
   if(prev)for(let j=0;j<n;j++){
    const k=(j+1)%n,c=ribs[j][1]
    triangle(bPos,bCol,prev[j],prev[k],ring[j],c)
    triangle(bPos,bCol,ring[j],prev[k],ring[k],c)
   }
   prev=ring
  }
 }
 bough([[0,-.14,0,.58],[.09,.25,.04,.48],[.04,.61,.1,.39],[-.24,1.24,.04,.34],[-.29,1.55,-.03,.31],[-.2,1.93,-.1,.295],[.06,2.34,-.2,.23],[.13,2.72,-.24,.2],[.06,3.01,-.24,.16],[-.42,3.39,-.2,.114],[-.77,4,.05,.084],[-.57,4.87,0,.028]],12)
 bough([[-.24,1.61,0,.249],[-.56,1.99,.11,.192],[-1.17,2.26,.17,.146],[-1.43,2.58,.09,.114],[-1.43,3,-.04,.096],[-1.83,3.39,-.12,.043],[-1.86,3.87,-.18,.015]])
 bough([[-1.36,2.53,.12,.103],[-1.79,2.69,.46,.08],[-2.02,2.93,.61,.048],[-2.12,3.18,.68,.011]])
 bough([[-.96,2.2,.14,.11],[-1.07,2.55,.35,.081],[-.89,3.13,.56,.061],[-1.32,3.7,.71,.007]])
 bough([[-.16,2.04,-.09,.191],[.25,2.23,.19,.153],[.86,2.4,.29,.119],[1.13,2.6,.28,.095],[1.17,2.93,.16,.082],[1.43,3.51,.24,.036]])
 bough([[.8,2.39,.27,.077],[.81,2.69,.59,.057],[.54,3.45,.83,.02]])
 bough([[.15,2.71,-.24,.131],[.57,3.11,-.49,.09],[.53,3.62,-.61,.069],[.88,3.87,-.76,.02]])
 bough([[-.43,3.41,-.18,.089],[-.36,3.68,-.72,.072],[-.96,4.13,-1.15,.022]])
 for(let i=0;i<7;i++){
  const a=i*TAU/7,l=r(.73,1.2)
  const root=(d,h,w,wobble)=>[d*l*cos(a+wobble),h,d*l*sin(a+wobble),w]
  bough([root(.22,r(.24,.5),.19,0),root(.49,.16,.127,-.08),root(.79,.07,.08,.12),root(1,-.02,.031,.04)],6)
 }
 const trunk=arrays(g,bPos,bCol,painted(false,true))
 trunk.castShadow=trunk.receiveShadow=true
 // Moss cushions and shelf fungi growing from bark.
 for(let i=0;i<(hero?17:7);i++){
  const a=ang(),l=r(.41,.9),w=r(.1,.24)
  shape(wood,'ptMoss',()=>new T.DodecahedronGeometry(1),['#32816a','#649334','#98ba38'][i%3],cos(a)*l,.066,sin(a)*l,w,.57*w,.86*w)
 }
 if(hero){
  for(const [cx,cy,cz,w] of [[-.48,.97,.26,.15],[-.33,.86,.4,.113],[-.37,1.08,.36,.072],[.09,1.61,.09,.08]]){
   cyl(wood,cx,cy,cz,w,.042,'#fff1a7',.87,8)
   cyl(wood,cx,cy+.034,cz,.92*w,.043,'#ff7841',.36,8)
  }
  // Strands hung from side forks, with tiny amber drops and forked tassels.
  for(const [cx,cy,cz,len] of [[-1.73,2.69,.43,.8],[-1.4,2.58,.21,1.03],[.9,2.43,.32,.41]]){
   const h=cy-len
   cyl(wood,cx,h+len*.5,cz,.008,len,'#e5a95c',1,5)
   cyl(wood,cx,h+.075,cz,.047,.15,'#ffeda1',2.4,6,true)
   cyl(wood,cx,h+.193,cz,.113,.086,'#ffcf67',.54,6,true)
   cyl(wood,cx,h+.233,cz,.078,.05,'#b26838',.42,6)
   cyl(wood,cx,h+.017,cz,.058,.032,'#be5931',1,6)
   cyl(wood,cx,h-.078,cz,.031,.126,'#ff4d22',.36,6)
   shine(wood,cx,h+.11,cz,.99,'#ff8e26',.88)
  }
 }
 bake(wood,true)
 wood.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial)o.castShadow=o.receiveShadow=true})
 const pos=[],col=[],norm=[]
 // Each pad has its own top, shaded underside, edge sprays and hue variation.
 const pads=[
  [-.56,4.74,-.1,.76,.42,.72],[-1.26,4.43,-.13,.69,.47,.71],[-.95,4.24,-.96,.79,.56,.62],[.14,4.3,-.69,.8,.45,.76],
  [.15,4.25,.37,.63,.44,.66],[-.65,4.17,.76,.74,.51,.56],[.79,3.95,-.44,.66,.36,.68],
  [-1.82,3.96,-.33,.72,.39,.61],[-1.52,3.72,.54,.67,.39,.57],[-1.91,3.48,-.91,.63,.46,.55],
  [-2.23,3.28,.03,.56,.53,.74],[-2.09,3.11,.76,.47,.32,.39],[-1.25,3.4,-.37,.58,.43,.75],
  [-.93,3.34,.74,.48,.41,.53],[.65,3.58,.59,.68,.36,.63],[1.22,3.33,.04,.56,.45,.69],
  [1.15,3.23,.79,.46,.43,.51],[.36,3.29,-.93,.64,.4,.51],[-.17,3.85,.02,.67,.44,.71]
 ]
 const C=(q)=>{
  const t=between(q,0,5.999),j=t|0
  return colors[j].clone().lerp(colors[j+1],t-j)
 }
 for(const [a,b,c,u,v,w] of pads){
  const rosettes=hero?18:11
  for(let j=0;j<rosettes;j++){
   const az=2.4*j+sin(b*13),f=2*(j+.5)/rosettes-1,rad=Math.sqrt(1-f*f)
   const ox=cos(az)*rad,oz=sin(az)*rad
   const center=V(a+ox*u*.73,b+f*v*.72,c+oz*w*.76)
   const hue=2.65+(b-3.79)*1.23+f*1.54+oz*.33+r(-.63,.63)
   const count=hero?19:12
   for(let i=0;i<count;i++){
    const t=ang(),ct=cos(t),st=sin(t),m=Math.sqrt(rnd()),q=r(.77,1.35)*(hero?1:1.4)
    const p=center.clone().add(V(.263*ct*m,.17-m*m*.235+r(-.114,.114),.28*st*m))
    const slope=.44-m*.94+r(-.75,.64)
    const axis=V(ct*.11,slope*.122,st*.11).multiplyScalar(q)
    const side=V(-st*.073,r(-.05,.05),ct*.073).multiplyScalar(q)
    const bottom=p.clone().sub(axis),tip=p.clone().add(axis)
    const l=p.clone().add(side),h=p.clone().sub(side)
    const top=p.clone();top.y+=.045*q
    const base=hue+r(-.79,.94)+(p.y-center.y)*2
    const c1=C(base),c2=C(base+.82),c3=C(base-.72),c4=C(base+.19)
    triangle(pos,col,bottom,l,top,c3,c1,c4)
    triangle(pos,col,top,l,tip,c4,c1,c2)
    triangle(pos,col,h,bottom,top,c1,c3,c4)
    triangle(pos,col,h,top,tip,c1,c4,c2)
    // Bias toward the normal of the spray so individual leaves stay legible in dappled light.
    const n=V(.63*ox+ct*.28,.8+f*.43,.65*oz+st*.28).normalize()
    for(let k=0;k<12;k++)norm.push(n.x,n.y,n.z)
   }
  }
 }
 const leaves=arrays(g,pos,col,clearView(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),norm)
 leaves.castShadow=true
 // The leaf pads include their own occlusion to avoid dark pinholes on the crown.
 leaves.receiveShadow=false
 return g
}

;
// The stargazer’s wheelwright shop, leveled on cedar piles.
function makeGeodeCamp(parent){
 const g=G(parent),{sin,cos,PI}=Math
 const brass='#c0772f',gold='#ffc85a',navy='#283462',plum='#522e50',sky='#85fffc',cedar='#9b4936',ivory='#fff3b4'
 const x=22.9,z=-7.4,y=1.57,deck=G(g,x,y,z)
 let seed=357
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pin=(g,x,y,z,w,c)=>shape(g,'crystalStar',()=>new T.OctahedronGeometry(1),c,x,y,z,w*.64,w,w*.64,true)
 for(let i=-3;i<=7;i++){
  const u=i*.367
  box(deck,u,-.094,0,.351,.185,2.54,i%3?'#ce703e':'#e7894b')
  for(let k of [-1,1])cyl(deck,u,.005,k*.993,.023,.019,brass,1,6)
 }
 for(let k of [-1,1]){
  box(deck,.74,-.266,k,4.11,.25,.25,cedar)
  for(let i of [-1,.804,2.49]){
   let d=y-altitude(x+i,z+k)+.33
   box(deck,i,-d*.5-.22,k,.259,d,.26,'#793842')
   box(deck,i,-.459,k,.286,.097,.286,brass)
   if(i<2)taper(deck,V(i,-.82,k),V(i+.793,-.229,k),.084,.084,cedar,5)
  }
 }
 // Brass gimbal on a tripod, lacquered wooden legs with metal feet.
 for(let j=0;j<3;j++){
  const a=j*2*PI/3+.75
  const point=(h,r)=>V(sin(a)*r,h,cos(a)*r)
  taper(deck,point(.07,1.07),point(1.69,.23),.096,.162,cedar)
  for(const [v,w] of [[.07,.128],[.52,.131],[1.373,.167],[1.575,.18]])taper(deck,point(v,1.108-.52*v),point(v+.096,1.056-.52*v),w,w,brass)
  taper(deck,point(.4,.91),point(.623,0),.034,.034,gold)
 }
 for(const [h,r,d,c] of [[1.73,.466,.226,brass],[1.857,.469,.051,gold],[1.998,.264,.258,navy],[2.143,.353,.101,gold]])
  cyl(deck,0,h,0,r,d,c,1,12)
 const scope=G(deck,0,2.466,0)
 scope.rotation.set(.08,.4,.959,'YXZ')
 for(let [h,r,d,k,c] of [[-1.35,.149,.25,1,navy],[-1.214,.193,.055,1,gold],[-1.071,.184,.224,1,brass],[-.948,.259,.072,1,gold],[-.675,.243,.47,1,navy],[-.443,.34,.12,1.12,brass],[.348,.367,1.56,1.18,navy],[1.168,.474,.14,1,brass],[1.412,.475,.36,1.21,'#267282'],[1.606,.603,.129,1,gold],[1.679,.556,.052,1,plum],[1.713,.504,.033,1,sky]]){
  cyl(scope,0,h,0,r,d,c,k,16,c===sky)
 }
 for(let h of [-.36,-.274,.109,.805,.927,1.262])cyl(scope,0,h,0,.393+.049*h,.052,gold,1,16)
 for(let j=0;j<12;j++){
  const a=PI*j/6
  pin(scope,sin(a)*.41,.496,cos(a)*.41,j%2?.056:.138,ivory)
 }
 for(let k of [-1,1]){
  box(deck,0,2.303,k*.443,.183,.517,.09,brass)
  taper(deck,V(0,2.46,k*.38),V(0,2.46,k*.59),.221,.253,gold,12)
  taper(deck,V(0,2.46,k*.59),V(0,2.46,k*.68),.185,.115,brass,12)
 }
 shine(scope,0,1.73,0,1.99,'#43f6ff',.64)
 // A pocket guide to the constellations, pinned to a slanted lectern.
 const page=G(deck,.963,.862,.83)
 box(deck,.963,.435,.83,.15,.867,.145,cedar)
 page.rotation.x=.672
 box(page,0,0,0,.973,.061,.739,plum)
 box(page,0,.045,0,.894,.028,.674,ivory)
 box(page,0,.062,0,.807,.011,.588,navy)
 const stars=[[-.326,-.18],[-.23,.086],[-.08,.117],[.018,-.045],[.22,-.168],[.314,.067],[.151,.154]]
 for(let i=0;i<stars.length;i++){
  const [a,b]=stars[i]
  pin(page,a,.077,b,.06,gold)
  if(i)taper(page,V(...[stars[i-1][0],.075,stars[i-1][1]]),V(a,.075,b),.008,.008,ivory,5,true)
 }
 // A copper-roofed apothecary shelf. The jewel bottles sit above the cloth valance.
 const shop=G(deck,1.895,0,-.489);shop.rotation.y=-.239
 for(let k of [-1,1]){
  box(shop,.768*k,1.045,0,.103,2.09,.121,cedar)
  for(let yy of [.68,1.259,1.836])box(shop,.768*k,yy,0,.147,.094,.141,gold)
 }
 for(let h of [.658,1.216])box(shop,0,h,0,1.60,.081,.625,'#e48b41')
 box(shop,0,.357,0,1.435,.581,.531,'#207676')
 for(let j=0;j<7;j++){
  const a=(j-3)*.263,c=j%2?'#ffda81':'#e63439'
  box(shop,a,2.131,0,.27,.089,1.069,c).rotation.x=.14
  box(shop,a,1.965,.504,.265,.18,.069,c)
  cyl(shop,a,1.887,.509,.127,.067,c,1,10).rotation.x=PI/2
  if(j%2===0)pin(shop,a,.373,.284,.116,gold)
 }
 for(let i=0;i<10;i++){
  const u=(i%5-2)*.29,h=i<5?.715:1.268,d=['#ff446a','#7afcfc','#ac6dfa','#ffa636'][i%4],r=.096+roll()*.029
  ball(shop,u,h+.119,0,r,.119,r,d,true)
  cyl(shop,u,h+.242,0,r*.51,.134,d,1,8,true)
  cyl(shop,u,h+.319,0,r*.66,.063,brass,1,8)
  pin(shop,u-.029,h+.155,r,.025,ivory)
  if(i%4===1)shine(shop,u,h+.136,.134,.69,sky,.45)
 }
 fence(x,z,1.067,-1,y+3.02)
 fence(x+1.904,z-.421,.89,-1,y+2.167)
 for(const [cx,cz] of [[16.48,-7.67],[15.8,-6.8],[25.81,-6.54],[23.948,-5.522],[22.866,-5.639],[25.789,-8.586]]){
  const y=altitude(cx,cz),r=G(g,cx,y-.09,cz)
  for(let i=0;i<5;i++){
   let p=G(r,.35*sin(2.399*i),0,.35*cos(2.399*i)),h=.52+roll()*.93
   p.rotation.set(.218+roll()*.34,2.399*i,0,'YXZ')
   cyl(p,0,h*.4,0,.14,h*.8,i%2?'#454991':'#9655de',.89,5)
   cyl(p,0,h*.9,0,.125,h*.232,i%2?sky:'#ffbdff',0,5,true)
  }
  shine(r,0,.926,.08,1.623,'#8d7aff',.55)
  for(let i=0;i<28;i++){
   let a=i*2.399,b=.4+roll()*.66,dx=cx+sin(a)*b,dz=cz+cos(a)*b,t=altitude(dx,dz)
   if(i%5===0)shape(g,'campRock',()=>new T.IcosahedronGeometry(1,0),i%2?'#6d5c89':'#544979',dx,t,dz,.31,.256,.296)
   else for(let k=0;k<3;k++)taper(g,V(dx,t-.081,dz),V(dx+.265*sin(k*2),t+.14+.265*roll(),dz+.194*cos(k*2)),.054,.003,k===0?'#bed756':'#4c8f6c',3)
  }
 }
 bake(g,true)
 return g
}

;
// Moonlit clearing. Terrain, paths and the map share the same world coordinates.
const HX=2,HZ=-6.5,center=V(HX,3,HZ),radius=44
const dist=Math.hypot,pond=(x,z)=>dist((x+13)*.925,z-1.8)+.24*sin((z-1.8)*1.6)+.23*sin((x+13)*1.49)
const pathX=z=>.5+.82*sin(z*.43)
const border=(x,z)=>Math.min(abs(x-pathX(z)),abs(z-5-.9*cos(x*.51))*.95)
function altitude(x,z){
 const k=smooth((abs(x)-4)/7)*smooth((dist(x-HX,z-HZ)-6)/6)
 const y=k*(.58*sin(x*.46+z*.17)+.28*cos(z*.93)+.94+.8*cos(z*.43+x*.24))
 return y*smooth((pond(x,z)-9.2)/4)-.63*smooth((9.18-pond(x,z))/1.08)
}
const obstacles=[],items=[],trees=[]
const fence=(x,z,r,y1,y2)=>obstacles.push({x,z,r,y1,y2})
const theme=[
 {name:'晴光',top:0x3b91dd,low:0xfff6ce,mid:0x9deaff,fog:0x82cce5,h:0xdaebff,b:0xe5d5be,str:1.37,key:0xfff0d2,keyI:2.95,rim:0xfff3cd,rimI:.57,lights:.15},
 {name:'日落',top:0x6c76d9,low:0xffb27e,mid:0xffbda3,fog:0xb873a4,h:0xc9bfff,b:0xef9db0,str:1.53,key:0xffc578,keyI:3.45,rim:0xffb9b0,rimI:.98,lights:.57},
 {name:'月夜',top:0x282053,low:0xfd90af,mid:0x745ad5,fog:0x6966c6,h:0x8ea7ff,b:0xa180de,str:1.14,key:0x8486ff,keyI:1.32,rim:0xa2eaff,rimI:.96,lights:1}
]
let mood=1
const daylight={value:1}
forest.background=new T.Color(theme[0].fog)
forest.fog=new T.FogExp2(theme[0].fog,.0172)
const fill=new T.HemisphereLight(),sun=new T.DirectionalLight(),moonLight=new T.DirectionalLight()
forest.add(fill,sun,moonLight)
moonLight.position.set(7,6,-12)
sun.position.set(-24,37,19);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-40,right:40,bottom:-40,top:40,near:.4,far:116})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(innerWidth<750?2048:3072,innerWidth<750?2048:3072)
sun.shadow.normalBias=.035;sun.shadow.bias=-.00024
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
const skyRoot=G(forest)
const skyDome=new T.Mesh(new T.SphereGeometry(178,40,32),new T.ShaderMaterial({
 uniforms:{hi:{value:new T.Color()},lo:{value:new T.Color()},md:{value:new T.Color()},light:daylight},
 side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;
 uniform vec3 hi,lo,md;
 uniform float light;
 void main(){
 vec3 d=normalize(dir);
 vec3 c=mix(lo,md,smoothstep(-.025,.13,d.y));
 c=mix(c,hi,smoothstep(.10,.53,d.y));
 float r=distance(normalize(vec3(-.52,.27,-1.)),d);
 c+=vec3(1.,.77,.35)*exp(-9.*r)*.6;
 c=mix(c,vec3(1.,.99,.77),1.-smoothstep(.052,.053,r));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}))
skyDome.renderOrder=-5;skyRoot.add(skyDome)
const skyStars=new T.PointsMaterial({color:'#ffefb1',size:.28,fog:false,transparent:true,opacity:0})
{
 const geo=new T.BufferGeometry(),pts=[]
 for(let i=0;i<2300;i++){
  let p=V(range(-1,1),random(),range(-1,1)).normalize().multiplyScalar(133)
  pts.push(p.x,p.y,p.z)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 skyRoot.add(new T.Points(geo,skyStars))
}
const glimmers=[],sunPaths=[V(-24,37,19),V(24,32,14),V(29,31,-19)]
function setLight(blend){
 const env=theme[mood]
 sun.position.lerp(sunPaths[mood],blend);sun.shadow.needsUpdate=true
 const color=(ref,c)=>ref.lerp(new T.Color(c),blend)
 color(forest.background,env.fog);color(forest.fog.color,env.fog)
 forest.fog.density+=(.0098+mood*.0032-forest.fog.density)*blend
 const uni=skyDome.material.uniforms
 color(uni.hi.value,env.top);color(uni.lo.value,env.low);color(uni.md.value,env.mid)
 color(fill.color,env.h);color(fill.groundColor,env.b);color(sun.color,env.key);color(moonLight.color,env.rim)
 fill.intensity+=(env.str-fill.intensity)*blend;sun.intensity+=(env.keyI-sun.intensity)*blend
 moonLight.intensity+=(env.rimI-moonLight.intensity)*blend
 daylight.value+=(1-env.lights-daylight.value)*blend
 const dusk=1-daylight.value
 skyStars.opacity=.85*dusk*dusk;fires.material.opacity=.32+.61*dusk
 windowLight.intensity=5+31*dusk
 for(const [s,o] of glimmers)s.opacity=o*(.08+.92*dusk)
}
function triangle(v,c,a,b,d,t,u=t,l=t){
 v.push(a.x,a.y,a.z,b.x,b.y,b.z,d.x,d.y,d.z)
 c.push(t.r,t.g,t.b,u.r,u.g,u.b,l.r,l.g,l.b)
}
function turf(){
 const v=[],c=[],gr=[],gc=[]
 const earth=new T.Color('#ffc583'),grass=new T.Color('#d1ce4c')
 let terrainColor=(x,z)=>{
  let p=border(x,z)+.11*sin(x*4+z*3)+range(-.15,.15)
  const y=altitude(x,z),t=.52+.21*sin(x*.84+z*.42)+.17*sin(z*1.66)+.09*cos(x*2)
  const tint=new T.Color('#61994e').lerp(grass,t)
  tint.lerp(earth,1-smooth((p-1.64)/.83))
  if(dist(x-HX,z-HZ)<5)tint.lerp(new T.Color('#68483d'),.52)
  if(pond(x,z)<9.38)tint.lerp(new T.Color('#eac883'),.61)
  return {p:V(x,y,z),color:tint.multiplyScalar(range(.81,1.12))}
 }
 const rows=215,step=.54
 let prev
 for(let i=0;i<=rows;i++){
  let row=[]
  for(let j=0;j<=rows;j++){
   let x=(j-rows/2)*step+range(-.19,.19),z=(i-rows/2)*step+range(-.19,.19)
   let a=terrainColor(x,z)
   row.push(a)
   if(i&&j){
    const b=row[j-1],q=prev[j],f=prev[j-1]
    triangle(v,c,f.p,b.p,a.p,f.color,b.color,a.color)
    triangle(v,c,f.p,a.p,q.p,f.color,a.color,q.color)
   }
  }
  prev=row
 }
 const groundMesh=arrays(forest,v,c,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 groundMesh.receiveShadow=true
 const blades=['#a0c73c','#b8d74a','#a7c038','#cdda44','#dadd56','#91b74d'].map(c=>new T.Color(c))
 for(let i=0;i<15500;i++){
  let x=range(-43,43),z=range(-43,43)
  if(i<4200){x=range(-11,11);z=range(-4,24)}
  if(dist(x,z-17)<4.29||border(x,z)<2.24||pond(x,z)<9.05)continue
  let k=range(.09,.31),base=altitude(x,z)-.083,t=pick(blades),shade=t.clone().multiplyScalar(.47)
  for(let j=0;j<4;j++){
   let a=range(0,TAU),ox=x+range(-.25,.25),oz=z+range(-.25,.25),len=k*range(.45,1.4),dx=.072*cos(a),dz=.072*sin(a)
   triangle(gr,gc,V(ox-dx,base,oz-dz),V(ox+dx,base,oz+dz),V(ox+dz*len*6+.08,base+len,oz-dx*len*6),shade,shade,t)
  }
 }
 const grassMesh=arrays(forest,gr,gc,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 grassMesh.receiveShadow=true
}
turf()
const house=makeHouse(forest);house.position.set(HX,0,HZ);bake(house,true)
fence(HX,HZ,4.95,-1,9.4);fence(HX,HZ,2.6,9.4,15)
shadow(forest,HX,.06,HZ,17)
const windowLight=new T.PointLight(0xff8737,38,10,2);windowLight.position.set(HX,3.5,HZ+4);forest.add(windowLight)
const grove=G(forest),detail=G(forest)
const woodsPal=[
 ['#326e5c','#5e9c3d','#91c543','#c9db56'],
 ['#22685d','#2a9475','#62bd76','#a5d764'],
 ['#6c7b38','#aba734','#e6bf42','#ffdd72'],
 ['#a54a62','#e86e6a','#ff9473','#ffbd8d']
]
function tree(x,z,h,r,style,far){
 const y=altitude(x,z),g=G(grove,x,y-.23,z),pal=woodsPal[style],wood=pick(['#805047','#724339','#724342','#5b3935'])
 const a=range(-.8,.8),b=range(-.7,.7),tip=V(a,h*.76,b)
 // Keep the approaches to the stone gate and observatory open. Low saplings at trail edges.
 const lane=!far&&((x>12&&x<27&&z>-9&&z<15)||(x>-16.6&&x< -3.4&&z> -23&&z< -7.1))
 if(lane)g.scale.setScalar(.23)
 if(!far){fence(x,z,lane?.23:r+.44,y-.6,y+h*(lane?.17:.81));trees.push([x,z,r])}
 const pine=style===1&&random()<.65
 taper(g,V(),tip,r,r*.33,wood,8)
 if(!far){
  const s=shadow(forest,x,y+.067,z,(lane?2.1:7.6)*r,(lane?1.9:6.4)*r)
  if(r>.51)for(let i=0;i<5;i++){
   const t=i*1.256+x
   taper(g,V(0,r*1.7,0),V(sin(t)*r*1.88,.17,cos(t)*r*1.88),.56*r,.09,wood)
   peb(g,sin(t)*r,.34,cos(t)*r,.62*r,.63*r,.62*r,pal[1])
  }
 }
 if(pine){
  for(let i=0;i<4;i++){
   const t=.38+i*.146
   const head=cyl(g,a*t,h*(t+.104),b*t,h*(.24-i*.034),h*.317,pal[i],.035,9)
   head.rotation.y=i*1.36
  }
  return
 }
 for(let j=0;j<(far?3:5);j++){
  const t=j*2.399+x,limb=h*(j===4?.035:range(.118,.226)),q=V(a+limb*sin(t),h*(.61+j*.074),b+limb*cos(t))
  const joint=V(q.x*.69,q.y-h*.197,q.z*.69)
  taper(g,V(a*.48,q.y*.5,b*.48),joint,r*.49,r*.29,wood,6)
  taper(g,joint,q,r*.3,.075,wood,6)
  const w=h*range(.174,.256),tone=pal[j<1?1:j<4?2:3]
  const top=ball(g,q.x,q.y,q.z,w*1.1,w*.91,w,tone)
  top.rotation.set(range(-.3,.3),t,range(-.23,.23))
  if(!far){
   for(let l=0;l<4;l++){
    const a=t+l*1.57,sk=range(.29,.6)
    const ball0=peb(g,q.x+w*.84*sin(a),q.y+range(-.6,.41)*w,q.z+w*.8*cos(a),w*sk*1.31,w*sk,w*sk*1.2,pal[pick(j===4?[2,3]:[1,2,2,3])])
    ball0.rotation.z=.38*cos(t)
   }
   if(j===1&&r>.76){
    for(let i=0;i<4;i++){
     const vx=q.x+i*.33-.5,vz=q.z+.42,len=range(1.6,4.3)
     taper(g,V(vx,q.y,vz),V(vx,q.y-len,vz),.047,.018,'#386453',5)
     for(let l=0;l<len;l+=.36)peb(g,vx+sin(l*9)*.082,q.y-l,vz,.15,.29,.16,l>len*.78?'#ffd76d':'#7ab645')
    }
   }
  }
 }
}
for(let row of [[10,4.5,7.4,.65,0],[11.6,-6,10,.94,2],[13,1,14,.8,1],[11.72,16.2,7.9,.61,0],[-11.4,17.65,6.85,.54,2],[-13,15,6.7,.38,1],[-16.2,-9,11,.87,0],[-20,-4,8,.8,1],[-23,8.3,7.6,.6,2],[-6,-9,7,.63,1],[-4,-12,13,.7,0],[4,-17,11,.81,1],[15,-12,10,.8,3],[19,8,9,.74,1]]){
 tree(...row,false)
}
for(let i=0;i<730;i++){
 const x=range(-49,49),z=range(-49,49),d=dist(x,z)
 if(d>51||d<10||pond(x,z)<10.6||border(x,z)<3.2||dist(x-HX,z-HZ)<10||dist(x+9,z+29)<8||dist(x-19,z+12)<8||dist(x,z-20)<13||(x>-17&&x<11&&z>-14&&z<39)||trees.some(a=>dist(x-a[0],z-a[1])<5))continue
 const h=range(6,15)
 tree(x,z,h,h*range(.047,.08),pick([0,0,1,1,1,1,2,3]),false)
}
for(let i=0;i<65;i++){
 const a=i*TAU/65
 tree(sin(a)*56,cos(a)*56,range(10,23),1.45,i%3,true)
}
bake(grove,true,16)
function peb(g,x,y,z,w,h,d,color){
 const o=shape(g,'tiny',()=>new T.IcosahedronGeometry(1,0),color,x,y,z,w,h,d);o.rotation.y=random()*pi;return o
}
for(let i=0;i<1010;i++){
 let x=range(-35,35),z=range(-35,35)
 if(i<320)continue
 const d=border(x,z),y=altitude(x,z)
 if(x>-4&&x<10&&z>-3&&z<23||pond(x,z)<9.1)continue
  if(d<1.8){let w=range(.07,.39);peb(detail,x,y+.01,z,w,.038,w*.59,pick(['#e39a56','#e5aa73','#f0b875']));continue}
 if(pond(x,z)<6.8)continue
 if(i%5===0){
  let w=range(.23,.94)
  peb(detail,x,y,z,w,w*.8,w*.9,pick(['#364564','#586187','#647392']))
  peb(detail,x,y+w*.41,z,w*.93,w*.55,w*.91,'#398280')
 }else if(i%3===0){
  const k=range(.31,1.18)
  for(let h=0;h<5;h++){
   let a=h*2*pi/5
   const b=peb(detail,x+.23*sin(a),y+.36*k,z+.23*cos(a),.22*k,.7*k,.094*k,pick(['#7cad47','#648a36','#4d9d64','#68ad51']))
   b.rotation.set(.83,a,0,'YXZ')
  }
 }else{
  const p=pick(['#ebafff','#ffab7e','#cef3ff','#f98bbd','#eab1ff','#fff2a5'])
  for(let h=0;h<4;h++){
   const xx=x+range(-.37,.37),zz=z+range(-.37,.37),yy=y+range(.22,.58)
   cyl(detail,xx,(yy+y)/2,zz,.024,yy-y,'#318474',.5,4)
   cyl(detail,xx,yy,zz,.045,.148,p,2.1,6,true)
   cyl(detail,xx,yy+.083,zz,.048,.052,'#ffee94',.7,6,true)
  }
 }
}
function lamp(x,z,h,dir){
 const g=G(detail,x,altitude(x,z),z),s=dir*.8
 cyl(g,0,h*.5,0,.14,h,'#603646',.62,7);cyl(g,0,.3,0,.25,.56,'#483553',.7,7)
 box(g,s*.5,h-.1,0,1.32,.14,.18,'#683747').rotation.z=.09*dir
 taper(g,V(0,h-.8,0),V(s*.68,h-.1,0),.08,.07,'#713847')
 cyl(g,s,h-.34,0,.022,.62,'#452e46',1,5)
 cyl(g,s,h-.98,0,.195,.53,'#fff099',1.06,6,true)
 cyl(g,s,h-.62,0,.36,.23,'#a24936',.27,6);cyl(g,s,h-1.31,0,.16,.14,'#945135',1.51,6)
 for(let j=0;j<6;j++)cyl(g,s+.21*sin(j*1.047),h-.98,.21*cos(j*1.047),.023,.55,'#8e4639',1,4)
 const poolLight=blot.clone();poolLight.color.set('#ff842b');poolLight.blending=T.AdditiveBlending;poolLight.opacity=.58
 shadow(forest,x+s,altitude(x+s,z)+.083,z,5,4.8,poolLight)
 shine(forest,x+s,altitude(x,z)+h-.98,z,3.25,'#ff8e24',.81)
}
for(const a of [[-3.36,8.7,3.45,1],[5.9,4,4.6,-1],[-3.3,-1,3.5,1],[6.8,15,3.5,-1],[4.9,23.32,3.49,-1],[-11,-27,5,-1],[-7,-27,5,1],[-8,25,5,1]])lamp(...a)
function crystal(x,z,h){
 const g=G(detail,x,altitude(x,z),z)
 for(let j=0;j<7;j++){
  let k=G(g),l=h*(j===0?1:range(.3,.76)),a=random()*TAU
  k.rotation.set(j?.48:0,a,0,'YXZ')
  cyl(k,0,l*.39,0,l*.134,l*.79,pick(['#ab6efc','#6c80eb','#b043e1']),.85,5)
  cyl(k,0,l*.9,0,l*.114,l*.22,'#efcfff',0,5,true)
 }
 shine(forest,x,altitude(x,z)+.73*h,z,h*1.41,'#b651ff',.48)
}
for(let i=0;i<14;i++)crystal(19+range(-4,5),-12+range(-3,3),range(1.5,5.5))
for(let [x,z] of [[10,-2],[2,24],[-20,-14],[-14,24],[12,16]])crystal(x,z,1.3)
const gate=G(detail,-9,5.4,-29)
hoop(gate,0,0,0,4.6,'#697297')
hoop(gate,0,0,0,4.21,'#574679')
for(let i=0;i<24;i++){
 let a=i*TAU/24
 box(gate,4.42*sin(a),4.42*cos(a),0,.85,.68,.95,'#6376a0').rotation.z=-a
 box(gate,4.42*sin(a),4.42*cos(a),.49,.14,.4,.04,'#b1fafa',true).rotation.z=-a
}
bake(detail,true,16)
// Reflected scene seen from under the pond with ripples in projected space.
const wake={value:new T.Vector4(0,0,0,0)}
const mirrorCam=new T.PerspectiveCamera(), mirrorTex=new T.WebGLRenderTarget(584,364)
const mirrorProj=new T.Matrix4(),riverTime={value:0},waterEdge=-.08
const lakeWater=new T.Mesh(new T.PlaneGeometry(22,21),new T.ShaderMaterial({
 uniforms:{wake,surface:{value:mirrorTex.texture},clock:riverTime,light:daylight,reflected:{value:mirrorProj}},side:T.DoubleSide,
 vertexShader:`varying vec3 p; varying vec4 coord; uniform mat4 reflected;
 void main(){
 vec4 w=modelMatrix*vec4(position,1.); p=w.xyz;
 coord=reflected*w;
 gl_Position=projectionMatrix*viewMatrix*w;
 }`,
 fragmentShader:`varying vec3 p; varying vec4 coord;
 uniform vec4 wake;uniform sampler2D surface;uniform float clock,light;
 float hash(vec2 a){return fract(sin(dot(a,vec2(121.151,73.618)))*4139.22);}
 float noise(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
 void main(){
 vec2 v=p.xz+vec2(13.,-1.8); float d=length(v*vec2(.925,1.))+.24*sin(v.y*1.6)+.23*sin(v.x*1.49);
 if(d>9.42)discard;float t=clock*.91;
 float r=noise(p.xz*vec2(1.7,6.)+vec2(t,-t))+.5*noise(p.zx*vec2(10.,1.7)+t*.58);
 float trail=length(p.xz-wake.xy);
 float wind=smoothstep(0.,.22,trail)*(1.-smoothstep(.1,2.8,trail))*wake.z;
 float disturbed=wind*sin(13.*trail-t*6.+r);
 float r2=sin(d*4.-t+r*2.)+disturbed*2.;
 vec2 uv=coord.xy/coord.w*.5+.5+vec2(r-.76,r2)*vec2(.007,.005);
 vec3 mirror=texture2D(surface,clamp(uv,0.,1.)).rgb;
 float shore=smoothstep(5.9,8.94,d+.09*r2);
 vec3 base=mix(vec3(.018,.47,.71),vec3(.091,.86,.75),smoothstep(1.,7.9,d));
 base=mix(base,vec3(.52,1.,.85),shore);
 float line=1.-smoothstep(.025,.085,abs(d-8.25-.15*r2));
 float fade=clamp(1.-distance(p,cameraPosition)/60.,0.,1.);
 vec3 c=mix(base*(.22+.91*light),mirror,.22+(.40-.31*shore)*fade);
 c+=vec3(.46,.85,.87)*max(0.,disturbed);
 c+=vec3(.42,.67,.61)*(line+smoothstep(1.12,1.32,r)*.65)*(.27+light);
 float ripple=length(p.xz-vec2(-12.6,-2.7));
 c+=vec3(.41,.69,.7)*smoothstep(.89,1.,sin(ripple*13.-t*5.+r))*exp(-.93*ripple);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}))
lakeWater.rotation.x=-pi/2;lakeWater.position.set(-13,waterEdge,1.8)
lakeWater.layers.enable(0);forest.add(lakeWater)
let lastWater=-1
const shoreTest=new T.Sphere(lakeWater.position,10.5),frustum=new T.Frustum()
function reflectWater(){
 if(!low)riverTime.value=gameTime
 wake.value.set(pos.x,pos.z,low?0:clamp((4.2-pos.y)*.28),0)
 if(gameTime-lastWater<1/40)return
 const combined=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 if(!frustum.setFromProjectionMatrix(combined).intersectsSphere(shoreTest))return
 lastWater=gameTime
 mirrorCam.position.copy(cam.position);mirrorCam.position.y=2*waterEdge-cam.position.y
 const aim=cam.getWorldDirection(V());aim.y=-aim.y
 mirrorCam.up.set(0,-1,0)
 mirrorCam.lookAt(mirrorCam.position.clone().add(aim));mirrorCam.updateMatrixWorld()
 const P=mirrorCam.projectionMatrix.copy(cam.projectionMatrix),a=P.elements
 const plane=new T.Plane(V(0,1,0),-waterEdge).applyMatrix4(mirrorCam.matrixWorldInverse),n=plane.normal
 const c=new T.Vector4(n.x,n.y,n.z,plane.constant)
 const q=new T.Vector4((Math.sign(c.x)+a[8])/a[0],(Math.sign(c.y)+a[9])/a[5],-1,(1+a[10])/a[14])
 c.multiplyScalar(2/c.dot(q));a[2]=c.x;a[6]=c.y;a[10]=c.z+1;a[14]=c.w
 mirrorProj.multiplyMatrices(P,mirrorCam.matrixWorldInverse)
 lakeWater.visible=false
 renderer.setRenderTarget(mirrorTex)
 renderer.render(forest,mirrorCam)
 renderer.setRenderTarget(null);lakeWater.visible=true
}
const waterDetail=G(forest)
for(let i=0;i<63;i++){
 const a=i*TAU/63
 let x=-13+cos(a)*9.58,z=1.8+sin(a)*8.84
 const w=range(.21,.76)
 if(i%8<5){
  peb(waterDetail,x,-.067,z,w*1.4,w*.94,w,pick(['#af8f78','#ae9a89','#938575','#ddaa73']))
  peb(waterDetail,x,.19*w,z,w*1.24,w*.64,w*.93,pick(['#95bd54','#80a949','#8bad58']))
 }
}
for(let i=0;i<32;i++){
 let a=i*2.39,x=-13+cos(a)*range(6,8.2),z=1.8+sin(a)*range(5.3,7.5)
 if(z<-2.4)continue
 cyl(waterDetail,x,-.031,z,range(.22,.49),.055,'#6fae41',1,9)
 if(i%3===0)for(let j=0;j<6;j++)peb(waterDetail,x+.137*sin(j),.083,z+.137*cos(j),.091,.17,.091,'#ff92c7')
}
bake(waterDetail,true)
const millMotion=makeMill(forest),moveGarden=makeMeadow(forest)
// The sign and its hand-drawn central route sit beside the path, within sight of the starting circle.
const signX=4.42,signZ=12.86
function routeShelter(){
 const g=G(forest,signX,altitude(signX,signZ),signZ)
 g.rotation.y=-.40
 for(const s of [-1,1]){
  box(g,1.19*s,1.36,0,.20,2.72,.24,'#65374a')
  box(g,1.19*s,.27,0,.36,.52,.38,'#5b5265')
  box(g,1.19*s,.54,0,.28,.09,.31,'#e7973f')
  for(let i=0;i<3;i++)box(g,1.19*s,1+i*.083,0,.25,.034,.29,'#efaa56')
 }
 box(g,0,1.84,.04,2.45,1.67,.2,'#a04929')
 box(g,0,1.8,.15,2.25,1.4,.06,'#572c42')
 box(g,0,1,.05,2.91,.118,.46,'#a45932')
 for(let i=0;i<12;i++){
  const x=(i-5.5)*.253
  for(let s of [-1,1]){
   const o=box(g,x,2.834,.358*s,.249,.15,1.04,['#175963','#1c8883','#23797b','#158a7c'][(i+1)%4])
   o.rotation.x=s*.65
   ball(g,x,2.531,.767*s,.131,.098,.111,'#e38338')
  }
 }
 box(g,0,3.14,0,3.33,.18,.21,'#e99132')
 for(let i=-1;i<=1;i+=2){cyl(g,i*1.55,3.3,0,.12,.36,'#ffcc5e',.12,5)}
 const drawing=document.createElement('canvas');drawing.width=360;drawing.height=208
 const ctx=drawing.getContext('2d')
 ctx.fillStyle='#ebc67a';ctx.fillRect(0,0,360,208)
 for(let j=0;j<30;j++){
  let x=180+151*sin(j*2.4),y=104+83*cos(j*4.1)
  ctx.fillStyle=['#749044','#b28858','#798e62'][j%3]
  ctx.beginPath();ctx.arc(x,y,19+7*cos(j),0,TAU);ctx.fill()
 }
 ctx.fillStyle='#278e91';ctx.beginPath();ctx.ellipse(95,102,65,37,-.3,0,TAU);ctx.fill()
 ctx.beginPath();ctx.moveTo(202,0);ctx.bezierCurveTo(120,77,345,110,149,207)
 ctx.strokeStyle='#9c4426';ctx.lineWidth=8;ctx.setLineDash([17,8]);ctx.stroke()
 ctx.setLineDash([]);ctx.beginPath();ctx.arc(176,79,40,0,TAU);ctx.lineWidth=6;ctx.stroke()
 ctx.beginPath();ctx.moveTo(157,58);ctx.lineTo(195,100);ctx.moveTo(156,100);ctx.lineTo(195,58);ctx.stroke()
 const texture=new T.CanvasTexture(drawing);texture.colorSpace=T.SRGBColorSpace
 const sheet=new T.Mesh(new T.PlaneGeometry(2.08,1.22),new T.MeshLambertMaterial({map:texture}))
 g.add(sheet);sheet.position.set(0,1.81,.21)
 for(let x of [-.937,.937])for(let y of [1.31,2.29])ball(g,x,y,.219,.053,.053,.042,'#9a5419')
 box(g,-1.58,.45,.31,.44,.62,.44,'#fff7a0',true)
 for(let y of [.13,.79])box(g,-1.58,y,.31,.58,.13,.58,'#8b4737')
 for(let s of [-1,1])for(let z of [-1,1])box(g,-1.58+.21*s,.46,.31+.22*z,.049,.59,.052,'#813334')
 cyl(g,-1.58,.97,.31,.39,.28,'#985735',.13,4).rotation.y=pi/4
 shine(g,-1.6,.52,.54,2.04,'#ff9e32',.64)
 bake(g,true);shadow(forest,signX,g.position.y+.06,signZ,5.4,2)
 fence(signX,signZ,1.54,-1,3.44)
}
routeShelter()
// Solid raised garden lettering. All glyph outlines are drawn for this clearing.
function buildGlyphs(){
 const group=G(forest,-.36,.08,21.56)
 group.rotation.y=-.056;gardenLetters=group
 const forms={
 M:[[0,0],[0,1],[.21,1],[.458,.48],[.70,1],[.92,1],[.92,0],[.703,0],[.703,.56],[.522,.17],[.39,.17],[.216,.56],[.216,0]],
 N:[[0,0],[0,1],[.222,1],[.635,.41],[.635,1],[.86,1],[.86,0],[.635,0],[.224,.61],[.224,0]],
 W:[[0,1],[.24,1],[.36,.388],[.513,1],[.72,1],[.867,.388],[.984,1],[1.214,1],[.98,0],[.76,0],[.621,.561],[.46,0],[.237,0]]
 }
 let x=0
 for(const letter of 'MOONWOOD'){
  const shape=new T.Shape()
  if(forms[letter]){
   forms[letter].forEach(([u,v],i)=>shape[i?'lineTo':'moveTo'](u,v));shape.closePath()
  }else{
   let d=letter==='D'
   if(d){shape.moveTo(0,0);shape.lineTo(0,1);shape.lineTo(.36,1);shape.bezierCurveTo(1.06,1,1.06,0,.36,0);shape.lineTo(0,0)}
   else shape.absellipse(.455,.5,.455,.51,0,TAU,true)
   const hole=new T.Path()
   if(d){hole.moveTo(.24,.224);hole.lineTo(.354,.224);hole.bezierCurveTo(.747,.224,.747,.776,.354,.776);hole.lineTo(.24,.776);hole.closePath()}
   else hole.absellipse(.455,.5,.223,.284,0,TAU,false)
   shape.holes.push(hole)
  }
  const geo=new T.ExtrudeGeometry(shape,{depth:.27,bevelThickness:.024,bevelSize:.02,bevelSegments:2,curveSegments:9})
  const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#ffedbc'}))
  obj.position.set(x-4,0,.12*sin(x*.77));obj.rotation.x=-.12;group.add(obj)
  x+=(letter==='W'?1.214:.92)+.113
 }
 bake(group,true)
 shadow(forest,-.32,.045,21.74,12,1.35)
}
let gardenLetters
buildGlyphs()
for(const [x,z,k,c] of [[6.98,10.4,1.33,1],[-6.85,12,1.49,2],[7.48,20.8,1.21,2],[-7.5,22.82,1.1,1],[-4.65,2,1.27,1],[7,1.11,1.03,0],[-6.11,-3,1.09,2],[10.42,6.87,1.61,2],[13,-4,1.52,1],[-9.75,13.68,.83,0],[-6.92,30,1.15,2],[-16,-5.3,1.5,2],[-20.61,10.8,.92,1],[13,-9.9,1.44,2],[-3.75,-16.2,1.52,1]]){
 makePetalTree(forest,x,altitude(x,z),z,k,c)
 fence(x,z,k*.52,altitude(x,z)-1,altitude(x,z)+3.11*k)
 shadow(forest,x,altitude(x,z)+.08,z,6*k,5*k)
}

makeGeodeCamp(forest)
forest.traverse(m=>{
 if(m.isSprite)glimmers.push([m.material,m.material.opacity])
 if(m.isMesh&&m.material.isMeshStandardMaterial){
  m.castShadow=true;m.receiveShadow=true
 }
})

const mushProto=new T.Group()
cyl(mushProto,0,.38,0,.24,.78,'#ffe4af',.65,9)
cyl(mushProto,0,.62,0,.3,.15,'#ffcb92',.6,10)
cyl(mushProto,0,.728,0,.39,.125,'#ffec93',1.71,16,true)
cyl(mushProto,0,.88,0,.68,.22,'#e12523',.9,16)
cyl(mushProto,0,1.125,0,.614,.27,'#ed3122',.63,16)
cyl(mushProto,0,1.31,0,.398,.12,'#ff5041',.26,16)
for(let i=0;i<12;i++){
 let a=i*TAU/12,k=i%2?.086:.121,r=i%2?.616:.483
 ball(mushProto,sin(a)*r,i%2?.926:1.17,cos(a)*r,k,k,k,'#ffefbc',true)
}
ball(mushProto,.05,1.36,-.047,.137,.05,.14,'#fff4c5',true)
bake(mushProto)
const firstFungi=[[-1.19,12.47],[1.46,9],[-1.29,5],[1.15,1],[-4.53,17.7],[4.65,18.06],[-2.5,1],[7.2,7],[-6.9,8],[2.5,24],[-2,27],[-18,10],[-14,8],[-19,.2],[-16,-3],[19,-8],[21,-6],[22,-10],[-10,-24],[-8,-29],[-15,-27]]
function spawnCap(x,z){
 const y=Math.max(-.08,altitude(x,z)),g=G(forest,x,y,z)
 let m=mushProto.clone();g.add(m);m.rotation.z=range(-.18,.18);m.scale.setScalar(.86+.12*sin(x*15+z))
 if(pond(x,z)<8.95){
  const pad=cyl(g,0,.084,0,.75,.114,'#7fbe3c',.96,10)
  pad.castShadow=false
 }
 const star=shine(g,0,.98,0,3.25,'#ff7329',.48)
 const spark=G(g,0,1.82,0)
 shape(spark,'goldSpark',()=>new T.OctahedronGeometry(),'#fff2a3',0,0,0,.098,.19,.098,true)
 const s=shadow(g,0,.08,0,3,2.6,blot.clone());s.material.color.set('#612a32');s.material.opacity=.53
 items.push({g,m,star,spark,x,y,z,ready:0})
}
firstFungi.forEach(p=>spawnCap(...p))
for(let i=0;i<430&&items.length<62;i++){
 const x=range(-38,38),z=range(-39,39)
 if(dist(x,z)>40||dist(x,z)<12||pond(x,z)<9||dist(x-HX,z-HZ)<8||dist(x,z-17)<5.42||items.some(a=>dist(x-a.x,z-a.z)<4.4)||obstacles.some(a=>dist(x-a.x,z-a.z)<a.r+1.4))continue
 spawnCap(x,z)
}
const broom=G(forest),rider=makeRider(broom);broom.scale.setScalar(1.46)
broom.traverse(a=>{if(a.isMesh&&a.material.isMeshStandardMaterial){a.castShadow=a.receiveShadow=true}})
 for(const a of items)a.m.traverse(b=>{if(b.isMesh&&b.material.isMeshStandardMaterial){b.castShadow=b.receiveShadow=true}})
 const shade=shadow(forest,0,0,0,2.7,4.2,blot.clone())
const fairy=G(forest)
ball(fairy,0,0,0,.14,.16,.14,'#ffed78',true);shine(fairy,0,0,0,1.4,'#fff088')
const fairyWings=[-1,1].map(s=>ball(fairy,s*.175,.095,0,.16,.07,.06,'#fffbec',true))
// Seeded falling blossom petals and chimney wisps.
const blossoms=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({side:T.DoubleSide}),96)
blossoms.frustumCulled=false;forest.add(blossoms)
const spriteDummy=new T.Object3D()
for(let i=0;i<blossoms.count;i++)blossoms.setColorAt(i,new T.Color(['#ffc3ab','#fff5dd','#ff9090','#ffcc92'][i%4]))
const wisps=Array.from({length:6},(_,i)=>{
 const mat=new T.SpriteMaterial({map:haloTexture,color:0xfff8d2,opacity:.32,transparent:true,depthWrite:false})
 const w=new T.Sprite(mat);forest.add(w);return w
})
function breeze(time,reduced){
 const t=reduced?0:time
 for(let i=0;i<blossoms.count;i++){
  const f=(t*.091+i*.618034)%1,a=1.9*f+i*2.413
  const x=HX+sin(i*19.29)*5.6+f*1.7+.8*sin(t*1.16+a)
  const z=HZ+cos(i*23.417)*5+f*8+1.85*cos(t*.77+a)
  spriteDummy.position.set(x,(1-f)*11.5+.14,z);spriteDummy.rotation.set(a+t*.64,a*3+a*.38,a+t)
  const s=.083*Math.min(1,8*(1-f),15*f)
  spriteDummy.scale.set(s,s*.2,s*.62);spriteDummy.updateMatrix()
  blossoms.setMatrixAt(i,spriteDummy.matrix)
 }
 blossoms.instanceMatrix.needsUpdate=true
 for(let i=0;i<wisps.length;i++){
  const p=(t*.294+i/6)%1,w=wisps[i]
  w.position.set(HX-2.22-p*2.12+.14*sin(p*10),8.4+2.9*p,HZ-.44+p*.62)
  w.scale.setScalar(.6+1.56*p);w.material.opacity=.64*sin(pi*p)
 }
}
const pollen=new T.BufferGeometry(),dots=[],colors=[]
for(let i=0;i<1480;i++){
 dots.push(range(-38,38),range(.13,11),range(-37,39))
 const a=new T.Color(pick(['#fff5ab','#fff29a','#9affda','#d69aff']))
 colors.push(a.r,a.g,a.b)
}
pollen.setAttribute('position',new T.Float32BufferAttribute(dots,3));pollen.setAttribute('color',new T.Float32BufferAttribute(colors,3))
const fires=new T.Points(pollen,new T.PointsMaterial({vertexColors:true,transparent:true,map:haloTexture,blending:T.AdditiveBlending,size:.32,depthWrite:false}));forest.add(fires)
const sparks=Array.from({length:68},()=>{const a=shape(forest,'sp',()=>new T.OctahedronGeometry(),'#ffdd76',0,0,0,.1,.1,.1,true);a.material=a.material.clone();a.visible=false;return {a,life:0,d:V()}})
let particleIndex=0
function speck(p,color,size,vel,lifetime){
 const s=sparks[particleIndex++%sparks.length];s.a.position.copy(p);s.a.material.color.set(color);s.a.visible=true;s.life=s.max=lifetime;s.size=size;s.d.copy(vel)
}

;
// The moon gate is a suspended brass astrolabe, facing travellers coming north.
const dial=G(forest,-9,5.4,-29)
const ornaments=G(dial),inkBrass='#8e4632',amber='#ffb242',slate='#443e69',milk='#ffe69d'
function arcStone(p,r0,r1,a,b,z,d,c,lit=false,n=44){
 const g=G(p),v=[],rgb=[],t=new T.Color(c)
 const pts=(a,r,z)=>V(r*sin(a),r*cos(a),z)
 const face=(a,b,c,d)=>{triangle(v,rgb,a,b,c,t);triangle(v,rgb,c,d,a,t)}
 for(let i=0;i<n;i++){
  const l=a+(b-a)*i/n,r=a+(b-a)*(i+1)/n
  let A=pts(l,r0,z),B=pts(l,r1,z),C=pts(r,r1,z),D=pts(r,r0,z)
  let E=pts(l,r0,z+d),F=pts(l,r1,z+d),H=pts(r,r1,z+d),J=pts(r,r0,z+d)
  face(A,B,C,D);face(E,J,H,F);face(A,E,F,B);face(B,F,H,C);face(C,H,J,D);face(D,J,E,A)
 }
 arrays(g,v,rgb,lit?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))
}
function embellish(p){
 arcStone(p,4.88,5.02,-2.09,2.09,.25,.27,amber,false,64)
 arcStone(p,5.49,5.57,-2,2,.25,.12,inkBrass,false,72)
 arcStone(p,5.48,5.53,-2,2,.385,.025,'#ffcc6e',true,72)
 arcStone(p,4.044,4.127,-pi,pi,.46,.076,inkBrass,false,92)
 arcStone(p,4.01,4.05,-pi,pi,.47,.055,'#90fcff',true,104)
 for(let i=-14;i<=14;i++){
  const a=i*.14
  const age=i%4===0
  const gem=G(p,5.25*sin(a),5.25*cos(a),.44);gem.rotation.z=-a
  if(age){
   shape(gem,'glint',()=>new T.OctahedronGeometry(),amber,0,.05,0,.23,.57,.25)
   shape(gem,'glint',()=>new T.OctahedronGeometry(),'#67ffee',0,.05,.195,.1,.24,.076,true)
  }else{
   cyl(gem,0,-.11,0,.037,.32,amber,1,5)
   ball(gem,0,.044,0,.061,.061,.061,milk,true)
  }
 }
 for(let i=-7;i<=7;i++){
  const a=(i+.5)*TAU/24
  const h=G(p,4.39*sin(a),4.39*cos(a),.55);h.rotation.z=-a
  box(h,0,0,0,.087,.61,.17,'#f69a43')
  ball(h,0,0,.147,.086,.085,.059,'#ffd063')
 }
 // A double crescent medallion, with a floating compass star between the horns.
 const crest=G(p,0,5.27,.5)
 cyl(crest,0,0,.03,.96,.25,inkBrass,1,24).rotation.x=pi*.5
 cyl(crest,0,0,.2,.84,.17,slate,1,24).rotation.x=pi*.5
 arcStone(crest,.82,.86,0,TAU,.295,.03,amber,true,48)
 const crescent=new T.Shape()
 crescent.moveTo(.21,.67)
 crescent.bezierCurveTo(-.93,.78,-.89,-.81,.26,-.63)
 crescent.bezierCurveTo(-.35,-.37,-.32,.41,.21,.67)
 const goldMoon=new T.Mesh(new T.ExtrudeGeometry(crescent,{depth:.08,bevelSegments:2,bevelThickness:.03,bevelSize:.014}),new T.MeshBasicMaterial({color:'#ffe98f'}))
 goldMoon.position.z=.3;crest.add(goldMoon)
 for(let i=0;i<2;i++)shape(crest,'glint',()=>new T.OctahedronGeometry(),'#fffad8',.29,.03,.38,i?.24:.075,i?.072:.327,.1,true)
 shine(crest,.06,0,.48,2.1,'#ffbc57',.54)
 for(let side of [-1,1]){
  let x=side*4.6
  const base=altitude(-9+x,-29)-5.4
  const post=G(p,x,base-.25,0)
  for(const [ht,w,h,c] of [[.28,2.2,.58,'#624359'],[.64,1.98,.17,amber],[.95,1.76,.51,slate],[1.27,1.66,.18,'#bf7045'],[1.84,1.37,1.1,'#53486d'],[2.45,1.62,.14,inkBrass],[2.64,1.79,.24,amber]])box(post,0,ht,0,w,h,w,c)
  for(let j=0;j<3;j++)box(post,(j-1)*.37,1.85,.699,.066,j===1?.87:.62,.04,'#ffe690',true)
  for(let j=0;j<36;j++){
   const a=j*2.4,k=.16+.19*sin(64+j)**2,r=.79+.36*cos(j*13)
   peb(post,r*sin(a),1.87+.71*cos(j)*cos(j*12),.53+r*.56*cos(a),k*.86,k,k*.71,['#238978','#578f4b','#92bc49','#c2d55b'][j%4])
  }
  for(let j=0;j<8;j++){
   const a=1.16+.099*j
   let x=side*(5.55*sin(a)+.185),y=5.55*cos(a),l=.84+1.55*sin(2.54*j)**2
   cyl(p,x,y-l*.5,.27,.019,l,inkBrass,1,5)
   shape(p,'glint',()=>new T.OctahedronGeometry(),j%2?'#ffe4a1':'#64ebff',x,y-l,.28,.115,.233,.115,true)
  }
  for(let j=0;j<22;j++){
   const t=sin(j*3.9),a=j*2.4
   let xx=side*(4.9+t*1.79),zz=cos(a)*1.6,yy=altitude(xx-9,zz-29)-5.4,w=.33+.27*cos(8*a)**2
   peb(p,xx,yy+.07,zz,w,.91*w,w,'#54577c')
   peb(p,xx,yy+w*.5,zz,w*.94,w*.59,w*.89,['#477647','#789f40','#3a8c64'][j%3])
   cyl(p,xx,yy+w*1.3,zz,.04,w,'#296452',.4,4)
   ball(p,xx,yy+w*1.84,zz,.08,.178,.082,j%2?'#f597c2':'#ffe78b',true)
  }
 }
 bake(p,true)
}
embellish(ornaments)
const magicLight=shine(dial,0,0,0,11.6,'#3beaff',.13)
const resonance=new T.Mesh(new T.RingGeometry(3.87,3.96,104),new T.MeshBasicMaterial({color:'#8ffff4',transparent:true,opacity:0,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false}))
dial.add(resonance)
function ringResponse(t){
 const phase=clamp((t-gateTime)/1.64)
 const pulse=low?0:(1-phase)**2
 resonance.visible=pulse>0
 resonance.scale.setScalar(1+.61*phase);resonance.material.opacity=pulse
 magicLight.material.opacity=.165+.72*pulse+(low?0:.05*sin(t*2))
}
for(let [x,z,k,c] of [[-14,-35,1.52,1],[-2.1,-31,1.4,2],[-16.1,-26,1.18,0],[-3.1,-23,1.24,1],[11.8,-10,1.5,2],[25.51,-12.8,1.54,0],[21.91,-17.62,1.71,1],[15.24,-5.62,.86,0]]){
 makePetalTree(forest,x,altitude(x,z),z,k,c);fence(x,z,k*.52,altitude(x,z)-1,altitude(x,z)+k*3.13)
}

ornaments.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)o.castShadow=o.receiveShadow=true})

