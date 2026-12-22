"""Writes the lifted drawings and the logo as SVG files. python svgs.py"""
import json
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
IMG = HERE.parent / 'img'
art = json.loads((HERE.parent / 'js/art.js').read_text()[len('window.ART='):].rstrip(';\n'))
INK, DUST = '#091321', '#f2d4b4'


def parts(path):
    for sub in re.findall(r'M[^M]+', path):
        n = [float(v) for v in re.findall(r'-?\d+\.?\d*', sub)]
        yield sub, n[0::2], n[1::2]


def pick(path, keep):
    return ''.join(s for s, xs, ys in parts(path) if keep(sum(xs) / len(xs), sum(ys) / len(ys)))


def save(name, box, line, fill='', colour=DUST, ground=INK):
    body = (f'<path fill="{ground}" d="{fill}"/>' if fill else '') + f'<path fill="{colour}" d="{line}"/>'
    (IMG / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">{body}</svg>\n')


full = '0 0 1010 1263'
r, f, g = art['reaching'], art['flight'], art['growing']
left, right = (lambda x, y: x < 440 or (x < 530 and y > 860)), (lambda x, y: not (x < 440 or (x < 530 and y > 860)))
low, high = (lambda x, y: x < 505 and y > 540), (lambda x, y: not (x < 505 and y > 540))
for tag, c, gr in (('', DUST, INK), ('-ink', INK, DUST)):
    save('hand-left' + tag, full, pick(r['line'], left), pick(r['fill'], left), c, gr)
    save('hand-right' + tag, full, pick(r['line'], right), pick(r['fill'], right), c, gr)
    save('bird-low' + tag, '80 550 400 520', pick(f['line'], low), '', c)
    save('bird-high' + tag, '550 80 420 450', pick(f['line'], high), '', c)
    save('growing' + tag, full, g['line'], '', c)

# ---- the logo: Josh's letters, the two Os unlinked, and the moon kept as the dot on the i
defs = (HERE.parents[2] / 'concept-d/index.html').read_text()
grab = lambda i: re.search(rf'id="{i}" d="([^"]+)"', defs)[1]
mn, o, letters, sub = grab('k-mn'), grab('k-o'), grab('k-letters'), grab('k-sub')
bits = [s for s, *_ in parts(mn)]
m, n = ''.join(bits[:3]), ''.join(bits[3:])
STEP = 137
moon = f'<path d="{m}"/><path d="{o}"/><path d="{o}" transform="translate({STEP})"/><path d="{n}" transform="translate({STEP - 73.7:.1f})"/>'
dot = '<circle class="dot" cx="114.9" cy="6" r="13.6" fill="var(--dot,#e5c17c)"/>'
wide = 596.1 + STEP - 73.7 - 117.5
logo = {
    'stacked': ('0 -8 722 412', f'<path d="{letters}"/><g transform="translate({(721.6 - wide) / 2 - 117.5:.1f})">{moon}</g>{dot}<path fill="var(--dot,#e5c17c)" d="{sub}"/>'),
    'line': (f'0 -8 {721.6 + 62 + wide:.0f} 136', f'<path d="{letters}"/><g transform="translate({721.6 + 62 - 117.5:.1f} -167.2)">{moon}</g>{dot}'),
}
(HERE / 'logo.json').write_text(json.dumps(logo))
for k, (box, body) in logo.items():
    for tag, c, d in (('light', '#ede6d8', '#e5c17c'), ('dark', INK, '#85522f')):
        (IMG / f'logo-{k}-{tag}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" fill="{c}" style="--dot:{d}">{body}</svg>\n'.replace('var(--dot,#e5c17c)', d))
(IMG / 'icon.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="{INK}"/><circle cx="32" cy="32" r="17" fill="#e5c17c"/></svg>\n')
