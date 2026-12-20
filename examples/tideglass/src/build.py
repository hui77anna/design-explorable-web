"""Rebuild Tideglass against the Wind Isle template included with this checkout."""
from pathlib import Path as P
import json,subprocess,sys,tempfile,math,argparse
here=P(__file__).resolve().parent
skill=here.parents[2]/'skills'/'design-explorable-web'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('-o','--output',type=P,required=True)
output=parser.parse_args().output.resolve()
if output.suffix.lower() not in {'.htm','.html'}:
 parser.error('请选择 HTML 输出文件')
with tempfile.TemporaryDirectory() as td:
 f=P(td)/'base.html'
 subprocess.run([sys.executable,'-B',skill/'scripts/make-islands.py',here/'book.json','--scene-only','-o',f],check=True)
 html=f.read_text(encoding='utf-8')
before,body=html.split('<script id="runtime">')
s,after=body.split('</script>',1)
def ui(t):
 for x,y in [('WIND ISLE','TIDEGLASS'),('Wind Isle','Tideglass'),('风屿','星潮湾'),('Windmill','Skywheel'),('风车岛','风轮岛'),('风车和风向袋','摩天轮和风向袋'),('Lighthouse','Orrery'),('灯塔岛','星轨天文台'),('Lookout','Pagoda'),('观景台','望海阁')]:t=t.replace(x,y)
 return t
def cut(start,end,new):
 global s
 i=s.index(start);j=s.index(end,i+len(start));s=s[:i]+new+s[j:]
# id, name, action, x, z, radius, berth offset, departure angle
data=[
 ('light','星轨天文台','Orrery',12,-6.8,7.1,3,-1.59),
 ('music','贝壳剧场','Shell',28,5,6.45,-3,1.6),
 ('kite','橘子屋','Citrus',-1,-28,6.7,3,-1.6),
 ('air','飞艇站','Skydive',-26,10,7.24,3,-1.6),
 ('mill','风轮岛','Skywheel',-16,-12,7.16,-3,1.62),
 ('boatyard','双帆船坞','Boatyard',-5,17,6.25,3,-1.6),
 ('circuit','钟楼赛港','Regatta',11.5,22,5.87,-3,1.464),
 ('look','望海阁','Pagoda',23,-24,6.54,-3,1.61)]
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
places=dict(home=dict(id='home',title='Harbour',cn='星潮湾码头',at=[0,0],spot=[3.96,2.86,-3.32],yaw=1.061))
isles=[];boards=dict(home=[-.42,-3.47,.57,.36,.94])
for i,cn,en,x,z,r,dx,yaw in data:
 isles.append(dict(id=i,x=x,z=z,r=r))
 at=[8,32] if i=='circuit' else [x+dx,round(z+.892*r+2.91,2)]
 places[i]=dict(id=i,cn=cn,title=en,at=at,spot=[x,2.86,round(z+r*.89,2)],yaw=yaw)
 boards[i]=[1.67 if dx>0 else -1.67,round(r*.645,2),.91,.44 if dx>0 else -.44,.78]
rocks=[[-29,-25,2.32],[-31,-5,1.53],[-15,-30,1.34],[11,-30,1.18],[32,-11,1.83],[-17,27,1.86],[29,22,1.7],[-8,5,1.12],[4,13,.86],[3,-15,.83],[-33,22,.89],[19,11,.91]]
cut('Ze=[{id:"home"','Ti=[[8,32]', 'Ze='+J([places[k] for k in 'home light air mill boatyard circuit music kite look'.split()])+',Je='+J(isles)+',Ml='+J(rocks)+',')
cut('var H2={home:',',bM=.46','var H2='+J(boards))
cut('function dg(s,t){','function Xr(s,',(here/'scenery.js').read_text(encoding='utf-8')+'\nfunction dg(s,t){tideHouse(ht(s,3.96,.517,-3.32,-.66),"home",t)}')
cut('if(m.group=x,c.push(x),f<3)','for(let v of[-1,1]){let _=ht(s,8,0,32','m.group=x;c.push(x);lg(x,m.r);let g=ht(x,0,1.04,0);tideHouse(g,m.id,t,r);if(m.id==="circuit"){')
s=s.replace('CM=Hp.x-.85*$2,PM=Hp.z-.37*$2','CM=Hp.x,PM=Hp.z-.46')
s=s.replace('Al(s,-13,11.5,-18','Al(s,-31,12,-21').replace('Al(s,31.661,13,12','Al(s,34,14,-7').replace('Al(s,-32,8.07,20','Al(s,-18,10,29')
buoys=[[-5.96,2.172],[6.879,2.61],[-11.98,4.99],[12.79,6.43],[-7.49,-2.69],[-28,-13],[30,-16],[.1,10.741],[-19.8,23.49],[19.68,13.73]]
crates=[[7.693,3.74,1.08],[9.122,4.504,1.004],[-12,10.28,1.16],[-13,11.79,.966],[-23,-24,1.1],[-22,-22,.989],[8,-21,1.04],[9,-22,1.16],[16,33.25,1.13],[23,-9,1]]
rings=[[2,7.6],[-12,2],[32,15],[-32,-16],[14.21,32.74],[26,-10]]
cut('[[-5.96,2.172]',',...Ti.slice(1)',J(buoys)[:-1])
cut('[[7.693,3.74','){let g=ht(s,f,0,m,f*.463)',J(crates))
cut('[[2,7.6],[-9.44','){let x=ht(s,f,0,m,m*.8)',J(rings))
cut('Xr(r,-3.584,.579',';let o=ht(r,-3.126','tidePier(r)')
s=s.replace('U.userData.pivot&&(m=U)','U.userData.wheel&&(m=U)').replace('m.rotation.z+=S*[.142,.446,1.34][e.wind]','m.rotation.z+=S*[.096,.24,.508][e.wind],m.children.forEach(spoke=>{if(spoke.userData.seat)spoke.children[1].rotation.z=-spoke.rotation.z-m.rotation.z})')
s=s.replace('p=v=-.33','p=v=S==="mill"?.82:-.33')
for k,p in places.items():
 assert math.dist(p['at'],p['spot'][::2])<6.51
 x,z=p['at']
 for u in isles:
  assert math.hypot(x-u['x'],(z-u['z'])*1.18)>u['r']+2.42,(k,u)
 for a,b,r in rocks:assert math.hypot(a-x,b-z)>r+2.45,(k,a,b)
for a,b,*_ in buoys+crates+rings:
 for u in isles:assert math.hypot(a-u['x'],(b-u['z'])*1.18)>u['r']+1.15,(a,b,u)
s=s.replace(r'\u98CE\u5C7F','星潮湾')
assert '</script>' not in s
with output.open('xb') as fp:
 fp.write((ui(before)+'<script id="runtime">'+s+'</script>'+after).encode('utf-8'))
print('Checked berths and new scenery.')
