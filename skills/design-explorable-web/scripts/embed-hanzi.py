"""Embed the Chinese copy of a local scene as a licensed, offline WOFF subset."""
import argparse
import base64
import io
import re
from pathlib import Path

try:
    from fontTools import subset
    from fontTools.ttLib import TTFont
except ImportError:
    TTFont = None


ASSETS = Path(__file__).resolve().parents[1] / 'assets'
STYLE = re.compile(r'<style id="field-hanzi">.*?</style>\n?', re.S)
CHINESE = re.compile(r'[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U000323af'
                     r'、。〇〈〉《》「」『』【】〔〕〖〗！＂＇（），－．／：；？［］｛｝～“”‘’…—]')


def make_woff(path, points):
    font = TTFont(path, recalcTimestamp=False)
    if 'glyf' not in font or 'fvar' in font:
        raise SystemExit('请提供静态 TrueType 字体。')
    missing = points.difference(font.getBestCmap())
    if missing:
        raise SystemExit('字体缺字，请更换字体或补字后重试：' + ''.join(map(chr, sorted(missing))))
    options = subset.Options()
    options.name_IDs = [0, 5, 8, 9, 13, 14]  # Keep attribution, version and license.
    worker = subset.Subsetter(options=options)
    worker.populate(unicodes=points)
    worker.subset(font)
    for key, value in {1: 'GroveNotes', 2: 'Regular', 3: 'GroveNotes-Regular',
                       4: 'GroveNotes Regular', 6: 'GroveNotes-Regular'}.items():
        font['name'].setName(value, key, 3, 1, 0x409)
    font.flavor = 'woff'
    result = io.BytesIO()
    font.save(result)
    if set(TTFont(io.BytesIO(result.getvalue())).getBestCmap()) != points:
        raise SystemExit('输出字形范围不符，未改写页面。')
    return result.getvalue()


def main():
    cli = argparse.ArgumentParser(description='提取场景里的中文和标点，只更新 shell.html 内的 GroveNotes。文案变化后重新运行。')
    cli.add_argument('project', type=Path, help='含 shell.html、scene.js、interaction.js、scene.json 的目录')
    cli.add_argument('--font', type=Path, help='自备允许网页嵌入和子集化的静态 TTF 原文件，默认内附文楷常用字库')
    cli.add_argument('--license', type=Path, help='自备字体对应的完整版权和许可文本（UTF-8）')
    cli.add_argument('--quill', action='store_true', help='同时从样片内嵌 Amatic SC Bold 及其许可，CSS 名 Quill')
    cli.add_argument('--extra', default='', help='动态拼接或外部数据需要的额外汉字和标点')
    args = cli.parse_args()
    if bool(args.font) != bool(args.license):
        cli.error('--font 与 --license 必须成对指定')
    if args.font and TTFont is None:
        cli.error("自备字体裁剪需要 Python 的 fontTools。")
    if not args.font:
        args.font = ASSETS / 'type/GroveNotes-base.woff'
        args.license = ASSETS / 'type/GroveNotes-OFL.txt'
    license_text = args.license.read_text(encoding='utf-8')
    if not license_text.strip() or '*/' in license_text or '</style' in license_text.lower():
        cli.error('请检查许可文本，无法安全放入 CSS 注释。')
    path = args.project / 'shell.html'
    shell = STYLE.sub('', path.read_text(encoding='utf-8'))
    if shell.count('</head>') != 1:
        cli.error('shell.html 需要唯一的 </head>。')
    if args.quill and 'font-family:Quill;src:' not in shell:
        sample = (ASSETS / 'moonwood/shell.html').read_text(encoding='utf-8')
        face = re.search(r'@font-face\{font-family:Quill;src:[^}]+\}', sample)[0]
        notice = re.search(r'<!-- Copyright 2015 The Amatic SC Project Authors.*?-->', sample, re.S)[0]
        shell = shell.replace('</head>', f'{notice}\n<style>{face}</style>\n</head>')
    copy = shell + args.extra + ''.join((args.project / file).read_text(encoding='utf-8')
                                       for file in ('scene.js', 'interaction.js', 'scene.json'))
    copy = re.sub(r'\\u([a-fA-F0-9]{4})', lambda m: chr(int(m[1], 16)), copy)
    points = set(map(ord, CHINESE.findall(copy)))
    if not points:
        cli.error('没有找到中文，请检查文案或用 --extra 补充。')
    if TTFont is None:
        # The offline bundle can still check coverage and use the licensed base webfont.
        coverage = (ASSETS / 'type/coverage.txt').read_text(encoding='utf-8')
        missing = points.difference(map(ord, coverage))
        if missing:
            cli.error('常用字库缺字，请用 fontTools 和完整字库补齐 ' + ''.join(map(chr, sorted(missing))))
        woff = args.font.read_bytes()
        print('未安装 fontTools，嵌入完整常用字库，按本页文字限定 unicode-range。')
    else:
        woff = make_woff(args.font, points)
    data = base64.b64encode(woff).decode('ascii')
    ranges = ','.join(f'U+{cp:X}' for cp in sorted(points))
    style = ('<style id="field-hanzi">\n/*\n' + license_text + '\n*/\n'
             '@font-face{font-family:GroveNotes;font-weight:400;font-style:normal;font-display:swap;'
             'src:url(data:font/woff;base64,' + data + ') format("woff");unicode-range:' + ranges + '}\n'
             '</style>\n')
    path.write_text(shell.replace('</head>', style + '</head>'), encoding='utf-8')
    print(f'{len(points)} 字及标点，WOFF {len(woff)} 字节，内嵌样式 {len(style.encode())} 字节')


if __name__ == '__main__':
    main()
