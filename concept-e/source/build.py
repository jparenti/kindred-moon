#!/usr/bin/env python3
"""Stitches source/pages/*.html into the finished pages. No dependencies: python3 source/build.py"""
import pathlib
import re

from content import QUESTIONS, SHELF

SRC = pathlib.Path(__file__).resolve().parent
SITE = SRC.parent
SUPERVISOR = 'Tara Forrest Greene'  # one place to change the spelling

layout = (SRC / 'layout.html').read_text()
mark = re.sub(r'\s*xmlns="[^"]+"', '', (SITE / 'assets/img/mark.svg').read_text().strip())
mark = mark.replace('<svg', '<svg aria-hidden="true"', 1)


def logo(name):
    svg = (SRC / f'logo/{name}.svg').read_text().strip()
    return svg.replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg aria-hidden="true"')


def bay(t):
    img = '{{root}}assets/img/shelf-%s' % t['img']
    return f'''    <a class="bay" href="{{{{root}}}}who-i-help/#{t['id']}">
      <img class="rest" src="{img}-rest.webp" alt="" loading="lazy" width="720" height="964">
      <img class="lit" src="{img}-lit.webp" alt="" loading="lazy" width="720" height="964">
      <div class="bay-text"><h3>{t['short']}</h3><p>{t['line']}</p></div>
    </a>'''


def topic(t):
    body = '\n        '.join(f'<p>{p}</p>' for p in t['body'])
    signs = '\n          '.join(f'<li>{s}</li>' for s in t['signs'])
    return f'''    <article class="topic" id="{t['id']}">
      <figure><img src="{{{{root}}}}assets/img/shelf-{t['img']}-lit.webp" alt="{t['alt']}" loading="lazy" width="720" height="964"></figure>
      <div>
        <h2>{t['title']}</h2>
        {body}
        <h3>Does this sound familiar?</h3>
        <ul>
          {signs}
        </ul>
      </div>
    </article>'''


def question(q, answer):
    paras = ''.join(f'<p>{p}</p>' for p in answer)
    return f'''    <details class="drawer" name="questions">
      <summary>{q}</summary>
      <div class="card">{paras}</div>
    </details>'''


PARTS = {
    'bays': '\n'.join(map(bay, SHELF)),
    'topic_index': '\n'.join(f'    <a href="#{t["id"]}">{t["short"]}</a>' for t in SHELF),
    'topics': '\n'.join(map(topic, SHELF)),
    'questions': '\n'.join(question(*q) for q in QUESTIONS),
    'evening': (SRC / 'evening.html').read_text().strip(),
}

for page in sorted((SRC / 'pages').glob('*.html')):
    head, body = page.read_text().split('\n---\n', 1)
    meta = dict(line.split(': ', 1) for line in head.splitlines())
    name = page.stem
    root = '' if name == 'index' else '../'
    html = layout.replace('{{body}}', body.strip())
    for key, value in PARTS.items():
        html = html.replace('{{%s}}' % key, value)
    html = re.sub(r'\{\{logo:([\w-]+)\}\}', lambda m: logo(m[1]), html)
    html = re.sub(r'\{\{here:([\w-]+)\}\}', lambda m: ' aria-current="page"' if m[1] == name else '', html)
    for key, value in {**meta, 'name': name, 'root': root, 'home': root or './', 'mark': mark, 'supervisor': SUPERVISOR}.items():
        html = html.replace('{{%s}}' % key, value)
    left = re.search(r'\{\{.*?\}\}', html)
    if left:
        raise SystemExit(f'{page.name}: nothing fills {left[0]}')
    out = SITE / 'index.html' if name == 'index' else SITE / name / 'index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(html)
    print(out.relative_to(SITE))
