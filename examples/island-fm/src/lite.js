// Keep the same gestures in a small Canvas renderer if WebGL is unavailable.
function simpleWorld(){
 const c=model.getContext('2d');let r,p,x,y,k,a;
 function aim(){
  p=orbit.pose;a=p.yaw;k=Math.sin(p.pitch);
  r=Math.min(W*.424,H*.327/Math.max(k,.623))*p.zoom;
  x=W*(.5-p.offsetX);y=H*((W<640?.61:.56)+p.offsetY);
 }
 function resize(){aim();model.width=W*2;model.height=H*2}
 function hit(u,v){
  const dx=(u-x)/r,dz=(v-y)/r/k,d=Math.hypot(dx,dz);
  return {d:d*2.637,a:Math.atan2(dz,dx)-a,part:d<1.035?'disc':'space'}
 }
 function circle(x,y,v,color,line=0){
  c.beginPath();c.arc(x,y,v,0,TAU);
  if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 function draw(){
  aim();c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,W,H);
  const theta=a+spinAngle;c.translate(x,y);c.scale(r/256,r/256);
  c.save();c.scale(1,k);c.shadowColor='#69422150';c.shadowBlur=32;c.shadowOffsetY=34;
  circle(0,7,256,'#082e49');c.shadowColor='transparent';circle(0,0,256,'#95ffff');
  let g=c.createRadialGradient(0,0,26,0,0,254);
  for(const [stop,color] of [[0,'#e4fcba'],[.26,'#6fffea'],[.5,'#03c1d0'],[.98,'#043363']])g.addColorStop(stop,color);
  circle(0,0,254,g);
  for(let j=0;j<60;j++)circle(0,0,116+j*2.3,j%12?'#ddffff3a':'#ffffff9a',1);
  c.rotate(theta);
  for(let i=0;i<80;i++){c.fillStyle='#e3fffaac';c.fillRect(241,0,i%4?3:7,1.8);c.rotate(TAU/80)}
  c.fillStyle='#fff';c.font='bold 10px serif';c.textAlign='center';c.fillText('I S L A N D    F M',0,-218);
  circle(0,0,108,'#f8fff5');circle(0,0,102,'#ffda80');
  for(let j=0;j<16;j++)circle(Math.cos(j)*63,Math.sin(j)*46,22,['#409142','#8bb735','#e2ae55'][j%3]);
  c.restore();
  const parts=[[-54,0],[24,-15],[123,88]].map(([X,Y],i)=>({i,u:X*Math.cos(theta)-Y*Math.sin(theta),v:k*(X*Math.sin(theta)+Y*Math.cos(theta))}));
  for(const {i,u,v} of parts.sort((a,b)=>a.v-b.v)){
   c.save();c.translate(u,v);c.scale(1,Math.max(.38,Math.cos(p.pitch)));
   if(!i){
    c.fillStyle='#9b5217';c.fillRect(-4,-97,9,98);c.translate(0,-95);
    for(let j=0;j<8;j++){c.fillStyle=j%2?'#318444':'#65ac35';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(38,-39,67,0);c.quadraticCurveTo(38,-15,0,0);c.fill();c.rotate(PI*.25)}
   }else if(i===1){
    for(let j=0;j<6;j++){c.fillStyle=j%2?'#f2421a':'#fff6da';c.fillRect(j-28,-22*j-22,56-j*2,22)}
    c.fillStyle='#092e48';c.fillRect(-29,-137,58,8);c.fillRect(-4,-104,8,12);c.fillStyle='#ffdb3c';c.fillRect(-16,-161,32,24);
    c.beginPath();c.moveTo(-24,-161);c.lineTo(0,-181);c.lineTo(24,-161);c.fillStyle='#f53414';c.fill()
   }else{
    c.fillStyle='#e94917';c.fillRect(-34,-6,68,12);
    for(let sign of [-1,1]){c.beginPath();c.moveTo(sign*2,-11);c.lineTo(sign*2,-74);c.lineTo(sign*33,-11);c.fillStyle=sign<0?'#ff4b23':'#fff7cb';c.fill()}
   }
   c.restore()
  }
 }
 return {hit,draw,resize,center:()=>({x,y,radius:r})}
}
