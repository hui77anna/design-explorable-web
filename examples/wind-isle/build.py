"""Build Wind Isle from the shared offline template with view-directed sailing."""
from argparse import ArgumentParser
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
SKILL = HERE.parents[1] / "skills" / "design-explorable-web"


def build(page):
    def change(anchor, replacement):
        nonlocal page
        if page.count(anchor) != 1:
            raise ValueError(f"Wind Isle template changed near {anchor[:35]!r}")
        page = page.replace(anchor, replacement)

    # All runtime bindings live in the same template closure. Keep the
    # adapter at this boundary so an older island can retain its own helm.
    module = (HERE / "view-course.mjs").read_text(encoding="utf-8")
    module = module.replace("export function withViewCourse", "function withViewCourse")
    feedback = (HERE / "course-cue.js").read_text(encoding="utf-8")
    change("function Ig(", f"\n{module}\n{feedback}\nfunction Ig(")
    change("Li=Ig(Se,()=>Sl(Ot.x,Ot.z))", "Li=withViewCourse(Ig(Se,()=>Sl(Ot.x,Ot.z)),Se,showCourseCue)")
    raw_input = "{thrust:t,turn:e,brake:n,boost:i,pilot:!!on}"
    change(f"Dg($e,Li,{raw_input},s,Iu,Ve)", f"Dg($e,Li,Li.resolve(Ot,{raw_input}),s,Iu,Ve)")
    change("function g6(s,t,e){on=null,", "function g6(s,t,e){Li.clear(),on=null,")
    change(r's("camMode",["\u7F13\u6162\u8DDF\u968F","\u4FDD\u6301\u89C6\u89D2"],"camera",r=>Li.setKeep(r===1))',
           's("camMode",["视角引航","仅环顾","固定视角"],"camera",r=>{Li.setMode(r);refreshCourseHelp()})')
    change("航行中松开视角后", "拖动视角后")
    change("方向键或 WASD 航行，镜头跟随船头。航行中可拖动环顾，滚轮缩放，C 回到船尾，M 打开地图",
           "拖动视角后按 W 或上方向键朝画面前方开。A、D 操舵，S 倒退，滚轮缩放，C 回到船尾，M 打开地图")
    change("航行中可拖动环顾 · C 回正", "拖动选方向 · W 前进 · C 回正")
    change(r'j("guide").querySelector("em").textContent=s?"\u5DE6\u624B\u6447\u6746 \xB7 \u53F3\u624B\u62D6\u52A8\u73AF\u987E":"\u822A\u884C\u4E2D\u53EF\u62D6\u52A8\u73AF\u987E \xB7 C \u56DE\u6B63"',
           "refreshCourseHelp()")
    change('<span id="gateArrow"', '''<div id="courseCue" aria-hidden="true">
  <svg viewBox="0 0 36 22" fill="none" width="36" height="22"><path d="M4 16Q12 10 18 3L32 16Q19 10 4 16ZM13 19Q18 17 23 19" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <span></span></div>
 <span id="gateArrow"''')
    css = (HERE / "course-cue.css").read_text(encoding="utf-8")
    change("</head>", f"<style>\n{css}</style>\n</head>")
    return page


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("-o", "--output", type=Path, required=True)
    args = parser.parse_args()
    if args.output.suffix.lower() not in (".html", ".htm"):
        parser.error("Choose a new HTML output file.")
    with TemporaryDirectory() as temp:
        base = Path(temp) / "base.html"
        subprocess.run([sys.executable, "-B", SKILL / "scripts/make-islands.py",
                        HERE / "scene.json", "--scene-only", "-o", base], check=True)
        html = build(base.read_text(encoding="utf-8"))
    with args.output.open("xb") as stream:
        stream.write(html.encode("utf-8"))
