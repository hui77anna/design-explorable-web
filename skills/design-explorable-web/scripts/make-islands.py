"""Build a self-contained Wind Isle document from an owner-supplied catalog."""
import argparse
import base64
import html
import json
import re
from pathlib import Path
from urllib.parse import urlsplit


TEMPLATE = Path(__file__).resolve().parent.parent / 'assets' / 'wind-isle.html'
MARKER = '<script id="files" type="application/json">'
ISLANDS = ('home', 'light', 'air', 'mill', 'boatyard', 'circuit', 'music', 'kite', 'look')
FIELDS = {'island', 'title', 'subtitle', 'text', 'image', 'url', 'html'}


def unique_object(pairs):
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError(f'JSON 字段 {key!r} 出现了两次')
        obj[key] = value
    return obj


def validate_keys(obj, allowed, where):
    if not isinstance(obj, dict):
        raise ValueError(f'{where} 必须是 JSON 对象')
    unexpected = obj.keys() - allowed
    if unexpected:
        raise ValueError(f'{where} 有未知字段 {", ".join(sorted(unexpected))}')


def string(value, where, required=False):
    if not isinstance(value, str) or '\x00' in value:
        raise ValueError(f'{where} 必须是文本')
    value = value.strip()
    if required and not value:
        raise ValueError(f'{where} 不能为空')
    return value


def validate_link(value):
    try:
        parsed = urlsplit(value)
        host = parsed.hostname
        valid = (parsed.scheme == 'https' and host and not parsed.username
                 and '@' not in parsed.netloc and parsed.port != 0
                 and not any(ch.isspace() or ord(ch) < 32 or ch in '\\<>"' for ch in value))
    except ValueError:
        valid = False
    if not valid:
        raise ValueError('url 应为完整的 HTTPS 链接，不含空格或账号密码')


def image_mime(data):
    if data.startswith(b'\x89PNG\r\n\x1a\n') and data[12:16] == b'IHDR':
        return 'image/png'
    if data.startswith(b'\xff\xd8\xff'):
        return 'image/jpeg'
    if data.startswith((b'GIF87a', b'GIF89a')):
        return 'image/gif'
    if data.startswith(b'RIFF') and data[8:12] == b'WEBP':
        return 'image/webp'
    raise ValueError('无法识别图片文件头，请用 PNG、JPEG、GIF 或 WebP 文件')


def embed(path, field):
    if not path.is_file():
        raise ValueError(f'{field} 找不到本地文件 {path}')
    raw = path.read_bytes()
    if field == 'html':
        if path.suffix.lower() not in ('.html', '.htm'):
            raise ValueError('html 需要一个 .html 或 .htm 文件')
        body = raw.decode('utf-8-sig')
        if not body.strip() or '\x00' in body:
            raise ValueError('html 需要有内容的 UTF-8 网页')
        return base64.b64encode(body.encode('utf-8')).decode('ascii')
    mime = image_mime(raw)
    return f'data:{mime};base64,' + base64.b64encode(raw).decode('ascii')


def read_catalog(source, default_title):
    spec = json.loads(source.read_text(encoding='utf-8-sig'), object_pairs_hook=unique_object)
    validate_keys(spec, {'title', 'mark', 'items'}, '清单')
    title = string(spec.get('title', default_title), '清单 title', required=True)
    mark = string(spec.get('mark', 'WI'), '清单 mark', required=True)
    if not re.fullmatch(r'[A-Za-z0-9]{1,3}', mark):
        raise ValueError('mark 请用 1 至 3 个英文字母或数字')
    items = spec.get('items')
    if not isinstance(items, list) or len(items) > len(ISLANDS):
        raise ValueError('items 必须是含 0 到 9 件作品的数组')
    used, works = set(), []
    for index, obj in enumerate(items, 1):
        try:
            validate_keys(obj, FIELDS, '作品')
            item = {key: string(value, key) for key, value in obj.items()}
            item = {key: value for key, value in item.items() if value}
            island = item.get('island')
            if island not in ISLANDS:
                raise ValueError(f'island 请选择 {", ".join(ISLANDS)}')
            if island in used:
                raise ValueError(f'同一地点只能放一件作品，{island} 已被使用')
            if 'title' not in item:
                raise ValueError('请填写作品 title')
            if 'html' in item and item.keys() & {'text', 'image', 'url'}:
                raise ValueError('html 与 text、image、url 不能放在同一件作品中')
            if 'url' in item:
                validate_link(item['url'])
            for key in ('image', 'html'):
                if key in item:
                    item[key] = embed(source.parent / item[key], key)
        except (OSError, ValueError) as exc:
            raise ValueError(f'第 {index} 件作品有误，{exc}') from exc
        used.add(island)
        works.append(item)
    return {'title': title, 'mark': mark.upper(), 'items': works}


def scene_only(page):
    """For empty islands, use draggable models and light controls at every berth."""
    def change(old, new):
        nonlocal page
        if page.count(old) != 1:
            raise ValueError(f'海岛模板版本不匹配，请核对 {old[:30]}')
        page = page.replace(old, new)

    def between(start, end, new):
        i = page.index(start)
        j = page.index(end, i + len(start))
        change(page[i:j], new)

    # The same template is also used by the optional exhibit editor. Do not
    # instantiate its menus, direct links or work viewer in a scene-only build.
    page = re.sub(r'[ \t]*<button (?:id="(?:direct|mapStudio)"|data-menu="works")[^>]*>.*?</button>', '', page)
    change('暂时无法显示海岛，可以直接看作品。', '暂时无法显示海岛。请使用支持 WebGL 2 的浏览器。')
    between('<section id="viewer"', '</main>', '')
    # Omit the editor's embedded HTML template as well as the viewer. A
    # WebGL failure only needs a short message, even for a lost context.
    between('<script id="runtime">', "try{if(!document.getElementById('world')", """<script id="runtime">
    (() => {
      const get = id => document.getElementById(id);
      const book = JSON.parse(get("files").textContent);
      window.isleLibrary = {book};
      get("view").setAttribute("aria-label", book.title);
      get("edition").textContent = book.mark;
      window.showPlainDirectory = () => {
        document.documentElement.classList.add("fallback");
        if (get("sheet").open) get("sheet").close();
        get("view").hidden = true;
        get("plain").hidden = false;
      };
    })();
    """)
    between(',j("nextWork").onclick=', '}function b6(){', '')
    for fragment in (
        'document.body.append(j("viewer")),', 'ln&&v0(),',
        'if(ln){e.key==="Escape"&&y0();return}',
        'if(s.startsWith("board:")){Du(s.slice(6));return}',
        'j("direct").hidden=!0,', 'j("direct").hidden=!1,',
        'j("direct").onclick=()=>{Qr?an("works"):($r="works",Cu=!1)},',
        's.target!==j("direct")&&', '$r==="works"?an("works"):',
        'if(s==="kite"||s==="music"){Du(s);return}',
    ):
        change(fragment, '')
    change('function an(s,t){ir||', 'function an(s,t){if(s==="works"||s==="studio")return;ir||')
    change(r'\u7EB8\u9E22\u5C9B', r'\u98CE\u7B5D\u5C9B')
    panels = ''.join(
        f'<section id="{place}" hidden><h1></h1>'
        f'<fieldset><legend>光线</legend><div class="choices" id="sun-{place}"></div></fieldset>'
        '<button class="act apply">继续航行 <kbd>Esc</kbd></button></section>\n'
        for place in ('music', 'kite')
    )
    between('<section id="works" hidden>', '<section id="mill" hidden>', panels)
    between('var C0=s=>fi.findIndex(', 'function f0(){', '''function y6(){
      for(const [i,place] of Ze.entries()){
        const pin=j("pinList").children[i];
        pin.querySelector(".caption").textContent=place.title;
        pin.setAttribute("aria-label","前往"+place.cn+" "+place.title);
        if(place.id==="music"||place.id==="kite"){
          const title=j(place.id).querySelector("h1"),subtitle=document.createElement("small");
          subtitle.textContent=place.cn;
          title.append(place.title+" ",subtitle);
        }
      }
    }''')
    between('let t=r=>{ui.setTheme(r)', 'j("lookout").onclick', '''const lighting=[];
    const changeLight=value=>{ui.setTheme(value);for(const refresh of lighting)refresh()};
    for(const id of ["sun","sun2","sun-music","sun-kite"]){
      lighting.push(s(id,["晴日","晚霞","蓝夜"],"light",changeLight));
    }
    ''')
    return page


def add_view_course(page, *, shell_only=False):
    def change(anchor, replacement):
        nonlocal page
        if page.count(anchor) != 1:
            raise ValueError(f"Wind Isle template changed near {anchor[:35]!r}")
        page = page.replace(anchor, replacement)

    if not shell_only:
        # All runtime bindings live in the same template closure. Keep the
        # adapter at this boundary so an older island can retain its own helm.
        module = (TEMPLATE.parent / "view-course.mjs").read_text(encoding="utf-8")
        module = module.replace("export function ", "function ")
        feedback = (TEMPLATE.parent / "island-cue.js").read_text(encoding="utf-8")
        change("function Ig(", f"\n{module}\n{feedback}\nfunction Ig(")
        change("Li=Ig(Se,()=>Sl(Ot.x,Ot.z))", "Li=islandCamera(Se)")
        change("Se=createExplorableOrbit({...Il(Nu),", "Se=createExplorableOrbit({...islandOpening(),damping:10.5,")
        change("Se.resize(we,ge),Tu", "Se.resize(we,ge),Li.resize(we,ge),Tu")
        change("Gi.y=r/Math.max(o,a),zl()", "Gi.y=r/Math.max(o,a),Li.pointStick(Gi),zl()")
        change("function cx(){Gi.x=Gi.y=0,Ts=null,", "function cx(){Gi.x=Gi.y=0,Ts=null,Li.pointStick(null),")
        change("fx(Eu,Kn(.457,n.pitch,e)", "fx(na?Li.focus(Eu,s,o):Eu,Kn(.457,n.pitch,e)")
        change("if(e.target!==Te&&!n||e.button>0)return;",
               'if(e.target!==Te&&!n||e.button>0&&!(e.button===2&&ee==="drive"&&Wi.camera===0))return;')
        change("Li.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,e.pointerType)",
               "Li.down(e,n)")
        change('function v6(){let s=j("stick");', '''function v6(){
            j("cameraMode").onclick=nextCamera;
            Te.addEventListener("contextmenu",event=>{
              if(ee==="drive"&&Wi.camera===0)event.preventDefault()
            });
            let s=j("stick");''')
        change('n==="KeyG"&&an("boatyard"),n==="KeyR"',
               'n==="KeyG"&&an("boatyard"),n==="KeyV"&&(e.preventDefault(),nextCamera()),n==="KeyR"')
        # Render help for the active gesture and mode, including after an
        # input change on hybrid devices.
        start = page.index("f0();let i=sa?")
        end = page.index('j("fly").onclick=b6', start)
        change(page[start:end], "f0();refreshCourseHelp(),")
        raw_input = "{thrust:t,turn:e,brake:n,boost:i,pilot:!!on}"
        change(f"Dg($e,Li,{raw_input},s,Iu,Ve)", f"Dg($e,Li,Li.resolve(Ot,{raw_input}),s,Iu,Ve)")
        change("function g6(s,t,e){on=null,", "function g6(s,t,e){Li.clear(),on=null,")
        change(r's("camMode",["\u7F13\u6162\u8DDF\u968F","\u4FDD\u6301\u89C6\u89D2"],"camera",r=>Li.setKeep(r===1))',
               'updateModeButtons=s("camMode",islandCameraLabels,"camera",r=>selectCamera(r))')
        change(r'j("guide").querySelector("em").textContent=s?"\u5DE6\u624B\u6447\u6746 \xB7 \u53F3\u624B\u62D6\u52A8\u73AF\u987E":"\u822A\u884C\u4E2D\u53EF\u62D6\u52A8\u73AF\u987E \xB7 C \u56DE\u6B63"',
               "refreshCourseHelp()")

        # A saved editor copy combines this runtime with a separate, encoded
        # HTML shell. Both shells must contain the cue and its styles.
        template = re.search(r'k\("([A-Za-z0-9+/=]+)"\),e\("runtime"\)\.textContent', page)
        if not template:
            raise ValueError("Missing Wind Isle export shell")
        shell = base64.b64decode(template[1], validate=True).decode("utf-8")
        updated = add_view_course(shell, shell_only=True)
        change(template[1], base64.b64encode(updated.encode("utf-8")).decode("ascii"))

    change("航行中松开视角后", "航行镜头")
    change("方向键或 WASD 航行，镜头跟随船头。航行中可拖动环顾，滚轮缩放，C 回到船尾，M 打开地图",
           "方向键或 WASD 航行。拖海面平移，拖帆船旋转，滚轮缩放，V 切换镜头，C 回到船尾，M 打开地图")
    change("航行中可拖动环顾 · C 回正", "拖海面平移 · 拖帆船旋转")
    change('<button id="reset"', '''<button id="cameraMode" data-mode="hold" title="切换为视角引航  V">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <g class="free"><path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/></g>
        <g class="aim"><path d="M21 3L3 10l8 3 3 8zM11 13 21 3"/></g>
        <g class="tail"><path d="M3 7h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="12.5" r="3.5"/></g>
      </svg>
      <span>自由镜头</span><kbd>V</kbd></button>
     <button id="reset"''')

    change('<span id="gateArrow"', '''<div id="courseCue" aria-hidden="true">
  <svg viewBox="0 0 36 22" fill="none" width="36" height="22"><path d="M4 16Q12 10 18 3L32 16Q19 10 4 16ZM13 19Q18 17 23 19" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <span></span></div>
 <span id="gateArrow"''')
    css = (TEMPLATE.parent / "island-cue.css").read_text(encoding="utf-8")
    change("</head>", f"<style>\n{css}</style>\n</head>")
    return page


def build(source, output, only_scene=False, view_course=False):
    if output.suffix.lower() not in ('.html', '.htm'):
        raise ValueError('输出文件名请以 .html 或 .htm 结尾')
    page = TEMPLATE.read_text(encoding='utf-8')
    if view_course:
        page = add_view_course(page)
    if page.count(MARKER) != 1:
        raise ValueError('模板缺少唯一的 files 清单')
    before, _, rest = page.partition(MARKER)
    original, end, after = rest.partition('</script>')
    start, title_tag, tail = before.partition('<title>')
    _, close, middle = tail.partition('</title>')
    if not (title_tag and close and end):
        raise ValueError('模板的标题或清单标签不完整')
    catalog = read_catalog(source, json.loads(original)['title'])
    # A JSON script element is still raw text in the HTML parser. Protect its
    # terminator even if a caption contains literal markup or a closing tag.
    payload = json.dumps(catalog, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    page = ''.join([start, title_tag, html.escape(catalog['title']), close, middle,
                    MARKER, payload, end, after])
    if only_scene:
        if catalog["items"]:
            raise ValueError('纯场景模式需使用空的 items 列表。')
        page = scene_only(page)
    encoded = page.encode('utf-8')
    try:
        with output.open('xb') as stream:
            stream.write(encoded)
    except FileExistsError as exc:
        raise ValueError(f'{output} 已存在，请另取文件名') from exc
    label = '纯 3D 场景' if only_scene else f'{len(catalog["items"])} 件作品'
    print(f'已生成 {output}（{label}）')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='把海岛内容清单和本地素材打包成可离线打开的单文件 HTML。')
    parser.add_argument('catalog', type=Path, help='UTF-8 编码的 JSON 清单')
    parser.add_argument('-o', '--output', type=Path, required=True, help='新建的 HTML 文件路径')
    parser.add_argument('--scene-only', action='store_true', help='只展示三维交互，关闭作品入口和编辑器')
    parser.add_argument('--view-course', action='store_true', help='自由平移与环绕，V 切换视角引航和船尾跟随')
    args = parser.parse_args()
    try:
        build(args.catalog, args.output, args.scene_only, args.view_course)
    except (ValueError, OSError, KeyError, RecursionError) as err:
        parser.error(str(err))
