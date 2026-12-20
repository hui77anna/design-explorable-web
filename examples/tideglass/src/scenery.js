// Tideglass • buildings in local metres. +Z faces the jetty.
function tideHouse(g,id,clock,mark){
 const navy='#183a58',teal='#068d9c',mint='#70dbbf',ivory='#fff0cd',gold='#ffb32f',cherry='#df3c35',blue='#3559a7',oak='#a14d31',rose='#f87b74'
 const B=(...args)=>nt(...args),C=(...args)=>Tt(...args),G=ht,P=Math.PI
 const dot=(g,x,y,z,r,c)=>me(g,x,y,z,r,r,r,c,1)
 const ring=(g,x,y,z,r,w,c)=>{let b=new $.Mesh(new $.TorusGeometry(r,w,7,36),Oi(c));b.position.set(x,y,z);b.castShadow=true;g.add(b);return b}
 const ray=(g,x,y,z,r,h,c)=>C(g,x,y,z,r,h,c,16).rotation.x=P/2
 const array=(n,fn)=>{for(let j=0;j<n;j++)fn(j*2*P/n,j)}
 const sides=[-1,1]
 function finial(a,h){C(a,0,h+.58,0,.045,1.4,oak);dot(a,0,h+1.32,0,.11,gold);B(a,.47,h+1,0,.9,.46,.07,cherry);B(a,.34,h+1,.044,.095,.46,.025,ivory)}
 function glazing(a,r,y,n,h){
  array(n,(q,j)=>{let b=G(a,Math.sin(q)*r,y,Math.cos(q)*r,q);B(b,0,0,0,r*4.6/n,h,.115,navy);B(b,0,.04,.068,r*3.5/n,h*.76,.04,j%3?teal:gold);B(b,0,0,.1,.06,h,.05,ivory);B(b,0,-h/2,.11,r*5/n,.115,.25,oak)})
 }
 function clockFace(a,y,z,r){
  ray(a,0,y,z,r+.13,.19,navy);ray(a,0,y,z+.12,r,.1,ivory);ring(a,0,y,z+.2,r,.065,gold)
  array(12,q=>B(a,.79*r*Math.sin(q),y+.79*r*Math.cos(q),z+.2,.055,.125,.055,navy).rotation.z=-q)
  for(let q of [-1.05,.8]){let p=G(a,0,y,z+.25);p.rotation.z=q;B(p,0,.28*r,0,.085,.65*r,.065,navy)}
  dot(a,0,y,z+.3,.104,cherry)
 }
 if(id==='home'){
  for(let k of sides){C(g,k*1.34,1.33,0,.108,2.8,teal);C(g,k*1.34,.27,0,.195,.51,navy);dot(g,k*1.34,2.84,0,.18,gold)}
  B(g,0,2.55,0,3.1,.28,.67,navy); B(g,0,1.5,0,2.57,1.94,.21,oak)
  vl(g,0,1.49,.12,1.85,1.8,clock)
  for(let j=-4;j<=4;j++){B(g,j*.34,2.62,.28,.343,.16,1.14,j%2?ivory:teal).rotation.x=.23;ray(g,j*.34,2.43,.826,.17,.12,j%2?ivory:teal)}
  clockFace(g,3.2,0,.66);return
 }
 let a=G(g,0,0,-.46,({mill:-.85,boatyard:.42,music:-.61,air:.79})[id]??-.19)
 Ai(g,0,-.3,6.9,5.4,.58)
 if(id==='light'){
  // Copper planetarium, brass refractor
  for(let [y,r,h,c] of [[.23,3.01,.46,oak],[1.47,2.67,2.42,ivory],[2.69,2.95,.27,teal],[2.94,2.66,.26,gold],[3.22,2.47,.37,navy]])C(a,0,y,0,r,h,c,20)
  glazing(a,2.65,1.71,14,1.24)
  me(a,0,3.18,0,2.41,2.43,2.41,teal,2)
  for(let j=0;j<6;j++)ring(a,0,3.2,0,2.42,.046,mint).rotation.y=j*P/6
  let tube=G(a,0,3.76,0,-.78);tube.rotation.x=-.52
  ;[[1.97,.58,1.4,navy],[2.69,.65,.29,gold],[3.39,.51,1.23,ivory],[4.04,.72,.47,navy],[4.3,.74,.14,gold],[4.39,.59,.1,teal]].forEach(([z,r,h,c])=>ray(tube,0,0,z,r,h,c))
  dot(a,0,5.72,0,.31,gold)
  ring(a,0,5.73,0,.63,.064,gold).rotation.x=1.1
  for(let i=0;i<4;i++)B(a,0,.11+i*.12,3.42-i*.22,1.87,.23,.46,ivory)
 }else if(id==='mill'){
  // Wind powered gondola wheel
  for(let k of sides)for(let f of sides)B(a,k*1.08,2.22,f*.71,.29,5.12,.31,teal).rotation.z=k*.46
  let wheel=G(a,0,4.45,0);wheel.userData.pivot=true;wheel.userData.wheel=true
  for(let f of sides)ring(wheel,0,0,.36*f,3.42,.116,cherry)
  ring(wheel,0,0,.43,2.9,.066,gold)
  let seats=[]
  array(10,(q,i)=>{
   let p=G(wheel);p.userData.seat=true;p.rotation.z=q;B(p,0,1.76,0,.116,3.53,.21,ivory)
   let seat=G(p,0,3.42,0);seats.push([seat,q]);let paint=[gold,teal,cherry,blue,rose][i%5]
   B(seat,0,-.62,0,1.02,.5,.89,paint,.09);B(seat,0,.01,0,1.08,.131,.92,paint)
   for(let k of sides)B(seat,k*.39,-.28,0,.077,.46,.68,ivory)
  })
  ray(wheel,0,0,0,.82,1.71,navy);ray(wheel,0,0,.94,.67,.19,gold);dot(wheel,0,0,1.04,.37,cherry)
  clock.push(t=>{wheel.rotation.z=t*.24;for(let [seat,q] of seats)seat.rotation.z=-q-wheel.rotation.z})
  fu(g,3.49,1.4,clock)
 }else if(id==='look'){
  for(let j=0;j<3;j++){
   let y=.19+j*1.75,w=2.16-j*.44
   B(a,0,y+.68,0,w*1.6,1.42,w*1.6,ivory)
   for(let k of sides)for(let f of sides)B(a,k*w*.79,y+.72,f*w*.79,.22,1.52,.22,cherry)
   for(let k of sides){B(a,0,y+.76,k*w*.81,.85,1.33,.12,navy);B(a,k*w*.81,y+.76,0,.12,1.33,.85,navy)}
   C(a,0,y+1.45,0,w*1.58,.17,gold,4).rotation.y=.785
   C(a,0,y+1.97,0,j===2?.09:w*.7,1.01,j===1?teal:navy,4,w*1.65).rotation.y=.785
  }
  finial(a,6.12)
 }else if(id==='music'){
  C(a,0,.29,0,3.07,.58,oak,20);C(a,0,.64,0,3.17,.16,gold,20)
  for(let j=-5;j<=5;j++){
   let p=G(a,0,.68,-1.02+.035*j*j);p.rotation.z=j*.245
   me(p,0,2.39,0,.81,2.78,.54,j%2?rose:'#ffce9c',1);B(p,0,2.51,.53,.083,4.45,.09,ivory)
  }
  dot(a,0,1.59,.48,.96,ivory);ring(a,0,1.59,.5,1.11,.07,gold)
  for(let j=-2;j<=2;j++)B(a,j*.7,.87,2,.56,.43,.67,j%2?teal:cherry,.08)
 }else if(id==='air'){
  C(a,0,1.19,0,2.5,2.38,ivory,12);glazing(a,2.47,1.22,12,1.22)
  C(a,0,2.47,0,2.89,.34,cherry);C(a,0,2.72,0,2.74,.22,gold)
  for(let j of sides)for(let k of sides)B(a,j*1.35,3.71,k*1.05,.12,2.12,.12,navy)
  let blimp=G(a,0,5.46,0);blimp.userData.pivot=true
  me(blimp,0,0,0,4.12,1.67,1.59,gold,2)
  for(let k of sides){me(blimp,1.96*k,0,0,.46,1.53,1.46,cherry,2);B(blimp,-3.22,k*.83,0,1.17,1.93,.2,teal).rotation.z=.46*k}
  B(blimp,.24,-1.62,0,2.21,.63,1,navy,.09);for(let j=0;j<4;j++)B(blimp,j*.48-.5,-1.59,.52,.31,.31,.065,mint)
  clock.push(t=>blimp.position.y=5.46+.17*Math.sin(t*1.44));fu(g,-4.25,1.65,clock)
 }else if(id==='circuit'){
  B(a,0,1.99,0,2.88,4,2.88,ivory)
  for(let k of sides)for(let j of sides)B(a,k*1.39,2.05,j*1.39,.25,4.15,.25,cherry)
  B(a,0,4,0,3.86,.3,3.86,navy);C(a,0,5.08,0,.33,2,teal,4,2.89).rotation.y=.785
  for(let j=0;j<4;j++){let face=G(a,0,0,0,j*P/2);clockFace(face,2.57,1.47,.94)}
  finial(a,5.99)
 }else if(id==='kite'){
  C(a,0,1.14,0,2.38,2.28,ivory,16);glazing(a,2.36,1.09,12,1.3)
  array(16,(q,j)=>{let p=G(a,0,0,0,q);B(p,0,2.44,2.38,1.1,.17,1.43,j%2?ivory:cherry).rotation.x=.35;dot(p,0,2.18,2.99,.25,j%2?ivory:cherry)})
  me(a,0,3.07,0,2.26,2.11,2.26,'#ff841a',2)
  B(a,0,5.26,0,.174,.69,.17,oak);me(a,.63,5.49,0,.97,.22,.48,'#499627',1).rotation.z=.37
 }else{
  for(let j of sides){
   let h=G(a,j*1.52,0,0);B(h,0,1.43,0,2.99,2.83,3.83,j===1?mint:ivory)
   for(let k of sides){B(h,k*.82,3.42,0,2.43,.24,4.47,j===1?teal:cherry).rotation.z=-k*.65;B(h,k*1.26,1.44,1.94,.11,2.86,.12,oak)}
   B(h,0,1.16,1.96,2.22,2.31,.14,navy)
   for(let i=0;i<7;i++)B(h,0,.32+i*.288,2.04,2.08,.22,.1,teal)
   for(let d of sides)for(let z of [-1.17,0,1.17]){
    B(h,d*1.503,1.63,z,.1,1.34,.9,navy);B(h,d*1.562,1.63,z,.05,1.13,.68,teal)
    B(h,d*1.61,1.63,z,.07,1.22,.075,ivory);B(h,d*1.62,1.61,z,.08,.085,.79,ivory)
   }
   for(let k of sides)for(let i=0;i<7;i++)B(h,k*.82,3.57,-2+i*.663,2.46,.056,.064,k===1?oak:navy).rotation.z=-k*.65
   ring(h,0,2.73,2.07,.43,.087,gold);ray(h,0,2.73,2,.36,.17,navy)
  }
 }
 for(let k of sides){
  Yr(g,k*3.81,0,-1.52,k<0?.88:.72,k*.74)
  for(let j=0;j<5;j++){let x=k*(2.56+.32*j),z=1.91-.28*j;me(g,x,.35,z,.61,.46+.28*(j%2),.53,j%2?'#42a761':'#88be37',1);dot(g,x,.86,z,.133,k===1?gold:rose)}
 }
}

function tidePier(r){
 const kiosk=ht(r,-3.53,.59,-1.52,1.12)
 const mint='#008797',cream='#fff0c9',blue='#173c55',gold='#ffb629'
 nt(kiosk,0,.43,0,1.86,.86,1.23,mint,.076)
 nt(kiosk,0,.87,.15,2.04,.139,1.66,cream)
 for(let k of [-1,1]){
  nt(kiosk,k*.839,1.34,0,.097,1.83,.099,blue)
  Tt(kiosk,k*.62,1.093,.41,.108,.315,gold,8,.083)
  me(kiosk,k*.62,1.29,.41,.129,.132,.129,k>0?'#ff8969':cream,1)
 }
 for(let j=-3;j<=3;j++){
  let paint=j%2?mint:cream
  nt(kiosk,.32*j,2.18,.024,.321,.155,1.76,paint).rotation.x=.22
  Tt(kiosk,.32*j,1.948,.91,.161,.14,paint,12).rotation.x=Math.PI/2
 }
 Tt(kiosk,0,2.63,0,.154,.722,'#e69c48',8,.024)
 for(let i=0;i<3;i++)me(kiosk,.045*i,3.02+i*.24,0,.35-i*.06,.297,.35-i*.06,[cream,'#ff7969',gold][i],1)
 Yr(r,-3.53,.547,-3.21,1.12,.89,true)
}
