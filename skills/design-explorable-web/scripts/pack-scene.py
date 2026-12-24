"""Bundle trusted, locally authored 3D scenes without a theme catalog."""
import argparse
import hashlib
import json
from pathlib import Path

assets = Path(__file__).resolve().parents[1] / 'assets'


def read(path):
    return path.read_text(encoding='utf-8')


def bundle(project, play_ui=False, discoveries=False, scene_marks=False, view_course=False):
    shell = read(project / 'shell.html')
    if shell.count('@@APP@@') != 1:
        raise ValueError('Expected one @@APP@@ in a script tag')
    data = read(project / 'scene.json')
    json.loads(data)
    engine = ('/*' + read(assets / 'world/THREE-LICENSE.txt') + '*/\n'
              + read(assets / 'world/three.min.js') + '\n;' + read(assets / 'orbit.js'))
    if play_ui:
        for script in ('play-action.js', 'prompt-placement.js'):
            engine += '\n;' + read(assets / script)
    if discoveries:
        engine += '\n;' + read(assets / 'discovery-book.js')
    if scene_marks:
        engine += '\n;' + read(assets / 'scene-mark.js')
    helpers = [read(assets / 'helm.mjs').replace('export ', '')]
    if view_course:
        helpers.append(read(assets / 'view-course.mjs').replace('export function ', 'function '))
    code = '\n'.join([
        '(()=>{', 'const sys=' + data.replace('<', r'\u003c'),
        'const T=THREE,pi=Math.PI', read(assets / 'primitives.js'),
        *helpers,
        read(project / 'scene.js'), read(project / 'interaction.js'), '})()'
    ])
    if '</script' in (engine + code).lower():
        raise ValueError('Escape closing script tags in source')
    return shell.replace('@@APP@@', engine + '\n;' + code).encode('utf-8')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('project', type=Path)
    cli.add_argument('-o', '--output', required=True, type=Path)
    cli.add_argument('--play-ui', action='store_true',
                     help='Inline createPlayAction and placeScenePrompt for custom interactions')
    cli.add_argument('--discoveries', action='store_true',
                     help='Inline createDiscoveryBook for natural discoveries and review')
    cli.add_argument('--scene-marks', action='store_true',
                     help='Inline createSceneMark for optional in-world text and images')
    cli.add_argument('--view-course', action='store_true',
                     help='Inline view-relative movement, turn and chase-camera helpers')
    args = cli.parse_args()
    html = bundle(args.project, args.play_ui, args.discoveries, args.scene_marks, args.view_course)
    with args.output.open('xb') as file:
        file.write(html)
    print(hashlib.sha256(html).hexdigest())
