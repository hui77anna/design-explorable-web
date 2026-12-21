"""Rebuild the gallery edition without adding its house number to the Skill."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

here = Path(__file__).resolve().parent
skill = here.parents[1] / 'skills' / 'design-explorable-web'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('-o', '--output', type=Path, required=True)
args = parser.parse_args()

with tempfile.TemporaryDirectory() as tmp:
    project = Path(tmp) / 'moonwood'
    shutil.copytree(skill / 'assets/moonwood', project)
    path = project / 'scene.js'
    scene = path.read_text(encoding='utf-8')
    slot = ' // Optional artwork on the door rail, before the house is baked.\n'
    if scene.count(slot) != 1:
        parser.error('请检查树屋门牌的安装位置')
    number = (here / 'door-number.js').read_text(encoding='utf-8')
    path.write_text(scene.replace(slot, number), encoding='utf-8')
    subprocess.run([sys.executable, '-B', skill / 'scripts/pack-scene.py', project,
                    '--play-ui', '--discoveries', '-o', args.output], check=True)
