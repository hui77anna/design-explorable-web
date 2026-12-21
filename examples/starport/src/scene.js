const $=id=>document.getElementById(id),cv=$('world'),tau=2*pi
const renderer=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.12,2500)
let seed=77
function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const sky=G(scene)
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:`
varying vec3 direction;
void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,fragmentShader:`
varying vec3 direction;
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(q),hash(q+vec2(1,0)),u.x),mix(hash(q+vec2(0,1)),hash(q+1.),u.x),u.y);}
float fbm(vec2 v){float s=0.,a=.53;for(int i=0;i<5;i++){s+=a*noise(v);v=mat2(1.77,-1.01,1.01,1.77)*v+17.3;a*=.48;}return s;}
void main(){
 vec3 d=normalize(direction);
 vec2 uv=vec2(d.x+d.z*.34,d.y+d.z*.75);
 float n=fbm(uv*5.);
 float band=abs(d.y+.06+d.x*.29+.12*d.z+(n-.5)*.53);
 float a=exp(-band*5.8)*(.3+1.7*fbm(uv*12.+n*2.));
 vec3 c=vec3(.018,.031,.105)+mix(vec3(.08,.18,.43),vec3(.48,.14,.39),smoothstep(.03,.93,n))*a;
 c+=vec3(.05,.11,.25)*n*n+vec3(.5,.24,.07)*pow(max(0.,dot(d,normalize(vec3(.9,.19,-1.)))),30.);
 gl_FragColor=vec4(c,1.);
}`})
sky.add(new T.Mesh(new T.SphereGeometry(1750,48,28),skyMat))
for(let j=0;j<3;j++){
 let pts=[],colors=[]
 for(let i=0;i<[6200,1950,450][j];i++){
  let x=rand()*tau,y=rand()*2-1,r=Math.sqrt(1-y*y);pts.push(980*r*sin(x),980*y,980*r*cos(x))
  let c=new T.Color([0x8cbfff,0xffe9c9,0xf7dbff,0xffffff][i%4]).multiplyScalar(rand()*.84+.13);colors.push(c.r,c.g,c.b)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 sky.add(new T.Points(geo,new T.PointsMaterial({size:[.87,1.44,2.16][j],sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.84,depthWrite:false})))
}
const planet=G(sky,-445,58,-510)
planet.rotation.z=.26
const planetMat=new T.ShaderMaterial({vertexShader:`
varying vec3 v,p;
void main(){p=normal;v=(modelMatrix*vec4(normal,0.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec3 v,p;
float h(vec2 p){return fract(sin(dot(p,vec2(13.13,73.71)))*27543.32);}
float n(vec2 p){vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(q),h(q+vec2(1,0)),u.x),mix(h(q+vec2(0,1)),h(q+1.),u.x),u.y);}
void main(){
 vec3 N=normalize(v),eye=normalize(vec3(445.,-58.,510.)-N*157.);
 vec2 u=vec2(p.x*.78+p.z*.38,p.y);
 float r=n(u*8.)*.052+n(u*25.)*.018+n(u*79.)*.005;
 float l=p.y+r+.018*sin(p.x*13.)+.015*sin(p.y*22.+p.z*5.);
 float w=.55*n(vec2(l*19.,0.))+.25*n(vec2(l*73.,0.))+.2*n(vec2(l*255.,3.));
 vec3 base=mix(vec3(.13,.28,.67),vec3(.56,.85,1.),smoothstep(.12,.7,w));
 base=mix(base,vec3(1.,.84,.78),smoothstep(.57,.83,w)*.84);
 float light=dot(N,normalize(vec3(.84,.54,-.29)));
 float rim=1.-max(0.,dot(N,eye));
 vec3 color=mix(vec3(.035,.057,.18)+base*.09,base,smoothstep(-.29,.86,light))+vec3(.22,.49,.82)*pow(rim,3.)+vec3(.66,.93,1.)*pow(rim,9.);
 gl_FragColor=vec4(color,1.);}`})
planet.add(new T.Mesh(new T.SphereGeometry(157,88,62),planetMat))
const bands=G(planet);bands.rotation.x=1.35
for(let [r,w,opacity] of [[194,7,.22],[202,17,.46],[220,4,.64],[226,1,.65],[231,11,.28],[253,1,.43]]){
 const m=new T.Mesh(new T.RingGeometry(r,r+w,160),new T.MeshBasicMaterial({color:0x88cfff,transparent:true,opacity,side:T.DoubleSide,depthWrite:false}));bands.add(m)
}
glow(sky,-445,58,-534,555,'#328bff',.82)
const sun=new T.DirectionalLight(0xffe5bc,3.37);sun.position.set(9,11,5);scene.add(sun,new T.HemisphereLight(0xbfd8ff,0x906acc,1.55))
const rimLight=new T.DirectionalLight(0x559aff,4.7);rimLight.position.set(-6,2,-9);scene.add(rimLight)
const white='#edf2ed',gray='#97acbe',black='#15243f',dark='#304565',amber='#ff7424',orange='#e74713',ice='#63f8ff',yellow='#ffd67b',blue='#1569b9'
const B=box,C=cyl,S=ball
function ring(g,x,y,z,r,t,c,f=false){return shape(g,'R'+t/r,()=>new T.TorusGeometry(1,t/r,8,80),c,x,y,z,r,r,r,f)}
function drum(g,x,y,z,r,h,c,f=false){let b=C(g,x,y,z,r,h,c,1,16,f);b.rotation.x=pi/2;return b}
function around(n,fn){for(let j=0;j<n;j++)fn(j*tau/n,j)}
function badge(g,txt,x,y,z,w,h,color='#fff'){
 let t=document.createElement('canvas');t.width=512;t.height=128
 let a=t.getContext('2d');a.fillStyle=color;a.font='italic 1000 103px Arial';a.textAlign='center';a.fillText(txt,256,102,500)
 let map=new T.CanvasTexture(t);map.colorSpace=T.SRGBColorSpace
 const b=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 b.position.set(x,y,z);g.add(b);return b
}
function batch(g){
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),bins=new Map()
 g.traverse(o=>{
  if(!o.isMesh||o.material.map||o.isInstancedMesh)return
  let k=o.material.type+o.geometry.uuid
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(o)
 })
 for(let list of bins.values()){
  if(list.length<3)continue
  let a=list[0],b=new T.InstancedMesh(a.geometry,a.material.isMeshBasicMaterial?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.8,flatShading:true}),list.length)
  list.forEach((q,j)=>{b.setMatrixAt(j,new T.Matrix4().multiplyMatrices(inv,q.matrixWorld));b.setColorAt(j,q.material.color);q.removeFromParent()})
  g.add(b)
 }
}
function wing(g,points,y,height,c){
 let path=new T.Shape();points.forEach(([x,z],i)=>i?path.lineTo(x,-z):path.moveTo(x,-z));path.closePath()
 let o=new T.Mesh(new T.ExtrudeGeometry(path,{depth:height,bevelEnabled:true,bevelSegments:1,bevelSize:.035,bevelThickness:.036}),new T.MeshStandardMaterial({color:c,flatShading:true}))
 o.rotation.x=-pi/2;o.position.y=y;g.add(o);return o
}
const craft=G(scene),hull=G(craft),jets=[],paints=[],trim=['#ff591c','#13b9a4','#8660ff','#ffba2b'];let paint=0
function ship(){
 const o=hull
 S(o,0,.02,-.3,.93,.57,2.46,black)
 S(o,0,.17,-.6,.87,.54,2.29,white)
 S(o,0,.55,-.61,.63,.56,1.35,black)
 S(o,0,.61,-.67,.585,.523,1.24,'#175381')
 for(let z of [-1.34,.03]){let k=ring(o,0,.53,z,z<0?.53:.596,.036,gray);k.scale.y*=.97;k.rotation.x=-.17}
 B(o,0,.59,.82,1.01,.24,.94,dark)
 for(let i=0;i<5;i++)B(o,0,.742,.5+i*.154,.83,.05,.073,black)
 for(let k of [-1,1]){
  const side=G(o);side.scale.x=k
  wing(side,[[.42,-1.31],[1.32,-.59],[3.65,1.72],[3.51,2.16],[.65,1.46]],-.18,.22,white)
  paints.push(wing(side,[[1.4,-.445],[3.65,1.72],[3.51,2.15],[3,2.01]],.051,.036,trim[0]))
  wing(side,[[1.44,1.14],[2.67,1.69],[2.8,1.98],[1.44,1.67]],.061,.031,dark)
  B(side,3.44,.166,1.74,.14,.17,.77,black)
  B(side,3.44,.17,2.14,.11,.12,.08,k>0?ice:'#ff6043',true)
  let engine=G(side,1.17,.075,.39);drum(engine,0,0,-.15,.48,2.99,dark)
  drum(engine,0,0,-.94,.51,.97,white);drum(engine,0,0,-1.41,.526,.23,trim[0]);drum(engine,0,0,-1.57,.4,.11,black)
  paints.push(drum(engine,0,0,.19,.545,1.21,trim[0]))
  drum(engine,0,0,.92,.571,.32,white);drum(engine,0,0,1.29,.46,.52,black)
  for(let z of [1.12,1.33,1.53])drum(engine,0,0,z,.5,.067,gray)
  drum(engine,0,0,1.59,.41,.09,'#147be4',true);ring(engine,0,0,1.65,.366,.048,ice,true)
  drum(engine,0,0,1.65,.254,.06,white,true)
  let plume=G(engine,0,0,1.66)
  S(plume,0,0,.14,.25,.25,.64,ice,true);S(plume,0,0,.51,.13,.13,.76,white,true)
  let glowJet=glow(engine,0,0,1.94,2.95,'#26caff',.97);jets.push([plume,glowJet])
  let fin=G(side,1.09,.41,1.04);fin.rotation.z=-.38
  B(fin,0,.54,.05,.127,1.28,.68,white).rotation.x=.41
  paints.push(B(fin,0,1.09,.29,.157,.34,.722,trim[0]));B(fin,0,1.29,.36,.16,.085,.71,black)
  B(side,.69,.34,-.15,.149,.194,2.75,orange)
  for(let i=0;i<4;i++)B(side,1.17,.63,.38+i*.116,.41,.047,.062,black)
 }
 // Clear the curved hull (z = 2.16) so it cannot clip the tail number.
 B(o,0,.09,1.765,1.27,.76,.75,black);B(o,0,.12,2.18,1.16,.62,.11,orange)
 badge(o,'77',0,.12,2.25,1.67,.55)
 for(let m of paints)m.material=m.material.clone()
}
ship()
const obstacles=[],movable=[],spinners=[],lamps=[],stations=sys.map((s,i)=>{s.v=V(...s.p);s.id=i;return G(scene,...s.p)})
const solid=(p,r)=>obstacles.push({p,r})
function panel(g,x,y,z,w,h){
 B(g,x,y,z,w+.31,h+.3,.28,black);B(g,x,y,z+.19,w,h,.14,blue)
 for(let j=0;j<=8;j++)B(g,x-w/2+j*w/8,y,z+.29,.05,h,.045,gray)
 for(let j=0;j<=4;j++)B(g,x,y-h/2+j*h/4,z+.28,w,.048,.07,gray)
 for(let q of [-1,1])B(g,x+q*w/2,y,z,.14,h+.41,.5,amber)
}
function habitat(){
 const a=stations[0],shell=G(a),wheel=G(a)
 spinners.push([wheel,.047])
 for(let z of [-2.4,2.4]){
  ring(shell,0,0,z,12.6,1.32,dark);ring(shell,0,0,z,10.97,.235,gray)
  ring(shell,0,0,z,10.6,.105,ice,true);ring(shell,0,0,z,14.12,.14,amber)
 }
 ring(wheel,0,0,0,14.35,.51,black);ring(wheel,0,0,0,15,.125,white)
 around(36,(q,j)=>{
  let b=G(shell,-sin(q)*12.7,cos(q)*12.7,0);b.rotation.z=q
  solid(V(-sin(q)*12.7,cos(q)*12.7,-8),3.43)
  B(b,0,0,0,2.09,2.45,5.7,j%3?white:gray)
  B(b,0,.16,2.94,1.94,1.74,.39,j%6===0?amber:white)
  B(b,0,.19,3.17,1.82,.73,.11,black)
  for(let k=-1;k<=1;k++)B(b,k*.51,.19,3.25,.34,.35,.06,j%3?ice:yellow,true)
  B(b,0,-.99,3.11,1.69,.155,.11,j%2?amber:dark)
  B(b,0,-1.51,0,1.25,.45,5.2,dark)
  if(j%3===0){
   B(b,0,1.78,.75,1.88,1.4,4.63,orange);B(b,0,2.64,1.32,1.47,.38,2.77,gray)
   B(b,0,3.37,1.48,.125,1.35,.13,white);S(b,0,4.06,1.49,.18,.18,.18,'#ff5130',true)
   let light=glow(b,0,-1.83,2.93,3.3,ice,.72);lamps.push(light)
  }
 })
 around(12,(q,j)=>{let b=G(wheel,-sin(q)*15.71,cos(q)*15.71,0);b.rotation.z=q;B(b,0,0,0,3.14,1.31,1.9,white);B(b,0,0,1,2.55,.44,.17,j%2?ice:amber,true)})
 for(let k of [-1,1]){
  let mast=G(shell,k*19,0,0)
  B(mast,0,0,0,9,1.1,1.61,gray);B(mast,0,0,.95,7,.44,.31,orange)
  B(mast,k*3.94,0,0,.42,16,.77,gray)
  for(let j of [-1,1]){
   panel(mast,k*4,j*5.14,0,8.3,7.31)
   solid(V(k*23,j*5.14,-8),4.94)
  }
  solid(V(k*17.8,0,-8),2.52)
 }
 B(shell,0,12.97,3.44,7.92,2.56,.73,black)
 badge(shell,'HALO   77',0,12.96,3.85,6.92,1.73)
 batch(shell);batch(wheel)
}
habitat()
const dock=stations[1],dishBase=stations[2],eden=stations[3],mine=stations[4]
const nodes=[],greens=[],ores=[]
function sites(){
 const pad=G(dock)
 for(let [r,y,c] of [[10,-.97,dark],[9.7,-.49,white],[9.41,-.18,black]])C(pad,0,y,0,r,.51,c,1,16)
 for(let [r,c] of [[8.76,yellow],[5.12,ice],[4.83,white]])ring(pad,0,.11,0,r,.073,c,true).rotation.x=pi/2
 badge(pad,'77',0,.14,0,10.6,3.7).rotation.x=-pi/2
 around(18,(a,i)=>{let b=G(pad,9.5*sin(a),0,9.5*cos(a));b.rotation.y=a;B(b,0,-.51,0,2.44,1.37,1.24,i%3?white:amber);B(b,0,-.51,.68,1.98,.2,.11,ice,true)})
 for(let k of [-1,1]){
  const hang=G(pad,k*6.2,0,-3.5)
  B(hang,0,1.11,0,3.43,2.45,4.65,white);B(hang,0,2.37,0,3.54,.51,4.85,orange)
  B(hang,0,1.24,2.34,2.89,1.62,.12,dark);B(hang,0,1.83,2.42,2.52,.18,.2,yellow,true)
  for(let j=0;j<5;j++)B(hang,0,.51+j*.27,2.41,2.61,.11,.13,gray)
  C(hang,0,4.52,0,.112,4.4,white);B(hang,0,6.76,0,.24,.66,.24,ice,true)
  solid(V(-22+k*6.2,-1.4,5.5),2.67)
 }
 batch(pad)
 const foot=G(dishBase)
 C(foot,0,-3.6,0,5.24,1.29,white);C(foot,0,-2,0,1.64,3.46,orange,.76)
 for(let k of [-1,1]){panel(foot,k*6,-2.1,0,6,2.31);solid(V(33+k*6,4.9,6),2.46)}
 const mount=G(dishBase),dish=G(mount);dish.rotation.x=.97;spinners.push([mount,.17,'y'])
 C(dish,0,0,0,.93,2.81,gray,5.4,24);C(dish,0,1.42,0,5.04,.15,white,1,24)
 for(let r of [1,2,3,4,5])ring(dish,0,1.52,0,r,.081,r===5?orange:gray).rotation.x=pi/2
 C(dish,0,3.2,0,.14,4.24,dark);S(dish,0,5.4,0,.58,.58,.58,amber)
 around(4,q=>{let b=G(dish);b.rotation.y=q;B(b,2,3.11,0,.113,5.46,.12,dark).rotation.z=.86})
 solid(sys[2].v,5.45);batch(dish);batch(foot)
 C(eden,0,-1.35,0,7.3,2.7,gray,.94,24);C(eden,0,-1.3,0,7.36,.69,black,1,24);C(eden,0,.06,0,6.94,.44,'#499b7b',1,24)
 const dome=new T.Mesh(new T.SphereGeometry(6.84,24,12,0,pi*2,0,pi/2),new T.MeshPhongMaterial({color:'#80efff',transparent:true,opacity:.17,depthWrite:false}));eden.add(dome)
 for(let j=0;j<6;j++)ring(eden,0,0,0,6.88,.105,white).rotation.y=j*pi/6
 for(let j of [0,2.3,4.54])ring(eden,0,j,0,Math.sqrt(47.2-j*j),.111,ice,true).rotation.x=pi/2
 around(18,(q,j)=>{let r=rand()*4.42,o=G(eden,sin(q)*r,0,cos(q)*r)
  o.scale.setScalar(.45+rand()*.58);C(o,0,1.42,0,.175,3.12,'#945f38')
  for(let i=0;i<3;i++)C(o,0,2.32+i*.91,0,1.3-i*.27,2.36,['#268661','#6ed253','#b9ed6d'][i],.08,7)
 })
 batch(eden);solid(sys[3].v,6.93)
 for(let j=0;j<4;j++){let b=glow(eden,sin(j*1.57)*4,2.42,cos(j*1.57)*4,11,'#67ff82');b.visible=false;greens.push(b)}
 S(mine,0,-2,0,8.2,6.1,7.6,'#72597d');solid(sys[4].v,8.11)
 around(22,(q,j)=>{let r=rand()*6,g=G(mine,sin(q)*r,2.8-r*.19,cos(q)*r);g.rotation.z=.42*sin(q);let h=2+rand()*4
  C(g,0,h*.35,0,.84,h,j%2?'#9364ff':'#339bdf',.74,5);C(g,0,h*.85+.68,0,.64,1.36,j%2?'#f3a6ff':ice,.01,5,true)
 })
 batch(mine)
 for(let j=0;j<6;j++){let b=glow(mine,sin(j)*5,5,cos(j)*5,9,'#c980ff');b.visible=false;ores.push(b)}
}
sites()
const rocks=G(scene)
for(let i=0;i<1050;i++){
 const a=rand()*tau,d=67+rand()*168,r=.16+rand()**4*7.3,x=d*sin(a),z=d*cos(a),y=rand()*100-53
 if(d<90&&Math.abs(x)<22)continue
 if(Math.abs(x)<38&&z>0&&z<65)continue
 S(rocks,x,y,z,r,r*(.52+rand()*.58),r*.91,['#504767','#75698d','#8177a4','#453e61'][i%4]).rotation.set(a,rand()*2,a)
 if(d<131)solid(V(x,y,z),r)
}
batch(rocks)
for(let [x,y,z] of [[2.16,0,23],[-2.92,1.19,20],[4,-1.08,19],[9,2,14],[-9,2.6,13],[-13,0,-32],[28,6,-21],[12,1,-19],[-2.3,0,-35],[-5,3,25]]){
 const g=G(scene,x,y,z);g.rotation.set(rand(),rand(),rand())
 B(g,0,0,0,1.55,1.55,1.55,amber)
 for(let k of [-1,1])for(let j of [-1,1]){
  B(g,0,k*.73,j*.73,1.74,.16,.16,black);B(g,k*.73,0,j*.73,.16,1.74,.16,black);B(g,k*.73,j*.73,0,.16,.16,1.74,black)
 }
 for(let k of [-1,1])B(g,0,0,.8*k,.82,.26,.05,white,true)
 batch(g);movable.push({g,v:V(),spin:rand()*.26})
}
const arches=[]
for(let z of [13,-8,-29,-50]){
 let g=G(scene,0,0,z),r=z===-8?9.92:5.84
 const band=ring(g,0,0,0,r,.089,ice,true);band.material=band.material.clone()
 around(8,q=>{let a=G(g,-sin(q)*r,cos(q)*r,0);a.rotation.z=q;B(a,0,0,0,1.03,.31,.46,black);B(a,0,0,.27,.82,.139,.083,yellow,true);glow(a,0,0,.35,1.72,ice,.51)})
 arches.push({g,z,r,band,lit:false})
}
const flash=ring(scene,0,0,0,1,.032,ice,true);flash.material=flash.material.clone();flash.material.transparent=true;flash.visible=false
