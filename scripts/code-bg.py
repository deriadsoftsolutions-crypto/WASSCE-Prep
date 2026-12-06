"""
Make the "computer code" page backgrounds (public/bg/code-light.svg and code-dark.svg): a tile of Python
from the robotics lessons, coloured like a code editor, repeated behind the page. The page fades it, so the
tile itself uses full colours.  Run:  python3 scripts/code-bg.py
"""
import html
import re
from pathlib import Path

CODE = '''# robot.py: line follower
from robot import Motor, Sensor
import time

left = Motor("A")
right = Motor("B")
eye = Sensor("light", port=1)

SPEED = 60
THRESHOLD = 45

def follow_line(laps):
    count = 0
    while count < laps:
        level = eye.read()
        if level < THRESHOLD:
            left.run(SPEED)
            right.run(SPEED // 2)
        else:
            left.run(SPEED // 2)
            right.run(SPEED)
        count = count + 1
    return count

name = input("Robot name: ")
print(f"Hello, {name}!")

for step in range(1, 11):
    print(step, "x 4 =", step * 4)

scores = [72, 85, 64, 91]
average = sum(scores) / len(scores)
print("Average:", round(average, 1))

is_ready = True and not False
distance = 12.5  # cm
if distance <= 10.0:
    print("Obstacle! Stop.")
elif distance <= 20.0:
    print("Slow down")
else:
    print("Path clear")
'''

KEYWORDS = {'from', 'import', 'def', 'while', 'if', 'elif', 'else', 'return', 'for', 'in', 'and', 'not', 'or'}
BUILTINS = {'print', 'input', 'range', 'sum', 'len', 'round', 'True', 'False', 'None'}
TOKEN = re.compile(r'(#.*$)|(f?"[^"]*")|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)|(\s+)|(.)')

THEMES = {
    # default, keyword, builtin, string, number, comment, function name, line numbers
    'light': dict(text='#13233A', kw='#006B3F', bi='#1B6FB8', st='#B07A00', num='#0F8A74', com='#7A8794', fn='#8A3FB8', ln='#A9B4BF'),
    'dark': dict(text='#D6E2F0', kw='#5DD39E', bi='#6FB4FF', st='#F5C542', num='#4FD1B5', com='#7F8EA3', fn='#C792EA', ln='#4A5A70'),
}


def spans(line, c):
    out, after_def = [], False
    for m in TOKEN.finditer(line):
        com, st, num, word, ws, other = m.groups()
        t = m.group(0)
        if com:
            out.append((t, c['com']))
        elif st:
            out.append((t, c['st']))
        elif num:
            out.append((t, c['num']))
        elif word:
            col = c['kw'] if word in KEYWORDS else c['bi'] if word in BUILTINS else c['fn'] if after_def else c['text']
            out.append((t, col))
            after_def = word == 'def'
        else:
            out.append((t, c['text']))
    return out


def svg(theme):
    c = THEMES[theme]
    lines = CODE.rstrip('\n').split('\n')
    lh, fs, w = 26, 15, 760
    h = lh * len(lines) + 40
    rows = []
    for i, line in enumerate(lines):
        y = 30 + i * lh
        parts = ''.join(f'<tspan fill="{col}">{html.escape(t)}</tspan>' for t, col in spans(line, c))
        rows.append(f'<text x="14" y="{y}" fill="{c["ln"]}">{i + 1:>2}</text><text x="56" y="{y}">{parts}</text>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<g font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,\'DejaVu Sans Mono\',monospace" '
            f'font-size="{fs}" xml:space="preserve">' + ''.join(rows) + '</g></svg>\n')


out = Path(__file__).resolve().parent.parent / 'public' / 'bg'
out.mkdir(parents=True, exist_ok=True)
for t in THEMES:
    (out / f'code-{t}.svg').write_text(svg(t))
    print('wrote', out / f'code-{t}.svg')
