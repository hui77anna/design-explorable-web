"""Build the offline single-object demo with the standard library only."""
from argparse import ArgumentParser
from base64 import b64encode
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parents[2] / 'skills/design-explorable-web/assets'


def read(path):
    return path.read_text(encoding='utf-8')


def build():
    doc = read(HERE / 'shell.html')
    replacements = {
        'style': read(HERE / 'style.css'),
        'audio': read(HERE / 'audio.js'),
        'scene': read(HERE / 'scene.js') + '\n' + read(HERE / 'lite.js'),
        'interaction': read(HERE / 'interaction.js'),
        'orbit': read(ASSETS / 'orbit.js'),
        'three': read(ASSETS / 'world/three.min.js'),
    }
    # Keep the UMD factory an expression if the upstream warning is stripped.
    vendor = replacements['three']
    if vendor.startswith('console.warn(') and '/**' in vendor:
        replacements['three'] = '!' + vendor[vendor.index('/**'):]
    for key, value in replacements.items():
        slot = '/*@' + key + '*/'
        assert doc.count(slot) == 1
        doc = doc.replace(slot, value)
    doc = doc.replace('<!--@licenses-->', '<!--\n' + read(ASSETS / 'world/THREE-LICENSE.txt') + '\n-->')
    doc = doc.replace('@@MP3@@', 'data:audio/mpeg;base64,' + b64encode((HERE / 'sea-salt.mp3').read_bytes()).decode())
    font = read(ASSETS / 'moonwood/shell.html')
    quill = re.search(r'@font-face\{font-family:Quill;src:[^}]+\}', font)[0]
    notice = re.search(r'<!-- Copyright 2015 The Amatic SC Project Authors.*?-->', font, re.S)[0]
    notice = chr(10).join(line.rstrip() for line in notice.splitlines())
    chinese = read(HERE / 'title.css')
    return doc.replace('</head>', notice + '\n<style>' + quill + '\n' + chinese + '</style>\n</head>')


if __name__ == '__main__':
    parser = ArgumentParser(description='Build Island FM')
    parser.add_argument('-o', '--output', type=Path, required=True)
    args = parser.parse_args()
    with args.output.open('xb') as output:
        output.write(build().encode('utf-8'))
