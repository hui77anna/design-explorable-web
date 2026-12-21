
let model=$('#model');
const HOME={yaw:-.18,pitch:.62,zoom:1,offsetX:0,offsetY:0};
const orbit=createExplorableOrbit({...HOME,detail:true,pitchLimits:[.219,1.53],zoomLimits:[.73,1.46],sensitivity:.86,damping:5.8,reduced:reduce.matches});
let W=0,H=0;
function shade(){
 const paper=$('#shade'),wide=innerWidth>670,sc=innerWidth,w=paper.width=wide?1650:880,h=paper.height=Math.ceil(w*innerHeight/sc);
 const c=paper.getContext('2d');
 function palm(x,y,r,s,flip){
  c.save();c.translate(x,y);c.rotate(r);c.scale(s,s*flip);
  // A frond silhouette defined relative to its curved centre vein.
  c.fillStyle='#586636';c.beginPath();c.moveTo(-20,-6);c.quadraticCurveTo(270,3,540,181);c.quadraticCurveTo(240,6,-20,11);c.closePath();c.fill();
  for(const f of [1,-1])for(let i=0;i<15;i++){
   const t=(i+(f>0?.15:.67))/15,u=t*491,x=u,y=14*t+147*t*t;
   const length=(243-168*t*t+14*Math.cos(i*7.24))*(f===1?1.25:.95);
   const angle=(.46*t)+f*(1.32-t*.976+.044*Math.sin(i*5.3));
   c.save();c.translate(x,y);c.rotate(angle);c.scale(length,length*f);
   const b=.32+.06*Math.sin(i*12.1);
   c.beginPath();c.moveTo(-.02,0);c.bezierCurveTo(.32,-.055,.67,.113,1,b);
   c.bezierCurveTo(.77,.19,.48,.17,.25,.116);c.quadraticCurveTo(.088,.073,-.02,0);c.fill();c.restore();
  }
  c.restore()
 }
 if(wide){palm(w+90,-124,1.95,.97,1);palm(-118,h*.874,-.91,.79,1);palm(-67,h*.904,-.03,.86,1)}
 else{palm(w+134,-39,1.83,.96,1);palm(-149,h*.855,-.77,.75,1);palm(-125,h*.85,-.08,.85,1)}
 paper.style.filter='blur('+Math.max(2,sc*.0021)+'px)';
}
function makeWorld(){
 const T=THREE,v3=(x,y,z)=>new T.Vector3(x,y,z);
 let seed=93211;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const renderer=new T.WebGLRenderer({canvas:model,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,6,-6,.1,95),ray=new T.Raycaster(),pointer=new T.Vector2();
 const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
 const deck=group(scene);
 const cache=new Map();
 function paint(hex,shine=.05,exp=48,extras={}){
  return new T.MeshPhongMaterial({color:hex,specular:new T.Color().setScalar(shine),shininess:exp,...extras})
 }
 function mat(x){
  if(x?.isMaterial)return x;
  if(!cache.has(x))cache.set(x,paint(x));return cache.get(x)
 }
 function tex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return t;
 }
 const env=tex(1024,512,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,0,h);
  [[0,'#eff6ff'],[.19,'#fffeee'],[.4,'#e0eff3'],[.412,'#637782'],[.465,'#23343c'],[.48,'#fffef7'],[.55,'#ffebd0'],[.6,'#79543d'],[.7,'#ffdfb0'],[1,'#f7dbc0']].forEach(([a,col])=>g.addColorStop(a,col));c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#ffffff';for(const x of [50,320,400,670,735,970])c.fillRect(x,54,35,281);
  c.fillStyle='#394955';for(const x of [96,354,705])c.fillRect(x,117,21,203)
 });
 env.mapping=T.EquirectangularReflectionMapping;
 const chrome=paint(0xd5d5c7,.76,94,{envMap:env,reflectivity:.84,combine:T.MixOperation});
 const brass=paint(0xe6a44b,.39,92,{envMap:env,reflectivity:.36});
 const jet=paint(0x192934,.15,65,{envMap:env,reflectivity:.10,combine:T.MixOperation});
 const light=0xfffae6;
 function mesh(parent,geo,color,x=0,y=0,z=0,casts=true){
  let m=new T.Mesh(geo,mat(color));parent.add(m);m.position.set(x,y,z);m.castShadow=casts;m.receiveShadow=true;return m;
 }
 const geomCache=new Map();
 function geo(key,fn){if(!geomCache.has(key))geomCache.set(key,fn());return geomCache.get(key)}
 function soften(w,h,d,r,b){
  return geo([w,h,d,r,b].join('/'),()=>{
   const count=r>.08?12:6,g=new T.BoxGeometry(w,h,d,count,4,count);
   const pos=g.attributes.position,norm=g.attributes.normal;
   const center=new T.Vector3(),u=new T.Vector3(),p=new T.Vector3();
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i);
    const t=(v,span,a,n)=>{if(Math.abs(v)<.00001)return 0;let s=Math.sign(v),q=Math.abs(v)/(span/2);return s*(span/2-a*(1-Math.max(0,(q-2/n)/(1-2/n))))};
    p.set(t(p.x,w,r,count),t(p.y,h,b,4),t(p.z,d,r,count));
    center.set(clamp(p.x,r-w/2,w/2-r),clamp(p.y,b-h/2,h/2-b),clamp(p.z,r-d/2,d/2-r));
    u.subVectors(p,center);const xz=Math.hypot(u.x,u.z),f=Math.max(xz,r-b,1e-7);
    let cx=center.x+(r-b)*u.x/f,cz=center.z+(r-b)*u.z/f;
    u.set(p.x-cx,p.y-center.y,p.z-cz);
    if(u.length()<1e-5)u.fromBufferAttribute(norm,i);
    u.normalize();pos.setXYZ(i,cx+u.x*b,center.y+u.y*b,cz+u.z*b);norm.setXYZ(i,u.x,u.y,u.z)
   }return g
  })
 }
 function box(g,w,h,d,x,y,z,c,r=0,b=r){
  r=Math.min(w/2-.0001,d/2-.0001,r);b=Math.min(r,h/2-.0001,b);
  const shape=r<=0?geo('b'+[w,h,d],()=>new T.BoxGeometry(w,h,d)):soften(w,h,d,r,b);
  return mesh(g,shape,c,x,y,z)
 }
 function cyl(g,r,h,x,y,z,c,n=48,r2=r){
  return mesh(g,geo('c'+[r,r2,h,n],()=>new T.CylinderGeometry(r,r2,h,n)),c,x,y,z)
 }
 function ring(g,r,t,x,y,z,c,n=96){
  let m=mesh(g,geo('r'+[r,t,n],()=>new T.TorusGeometry(r,t,9,n)),c,x,y,z,false);m.rotation.x=-PI/2;return m
 }
 function sphere(g,w,h,d,x,y,z,c,seg=16){
  const m=mesh(g,geo('s'+seg,()=>new T.SphereGeometry(1,seg,Math.max(6,seg*.68|0))),c,x,y,z);
  m.scale.set(w,h,d);return m
 }
 function dot(g,w,h,d,x,y,z,c,detail=0){
  let m=mesh(g,geo('d'+detail,()=>new T.IcosahedronGeometry(1,detail)),c,x,y,z);
  m.scale.set(w,h,d);m.rotation.y=rnd()*TAU;return m
 }
 function plane(g,w,h,material,x,y,z,flat=true){
  const p=mesh(g,geo('p'+[w,h],()=>new T.PlaneGeometry(w,h)),material,x,y,z,false);if(flat)p.rotation.x=-PI/2;return p
 }
 function sticker(g,cw,ch,w,h,x,y,z,draw,flat=true){
  const m=new T.MeshBasicMaterial({map:tex(cw,ch,draw),transparent:true,depthWrite:false});
  return plane(g,w,h,m,x,y,z,flat)
 }
 const key=new T.DirectionalLight(0xffefd4,2.7);key.position.set(-4,10,5);scene.add(key);
 key.castShadow=true;key.shadow.mapSize.set(1536,1536);
 Object.assign(key.shadow.camera,{left:-3.4,right:3.4,top:3.4,bottom:-3.4,near:1,far:26});
 key.shadow.normalBias=.014;key.shadow.bias=-.00035;key.shadow.radius=3;
 scene.add(new T.HemisphereLight(0xfffcf6,0xffdfbf,1.65));
 const rim=new T.DirectionalLight(0xcdeeff,1.66);rim.position.set(4,6,-7);scene.add(rim);
 const fill=new T.DirectionalLight(0xfff2e4,.74);fill.position.set(2,1,5);scene.add(fill);
 const R=2.637,discY=.355;
 // Clear edge and thin metallic underside.
 const rotor=group(deck,0,.317,0);
 cyl(rotor,R,.068,0,0,0,0x15788a,180);
 ring(rotor,R-.012,.022,0,.016,0,chrome,180);
 ring(rotor,R-.012,.013,0,-.032,0,0x074e60,180);
 const ink=tex(512,512,(c)=>{
  const g=c.createRadialGradient(256,256,12,256,256,250);
  g.addColorStop(0,'#653917a9');g.addColorStop(.48,'#71492278');g.addColorStop(.75,'#6f441e37');g.addColorStop(1,'#97632600');
  c.fillStyle=g;c.fillRect(0,0,512,512)
 });
 const shadow=new T.MeshBasicMaterial({transparent:true,map:ink,depthWrite:false,opacity:.61});
 plane(deck,6.93,6.93,shadow,.07,-.024,.025).receiveShadow=false;
 const uniforms={deep:{value:new T.Color('#063b72')},sea:{value:new T.Color('#00cec8')},shine:{value:0},whirl:{value:0}};
 const vinyl=paint(0xffffff,.025,96,{map:tex(2,2,ctx=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,2,2)})});
 vinyl.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.fragmentShader='uniform vec3 deep, sea; uniform float shine, whirl;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
   'vec2 xy=vMapUv*2.-1.;float rad=length(xy);float ang=atan(xy.y,xy.x);',
   'float phase=ang+whirl;float f=rad*575.;float groove=sin(f)*.5+.5;',
   'float aa=1.-smoothstep(2.,4.8,fwidth(f));float ribbon=pow(abs(sin(phase+.85)),27.0);',
   'float reflection=.078*pow(abs(cos(phase+.88)),11.)+.24*ribbon+.045*pow(abs(cos(phase+1.2)),52.);',
   'float water=1.-smoothstep(.424,.946,rad);water=.018+water*.91+.027*cos(rad*23.)+.014*sin(rad*73.);',
   'vec3 col=mix(deep,sea,clamp(water,0.,1.));',
   'col+=sea*(.016+.044*aa)*groove;col*=1.-.27*groove*aa;',
   'col+=vec3(.74,1.,1.)*reflection*(.66+.33*groove*aa);',
   'float band=pow(abs(sin(phase+.48)),16.)+.57*pow(abs(sin(phase-1.29)),28.);',
   'vec3 prism=.55+.45*cos(vec3(.3,2.4,4.8)+sin(phase*2.3)*7.3+rad*3.0);',
   'col+=smoothstep(.54,.93,rad)*band*(prism*.53+.042);',
   'col+=.29*vec3(.67,.89,1.)*(1.-smoothstep(.0,.0025,abs(rad-.948)));',
   'col+=vec3(.48,.76,.84)*(1.-smoothstep(.0,.004,abs(rad-.976)))*.44;',
   'if(rad<.468){col=mix(sea,vec3(.38,.95,.80),.57+sin(rad*89.+sin(ang*8.))*.09);}',
   'col+=.51*(1.-smoothstep(0.,.009,abs(rad-.468)));',
   'col+=shine*vec3(.32,.27,.19)*(1.-smoothstep(.35,1.,rad));diffuseColor.rgb*=col;'
  ].join('\n'))
 };
 const disc=mesh(rotor,new T.CircleGeometry(R,180),vinyl,0,.038,0,false);disc.rotation.x=-PI/2;
 // Small screen-printed details that physically travel with the record.
 sticker(rotor,1536,1536,R*2,R*2,0,.042,0,(c,w,h)=>{
  c.translate(768,768);
  for(let i=0;i<125;i++){
   let a=i*TAU/125;c.save();c.rotate(a);c.fillStyle='#9ceeffb5';c.fillRect(-2,733,4,i%5?7:12);c.restore()
  }
  for(let i=0;i<56;i++){
   let a=TAU*rnd(),r=321+103*rnd();c.save();c.rotate(a);c.translate(0,r);c.lineWidth=2.8;c.strokeStyle='#ffffff9e';c.beginPath();c.moveTo(-7,0);c.lineTo(8+16*rnd(),0);c.stroke();c.restore()
  }
  for(let side=0;side<2;side++){
   c.save();c.rotate(side*PI+.65);c.textAlign='center';c.font='600 23px Avenir,Arial';c.fillStyle='#f4ead3';
   const s=side?'S E A    S A L T    •    0 1':'I S L A N D    F M';
   for(let i=0;i<s.length;i++){c.save();c.rotate((i-s.length/2)*.025);c.fillText(s[i],0,-646);c.restore()}
   for(const a of [-.30,.30]){c.save();c.rotate(a);c.beginPath();c.arc(0,-653,5,0,TAU);c.fill();c.restore()}
   c.restore()
  }
  for(let i=0;i<3;i++){
   c.save();c.rotate(1.88+i*.36);c.translate(0,518+i%2*36);c.beginPath();c.moveTo(-26,0);
   for(let j=0;j<3;j++)c.quadraticCurveTo(j*18-17,-11,j*18-8,0);
   c.strokeStyle='#9de8edb3';c.lineWidth=4.6;c.stroke();c.restore();
  }
 });
 const isle=group(rotor,0,.05,0);
 const land=group(isle);land.scale.setScalar(1.075);
 // Foamy edge, honey-coloured rocks, palm grove and the little keeper's lighthouse.
 const aqua=paint(0x43dad0,.11,120), foam=paint(0xfffee5,.06,33);
 cyl(land,.945,.034,0,.014,0,aqua,64,1.028);
 sphere(land,.998,.11,.908,.008,.038,.02,0xffdb8a,26);
 dot(land,.745,.216,.61,-.126,.056,.012,0xf9c56d,2);
 for(let i=0;i<25;i++){
  const a=i*TAU/25,r=.976+.038*Math.sin(5*a);
  let m=sphere(land,.074+rnd()*.112,.018,.055+rnd()*.05,r*Math.sin(a),.034,.91*r*Math.cos(a),i%3?foam:0x99ffff,9);
  m.rotation.y=a;
 }
 let rocks=[0xc5834a,0xe7a455,0xf9c679,0xe8ad68];
 for(let i=0;i<19;i++){
  const a=TAU*rnd(),r=.72+rnd()*.17,l=.06+rnd()*.155;
  dot(land,l,l*.95,l*.82,Math.sin(a)*r,.104,Math.cos(a)*r*.89,rocks[i%4],0);
 }
 const greens=[0x387f36,0x91c834,0x50ac38,0x208642,0xb4cf36];
 for(let i=0;i<36;i++){
  let a=rnd()*TAU,r=.29+rnd()*.46,l=.089+rnd()*.119;
  if(Math.cos(a)>.52&&Math.sin(a)>-.5)r*=.8;
  dot(land,l,l*1.14,l*.9,r*Math.sin(a)-.043,.174+rnd()*.1,r*Math.cos(a)*.76,greens[i%5],1)
 }
 function palm(g,x,z,h,lean,leanZ){
  const p=group(g,x,.14,z);p.scale.setScalar(h);
  const curve=new T.QuadraticBezierCurve3(v3(0,0,0),v3(lean*.1,.58,leanZ*.34),v3(lean,1,leanZ));
  mesh(p,new T.TubeGeometry(curve,8,.041,8,false),0x92521c);
  for(let i=0;i<9;i++){
   const t=i/9,pt=curve.getPoint(t),q=cyl(p,.038,.095,pt.x,pt.y,pt.z,0xb57529,8,.056);
   q.quaternion.setFromUnitVectors(v3(0,1,0),curve.getTangent(t))
  }
  const crown=group(p,lean,1,leanZ);
  for(let n=0;n<10;n++){
   const len=n%2?.63:.49,bend=n%2?.2:.29,dip=n%2?.16:-.06,verts=[],idx=[],count=9;
   for(let i=0;i<=count;i++){
    const f=i/count,y=Math.sin(f*PI)*bend-f*dip,b=(i%3===1?.78:1)*Math.sin(Math.pow(f,.83)*PI)*.141;
    verts.push(len*f,y-b*.51,-b,len*f,y,0,len*f,y-b*.45,b);
    let a=i*3;if(i<count)idx.push(a,a+1,a+3,a+3,a+1,a+4,a+1,a+2,a+4,a+4,a+2,a+5)
   }
   let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setIndex(idx);geom.computeVertexNormals();
   const leaf=mesh(crown,geom,[0x15884d,0x389932,0x71bd27,0x60b928,0x0c8546][n%5]);
   leaf.material.side=T.DoubleSide;leaf.rotation.y=n*TAU/10+.13;leaf.rotation.x=(rnd()-.5)*.45;
  }
  for(let j=0;j<3;j++)dot(crown,.07,.08,.07,Math.cos(j*2)*.06,-.052,Math.sin(j*2)*.08,0xb55a14,1)
 }
 palm(land,-.38,.05,1.23,-.33,-.09);palm(land,-.3,.34,.76,-.42,.13);
 const tower=group(land,.266,.21,-.138);
 const brick=paint(0xff3515,.13,49);cyl(tower,.295,.166,0,.032,0,0xaf6932,18,.315);
 for(let i=0;i<5;i++)cyl(tower,.264-.022*(i+1),.19,0,.195+i*.19,0,i%2?brick:light,24,.264-.022*i);
 for(let i=0;i<4;i++){
  let arc=group(tower);arc.rotation.y=i*PI/2;
  box(arc,.075,.115,.026,0,.582,.217,0x08425a,.012);
  box(arc,.1,.026,.043,0,.52,.229,brick,.009);
 }
 box(tower,.104,.184,.026,0,.187,.26,0x245264,.009);
 cyl(tower,.257,.074,0,1.073,0,0x114454,30,.182);cyl(tower,.272,.039,0,1.126,0,light,30);
 ring(tower,.246,.014,0,1.267,0,0x204752,36);
 for(let i=0;i<10;i++)cyl(tower,.012,.146,.246*Math.cos(i*.628),1.195,.246*Math.sin(i*.628),0x22404b,7);
 const lamp=new T.MeshBasicMaterial({color:0xffdd70});
 cyl(tower,.149,.242,0,1.256,0,lamp,16);
 for(let i=0;i<6;i++)cyl(tower,.013,.236,.148*Math.cos(i*PI/3),1.26,.148*Math.sin(i*PI/3),0x283938,8);
 cyl(tower,.039,.169,0,1.459,0,brick,20,.222);sphere(tower,.047,.067,.047,0,1.568,0,brass);
 cyl(tower,.013,.232,0,1.675,0,0xa65b1d,8);
 const flag=mesh(tower,new T.ConeGeometry(.066,.284,3),0xff4521,.139,1.73,0);flag.rotation.z=-PI/2;
 const skiff=group(isle,1.21,.024,.80);skiff.rotation.y=-.51;skiff.scale.setScalar(1.66);
 sphere(skiff,.239,.052,.091,0,.03,0,0xdb3010,16);
 sphere(skiff,.249,.02,.10,0,.05,0,0xffbb33,16);
 sphere(skiff,.233,.014,.085,0,.068,0,0xfff5cc,16);
 cyl(skiff,.009,.424,.006,.261,0,brass,8);
 for(let j=0;j<2;j++){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([.013*(j?1:-1),.1,0,j?.196:-.172,.105,0,.013*(j?1:-1),j?.401:.455,0],3));geo.computeVertexNormals();
  mesh(skiff,geo,paint(j?0xfffbea:0xff4212,.08,62,{side:T.DoubleSide}));
  if(!j){
    const stripe=new T.BufferGeometry();
    stripe.setAttribute('position',new T.Float32BufferAttribute([-.013,.202,.002,-.124,.202,.002,-.013,.241,.002,-.107,.241,.002],3));stripe.setIndex([0,1,2,1,2,3]);stripe.computeVertexNormals();
    mesh(skiff,stripe,new T.MeshBasicMaterial({color:0xfff6dc,side:T.DoubleSide}));
  }
 }
 for(let i=0;i<3;i++)sphere(skiff,.104-i*.02,.012,.025,-.26-i*.074,-.009,.052*Math.cos(i*3),light,9);
 const pennant=mesh(skiff,new T.ConeGeometry(.034,.137,3),0xff4210,.064,.464,0);pennant.rotation.z=-PI/2;
 const moving=new Set([rotor,skiff]);
 function batch(parent){
  parent.updateWorldMatrix(true,true);
  const inv=parent.matrixWorld.clone().invert(),groups=new Map();
  function visit(o){
   if(moving.has(o))return;
   if(o.isMesh&&!o.material.transparent&&o.geometry.attributes.uv&&o.geometry.attributes.normal&&o.castShadow&&o.material!==lamp){
    if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push(o)
   }
   for(const child of o.children)visit(child);
  }
  parent.children.forEach(visit);
  for(let [material,bucket] of groups){
   if(bucket.length<3)continue;const p=[],n=[],uv=[],idx=[];
   for(let o of bucket){
    const geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)),off=p.length/3;
    p.push(...geo.attributes.position.array);n.push(...geo.attributes.normal.array);uv.push(...geo.attributes.uv.array);
    if(geo.index){for(let i of geo.index.array)idx.push(off+i)}else for(let i=0;i<geo.attributes.position.count;i++)idx.push(off+i);
    geo.dispose();o.removeFromParent();
   }
   const g=new T.BufferGeometry();
   for(let [name,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
   g.setIndex(idx);mesh(parent,g,material)
  }
 }
 batch(rotor);batch(skiff);
 let scale=1,ground=.56;
 function aim(p){
  const s=Math.sin(p.pitch),c=Math.cos(p.pitch),a=Math.sin(p.yaw),b=Math.cos(p.yaw);
  const compact=innerHeight<=650&&innerWidth/innerHeight>=1.3;
  const top=compact?0:W<720?Math.min(92,H*.18):W<980?36:14;
  const upper=Math.max(2.64*s,2.19*c+.36*s,1.68*c+1.38*s);
  const lower=R*s;
  const span=upper+lower;
  scale=Math.min((H-top)*.81/span,W*(W<620?.864:.89)/(R*2))*p.zoom;
  const u=W/scale/2,v=H/scale/2;
  ground=.5+(upper-lower)*.5*scale/H+top*.51/H;
  const shift=ground-.5-p.offsetY;
  cam.left=-u+2*u*p.offsetX;cam.right=u+2*u*p.offsetX;
  cam.top=v+2*v*shift;cam.bottom=-v+2*v*shift;
  cam.position.set(a*c*30,s*30+discY,b*c*30);cam.lookAt(0,discY,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function hit(x,y){
  pointer.set(x*2/W-1,1-y*2/H);ray.setFromCamera(pointer,cam);
  const t=(discY-ray.ray.origin.y)/ray.ray.direction.y;
  const q=ray.ray.at(t,v3(0,0,0)),d=Math.hypot(q.x,q.z);
  const part=d<=R+.054||ray.intersectObjects(rotor.children,true).some(h=>h.object.isMesh&&!h.object.material.transparent)?'disc':'space';
  return {part,d,a:Math.atan2(q.z,q.x)}
 }
 function resize(){
  renderer.setPixelRatio(Math.min(2.45,Math.max(1.25,window.devicePixelRatio||1),Math.sqrt(3700000/(W*H))));
  renderer.setSize(W,H,false);aim(orbit.pose);
 }
 function draw(dt){
  const p=orbit.pose;aim(p);rotor.rotation.y=-spinAngle;
  uniforms.whirl.value=-p.yaw-spinAngle;
  uniforms.shine.value=active?.mode==='disc' ? .18 : 0;
  lamp.color.setHex(playing?0xfff495:0xffc14b);
  skiff.rotation.z=playing&&!reduce.matches ? .035*Math.sin(audio.currentTime*2.06):0;
  renderer.render(scene,cam)
 }
 return {resize,draw,hit,center:()=>({x:W/2,y:ground*H,radius:R*scale})}
}
