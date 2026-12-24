"""Exercise the installed template and CLI in a disposable directory."""
import base64
import html
import json
import re
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent.parent
BUILDER = ROOT / 'scripts' / 'make-islands.py'
FILES = '<script id="files" type="application/json">'
SITES = 'home light air mill boatyard circuit music kite look'.split()


class Archipelago(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.media = self.root / '海上相册'
        self.media.mkdir()
        self.config = self.media / '作品清单.json'
        self.output = self.root / '海上相册 01.html'

    def build(self, catalog, ok=True, *, scene=False, course=False):
        raw = catalog if isinstance(catalog, str) else json.dumps(catalog, ensure_ascii=False)
        self.config.write_text(raw, encoding='utf-8')
        result = subprocess.run(
            [sys.executable, '-B', str(BUILDER), str(self.config.relative_to(self.root)),
             '-o', str(self.output), *(['--view-course'] if course else []), *(['--scene-only'] if scene else [])], cwd=self.root, capture_output=True, encoding='utf-8',
        )
        if not ok:
            self.assertNotEqual(result.returncode, 0)
            self.assertNotIn('Traceback', result.stderr)
            return
        self.assertEqual(result.returncode, 0, result.stderr)
        page = self.output.read_text(encoding='utf-8')
        self.assertEqual(page.count(FILES), 1)
        script = page.split(FILES, 1)[1].split('</script>', 1)[0]
        data = json.loads(script)
        self.assertEqual(html.unescape(page.split('<title>', 1)[1].split('</title>', 1)[0]),
                         data['title'])
        return data

    def test_view_course_export(self):
        data = self.build({'items': []}, course=True)
        page = self.output.read_text(encoding='utf-8')
        runtime = page.split('<script id="runtime">', 1)[1].split('</script>', 1)[0]
        shell = re.search(r'k\("([A-Za-z0-9+/=]+)"\),e\("runtime"\)\.textContent', runtime)
        self.assertIsNotNone(shell)
        exported = base64.b64decode(shell[1]).decode('utf-8')
        exported = exported.replace('@@RUNTIME@@', runtime).replace('@@FILES@@', json.dumps(data))
        for copy in (page, exported):
            self.assertEqual(copy.count('id="courseCue"'), 1)
            self.assertEqual(copy.count('function createViewCourse('), 1)
            self.assertIn('#courseCue.show', copy)
            self.assertIn('Li=islandCamera(Se)', copy)
            self.assertIn('Li.down(e)', copy)
            self.assertIn('拖动海面环顾 · 松手转向', copy)
            self.assertIn('Li.resolve(Ot,', copy)
            for marker in ('id="camMode"', 'id="cameraMode"', 'Wi.camera', 'nextCamera(',
                           'n==="KeyV"', 'Li.focus(', '拖海面平移', '切换镜头', '航行中松开视角后'):
                self.assertNotIn(marker, copy)
            self.assertIn('function createTravelFrame(', copy)

    def test_scene_only(self):
        self.build({'items': [{'island': 'music', 'title': 'Wharf', 'text': 'a'}]}, ok=False, scene=True)
        self.assertFalse(self.output.exists())
        self.assertEqual(self.build({'items': []}, scene=True)['items'], [])
        page = self.output.read_text(encoding='utf-8')
        for marker in ('id="direct"', 'data-menu="works"', 'id="viewer"', '<iframe', 'id="mapStudio"'):
            self.assertNotIn(marker, page)
        for marker in ('id="sun-music"', 'id="sun-kite"', 'id="world"', '继续航行'):
            self.assertIn(marker, page)

    def test_example(self):
        sample = (ROOT / 'assets' / 'islands.example.json').read_text(encoding='utf-8')
        self.assertEqual(self.build(sample), json.loads(sample))

    def test_empty_and_existing_output(self):
        result = self.build({'items': []})
        self.assertEqual(result['items'], [])
        self.assertEqual(result['mark'], 'WI')
        original = self.output.read_bytes()
        self.build({'title': '不能覆盖', 'items': []}, ok=False)
        self.assertEqual(self.output.read_bytes(), original)

    def test_nine_sites_and_escaping(self):
        probe = '</title><script>7</script><p>&雪🌊\n第二行</p>'
        entries = [{'island': site, 'title': site, 'text': probe} for site in SITES]
        data = self.build({'title': probe, 'mark': 'a7x', 'items': entries})
        self.assertEqual(data, {'title': probe, 'mark': 'A7X', 'items': entries})
        self.assertNotIn(probe, self.output.read_text(encoding='utf-8'))

    def test_embedded_materials(self):
        pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
        (self.media / '照片 1.png').write_bytes(base64.b64decode(pixel))
        demo = '<!doctype html><meta charset="utf-8"><p>画册</p><script>2+2</script>'
        local = self.media / '画册.html'
        local.write_text(demo, encoding='utf-8')
        result = self.build({'items': [
            {'island': 'air', 'title': '越过云海', 'subtitle': '空中', 'image': './照片 1.png',
             'text': '晴天', 'url': 'https://example.org/p?a=1&b=2#top'},
            {'island': 'light', 'title': '归航', 'html': str(local)},
        ]})
        a, b = result['items']
        self.assertEqual(a['image'], 'data:image/png;base64,' + pixel)
        self.assertEqual(a['url'], 'https://example.org/p?a=1&b=2#top')
        self.assertEqual(base64.b64decode(b['html']).decode('utf-8'), demo)
        self.assertNotIn(str(local), self.output.read_text(encoding='utf-8'))

    def test_bad_input_never_creates_output(self):
        (self.media / 'wrong.png').write_text('not a PNG', encoding='utf-8')
        entry = {'island': 'home', 'title': '小记'}
        wrong = [
            {'island': 'missing'}, {'title': ' '}, {'title': 2}, {'typo': 'x'},
            {'url': 'http://example.org'}, {'url': 'javascript:7'}, {'url': 'https:///path'},
            {'url': 'https://me:key@example.org/'}, {'image': 'wrong.png'}, {'html': 'missing.html'},
            {'html': 'x.html', 'text': 'x'}, {'image': 'https://example.org/remote.png'},
        ]
        cases = [{'items': [dict(entry, **invalid)]} for invalid in wrong]
        cases.extend([{'items': [entry, entry]}, {'items': [entry] * 10}, {'items': {}, 'mark': ''},
                      {'items': [], 'mark': 'ABCD'}, {'items': [], 'mark': '航'},
                      '{"items": [], "items": []}', '{', {'items': [{}]}])
        for case in cases:
            with self.subTest(case=case):
                self.build(case, ok=False)
                self.assertFalse(self.output.exists())


if __name__ == '__main__':
    unittest.main()
