"""Build an editable, self-contained 3D world from a JSON manifest."""
import json, math, re, html, argparse, base64
from pathlib import Path
from urllib.parse import urlsplit
ASSETS=Path(__file__).resolve().parents[1]/'assets'/'world'
THEMES=('lava','ice','moss','plain')
def require(ok,s):
    if not ok:raise ValueError(s)
def num(x):return type(x) in (float,int) and math.isfinite(x)
def color(c):return isinstance(c,str) and re.fullmatch(r'#[0-9a-fA-F]{6}',c)
def validate(b,folder):
    require(isinstance(b,dict) and b.get('theme') in THEMES,'theme 须为 lava / ice / moss / plain')
    require(isinstance(b.get('title'),str) and b['title'].strip(),'填写 title')
    require(isinstance(b.get('objects'),list),'objects 须为数组')
    c=b.get("center","auto")
    require(c in ("auto","empty") or type(c)==int and 0<=c<len(b['objects']),"中央物件无效")
    require(isinstance(b.get('tagline',''),str) and type(b.get('quiet',False))==bool,'请检查副标题和减少动态设置')
    for theme,palette in b.get('colors',{}).items():
        require(theme in THEMES and all(k in ('rock','sea','sky') and color(v) for k,v in palette.items()),'配色应为 #RRGGBB')
    for i,o in enumerate(b['objects']):
        msg=f'第 {i+1} 件物件'
        require(isinstance(o.get('name'),str) and o['name'].strip(),msg+' 需要名称')
        require(o.get('type') in 'lab beacon crystal rover gate pine rocket box board custom'.split(),msg+' 模型无效')
        require(o.get('action') in 'read inspect switch collect world'.split(),msg+' 动作无效')
        if o['action']=='world':require(o.get('to') in THEMES,msg+' 需要目标环境 to')
        x,z=o['x'],o['z']
        require(num(x) and num(z) and math.hypot(x,z)<=8.56 and math.hypot(x,z+1.74)>=4.34,msg+' 请移至可用地面')
        require(all(math.hypot(x-p['x'],z-p['z'])>=1.54 for p in b['objects'][:i]),msg+' 距其他物件太近')
        require(num(o.get('scale',1)) and .4<=o.get('scale',1)<=1.65 and num(o.get('rotation',0)),msg+' 大小或旋转角无效')
        if o.get('url'):
            u=urlsplit(o['url'])
            require(u.scheme=='https' and u.hostname and '@' not in u.netloc and not re.search(r'[\s\\]',o['url']),msg+' 需要 HTTPS 链接')
        if o.get('image'):
            src=o['image']
            if not src.startswith('data:'):
                src=(folder/src).read_bytes()
                ext='png' if src.startswith(b'\x89PNG\r\n') else 'jpeg' if src.startswith(b'\xff\xd8\xff') else 'webp' if src.startswith(b'RIFF') and src[8:12]==b'WEBP' else ''
                o['image']='data:image/'+ext+';base64,'+base64.b64encode(src).decode()
            require(re.fullmatch(r'data:image/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+',o['image']) and len(o['image'])<=8000100,msg+' 仅支持 6 MB 内 PNG/JPEG/WebP')
        if o['type']=='custom':
            require(1<=len(o.get('parts',[]))<=100,msg+' 需要 1 至 100 个几何体')
            for p in o['parts']:
                require(p.get('shape') in ('sphere','box','cylinder') and color(p.get('color')),msg+' 部件类型或颜色无效')
                for v in (p['size'],p['at'],p.get('rotate',[0]*3)):
                    require(len(v)==3 and all(map(num,v)),msg+' 需要三维向量')
                require(min(p['size'])>0,msg+' 部件尺寸应大于零')
def render(file):
    b=json.loads(file.read_text(encoding='utf8'))
    validate(b,file.parent)
    def read(k):return (ASSETS/k).read_text(encoding='utf8')
    fields=dict(title=html.escape(b['title']),data=json.dumps(b,ensure_ascii=False,allow_nan=False).replace('<','\\u003c'),css=read('style.css'),
        engine='/*'+read('THREE-LICENSE.txt')+'*/\n'+read('three.min.js')+'\n;'+read('../orbit.js'),
        logic='(()=>{\n'+read('stage.js')+'\n'+read('ui.js')+'\n})()')
    return re.sub(r'@@(\w+)@@',lambda m:fields[m[1]],read('shell.html'))
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('manifest',type=Path)
    cli.add_argument('-o',required=True,type=Path)
    args=cli.parse_args()
    try:
        result=render(args.manifest)
        with args.o.open('x',encoding='utf8') as out:out.write(result)
        print(args.o)
    except (OSError,KeyError,ValueError,TypeError,AttributeError) as e:cli.error(str(e))
