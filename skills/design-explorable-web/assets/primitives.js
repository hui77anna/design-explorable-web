const V=(...v)=>new T.Vector3(...v),G=(g,x=0,y=0,z=0)=>{const a=new T.Group();g.add(a);a.position.set(x,y,z);return a}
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
