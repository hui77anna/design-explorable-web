"""Verify the local checkout. Build only inside a temporary directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
from html.parser import HTMLParser
import hashlib
import json
import shutil
import subprocess
import sys
import re

ROOT = Path(__file__).resolve().parent
SKILL = ROOT / "skills" / "design-explorable-web"
SCRIPTS = SKILL / "scripts"
EXAMPLES = ROOT / "examples"
FEATURED = ("island-fm", "wind-isle", "moonwood", "bell-reef")
SITE = "https://explorable-web.github.io/"
REPO = "https://github.com/hui77anna/design-explorable-web"


def run(*args):
    subprocess.run([str(a) for a in args], cwd=ROOT, check=True)


class Gallery(HTMLParser):
    """Validate one link and matching cover per selection plus the skill link."""

    def __init__(self):
        super().__init__()
        self.links = []
        self.images = []
        self.current = None
        self.repo_links = 0

    def handle_starttag(self, tag, attrs):
        if tag not in ("a", "img"):
            return
        name = dict(attrs).get("href" if tag == "a" else "src", "")
        if tag == "a" and name == REPO:
            self.repo_links += 1
            return
        target = (EXAMPLES / name).resolve()
        if EXAMPLES not in target.parents or not target.is_file():
            raise SystemExit(f"示例页引用无效 {name}")
        if tag == "img":
            if not target.read_bytes().startswith(b"\xff\xd8"):
                raise SystemExit(f"场景图需要 JPEG 文件 {name}")
            if not self.current or name != f"art/{Path(self.current).parent.name}.jpg":
                raise SystemExit(f"Cover {name} does not match {self.current}")
            self.images.append(name)
        else:
            self.current = name
            self.links.append(name)

    def handle_endtag(self, tag):
        if tag == "a":
            self.current = None

    def check_readmes(self):
        previews = [(f"docs/loops/{name}.gif", f"{SITE}{name}/") for name in FEATURED]
        for path, _ in previews:
            data = (ROOT / path).read_bytes()
            width = int.from_bytes(data[6:8], "little")
            height = int.from_bytes(data[8:10], "little")
            if not (data.startswith(b"GIF89a") and data.endswith(b";")
                    and b"NETSCAPE2.0\x03\x01\x00\x00\x00" in data
                    and data.count(b"\x21\xf9\x04") > 1
                    and width > 0 and width * 9 == height * 16):
                raise SystemExit(f"Expected a looping 16:9 GIF at {path}")
        for filename in ("README.md", "README.zh-CN.md"):
            doc = (ROOT / filename).read_text(encoding="utf-8")
            gallery = SITE + ("?lang=zh" if filename == "README.zh-CN.md" else "")
            urls = re.findall(r"\]\((https?://[^)\s]+)\)", doc)
            expected = {gallery, *(f"{SITE}{name}/" for name in FEATURED)}
            if set(urls) != expected:
                raise SystemExit(f"{filename} has unexpected or missing destinations: {set(urls) ^ expected}")
            images = re.findall(r"\[!\[[^\]]*\]\(([^)]*)\)\]\(([^)]*)\)", doc)
            if images != previews:
                raise SystemExit(f"{filename} artwork or links are out of sync with the gallery")

    def check(self, builds):
        self.feed((EXAMPLES / "index.html").read_text(encoding="utf-8"))
        self.close()
        scenes = {f"{name}/index.html" for name in builds}
        featured = [f"{name}/index.html" for name in FEATURED]
        covers = [f"art/{name}.jpg" for name in FEATURED]
        if not set(featured) <= scenes or self.links != featured or self.images != covers or self.repo_links != 1:
            raise SystemExit(f"Check gallery selection, artwork and source link: {self.links}, {self.images}")
        self.check_readmes()
        for path in ["index.html", *sorted(scenes)]:
            html = (EXAMPLES / path).read_text(encoding="utf-8")
            if any(marker in html for marker in ['id="direct"', 'id="mapStudio"', 'data-menu="works"',
                                                  'id="viewer"', '<iframe', '直接看作品']):
                raise SystemExit(f"{path} 仍包含非场景入口")
        for name in ("wind-isle", "tideglass"):
            html = (EXAMPLES / name / "index.html").read_text(encoding="utf-8")
            files = html.split('<script id="files" type="application/json">', 1)[1].split("</script>", 1)[0]
            if json.loads(files)["items"] != []:
                raise SystemExit(f"{name} 应只展示 3D 场景")
        cd = (EXAMPLES / "island-fm/index.html").read_text(encoding="utf-8")
        if cd.count("data:audio/mpeg;base64,") != 1:
            raise SystemExit("海岛 CD 需要单曲离线音源")
        print(f"画廊通过，{len(featured)} 个精选入口，{len(scenes)} 个独立示例。")


def main():
    if not shutil.which("node"):
        raise SystemExit("完整验证需要 Node.js。直接试玩请打开 examples 下的 HTML。")
    for doc in ROOT.rglob("*.md"):
        for link in re.findall(r'\]\(([^ )#:\n]+)(?:#[^)]*)?\)', doc.read_text(encoding="utf-8")):
            dest = (doc.parent / link).resolve()
            if ROOT not in dest.parents or not dest.exists():
                raise SystemExit(f"{doc.name} 中的本地链接失效 {link}")
    for path in sorted(SCRIPTS.glob("check-*")):
        if path.suffix == ".py":
            run(sys.executable, "-B", path)
        elif path.suffix in {".cjs", ".mjs"}:
            run("node", path)
    for folder in [EXAMPLES / "island-fm/src", SKILL / "assets/moonwood", EXAMPLES / "bell-reef/src", EXAMPLES / "starport/src", EXAMPLES / "tideglass/src"]:
        for js in folder.glob("*.js"):
            run("node", "--check", js)
    builds = {
        "island-fm": (EXAMPLES / "island-fm/src/build.py",),
        "tideglass": (EXAMPLES / "tideglass/src/build.py",),
        "bell-reef": (SCRIPTS / "pack-scene.py", EXAMPLES / "bell-reef/src", "--discoveries"),
        "starport": (SCRIPTS / "pack-scene.py", EXAMPLES / "starport/src"),
        "moonwood": (EXAMPLES / "moonwood/build.py",),
        "wind-isle": (SCRIPTS / "make-islands.py", EXAMPLES / "wind-isle/scene.json", "--scene-only")
    }
    Gallery().check(builds)
    with TemporaryDirectory() as tmp:
        for name, (script, *args) in builds.items():
            output = Path(tmp) / (name + ".html")
            run(sys.executable, "-B", script, *args, "-o", output)
            data = output.read_bytes()
            if data != (EXAMPLES / name / "index.html").read_bytes():
                raise SystemExit(f"{name} 源文件与随附 HTML 不一致，请核对源码及打包参数")
            if re.search(rb'<(?:script|img|iframe)\b[^>]*\bsrc=["\x27](?:https?:)?//', data, re.I):
                raise SystemExit(f"{name} 仍引用外部资源")
            print(f"{name} OK  {hashlib.sha256(data).hexdigest()}")
    print(f"{len(builds)}/{len(builds)} 示例重建一致。请另行在浏览器检查画面和操作。")


if __name__ == "__main__":
    main()
