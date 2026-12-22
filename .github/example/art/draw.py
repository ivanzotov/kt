"""Draws the cover and the chapter pictures of the example: python3 draw.py <folder>"""
import math
import sys
from pathlib import Path

C, S = math.cos(math.pi / 6), .5
out, move = [], [0, 0, 0]


def p(q):
    x, y, z = (v + m for v, m in zip(q, move))
    return 401 + (x - y) * C, 262 + (x + y) * S - z


def path(pts, more, end=''):
    out.append('<path d="M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in map(p, pts)) + f'{end}" {more} stroke-linejoin="round"/>')


def poly(pts, fill, line='g5', w=1.5):
    path(pts, f'fill="var(--{fill})" stroke="var(--{line})" stroke-width="{w}"', 'z')


def line(pts, col='g5', w=1.5):
    path(pts, f'fill="none" stroke="var(--{col})" stroke-width="{w}" stroke-linecap="round"')


def box(x, y, z, a, b, h, c=None):
    top, left, right, col = (c + '1', c + '2', c + '3', c) if c else ('panel', 'g2', 'g3', 'g5')
    poly([(x, y, z+h), (x+a, y, z+h), (x+a, y+b, z+h), (x, y+b, z+h)], top, col)
    poly([(x, y+b, z), (x+a, y+b, z), (x+a, y+b, z+h), (x, y+b, z+h)], left, col)
    poly([(x+a, y, z), (x+a, y+b, z), (x+a, y+b, z+h), (x+a, y, z+h)], right, col)


def flat(x, y, z, a, b, fill, col='g5'):
    poly([(x, y, z), (x+a, y, z), (x+a, y+b, z), (x, y+b, z)], fill, col)


def front(x, y, z, a, h, fill, col='g5'):
    poly([(x, y, z), (x+a, y, z), (x+a, y, z+h), (x, y, z+h)], fill, col)


def plate():
    for pts, fill in (([(-10, -10, 0), (410, -10, 0), (410, 410, 0), (-10, 410, 0)], 'g1'), ([(-10, 410, -12), (410, 410, -12), (410, 410, 0), (-10, 410, 0)], 'g2'), ([(410, -10, -12), (410, 410, -12), (410, 410, 0), (410, -10, 0)], 'g3')):
        poly(pts, fill, 'g4')


def shelf(x=20, y=20):
    box(x, y, 0, 240, 70, 230)
    for level in (18, 122):
        front(x + 12, y + 70, level, 216, 90, 'g1')
        at = x + 18
        for i, (w, h) in enumerate([(18, 70), (24, 62), (16, 76), (26, 66), (20, 72), (24, 58), (18, 76), (22, 64)]):
            fill, col = ('b2', 'b') if (level, i) in ((122, 5), (18, 2), (122, 1), (18, 6)) else ('g2', 'g5')
            front(at, y + 70, level, w, h, fill, col)
            line([(at + 5, y + 70, level + h - 12), (at + w - 5, y + 70, level + h - 12)], col)
            at += w + 3


def belt(x=130, y=200, a=250):
    box(x + 20, y + 10, 0, 20, 90, 26); box(x + a - 50, y + 10, 0, 20, 90, 26)
    box(x, y, 26, a, 110, 16, 'c')
    for at in range(x + 20, x + a, 22): line([(at, y + 6, 42), (at, y + 104, 42)], 'c')


def parcel(x=262, y=218, z=42):
    box(x, y, z, 84, 72, 60, 'b')
    flat(x + 34, y, z + 60, 16, 72, 'panel', 'b')
    front(x + 34, y + 72, z, 16, 60, 'panel', 'b')
    line([(x + 60, y + 72, z + 20), (x + 76, y + 72, z + 20)], 'b'); line([(x + 60, y + 72, z + 12), (x + 72, y + 72, z + 12)], 'b')


def till(x=20, y=190):
    box(x, y, 0, 120, 180, 44, 'a')
    flat(x + 14, y + 14, 44, 92, 52, 'panel', 'a')
    line([(x + 28, y + 32, 44), (x + 72, y + 32, 44)], 'a'); line([(x + 28, y + 48, 44), (x + 92, y + 48, 44)], 'a')
    for r in range(3):
        for k in range(3): box(x + 16 + k * 31, y + 78 + r * 25, 44, 24, 17, 5, 'a')
    front(x + 20, y + 180, 12, 80, 6, 'a', 'a')
    flat(x + 28, y + 180, 15, 64, 50, 'panel', 'a'); flat(x + 28, y + 208, 15, 64, 10, 'a2', 'a')


def lock(x=232, y=340, k=1.0):
    bow = [(x + (32 + 20 * math.cos(math.pi * i / 16)) * k, y + 14 * k, (62 + 30 * math.sin(math.pi * i / 16)) * k) for i in range(17)]
    bow = [(x + 52 * k, y + 14 * k, 40 * k)] + bow + [(x + 12 * k, y + 14 * k, 40 * k)]
    line(bow, 'd', 9 * k); line(bow, 'd1', 6 * k)
    box(x, y, 0, 64 * k, 30 * k, 50 * k, 'd')
    poly([(x + (32 + 7 * math.cos(math.pi * i / 8)) * k, y + 30 * k, (29 + 7 * math.sin(math.pi * i / 8)) * k) for i in range(16)], 'd', 'd')
    line([(x + 32 * k, y + 30 * k, 26 * k), (x + 32 * k, y + 30 * k, 13 * k)], 'd', 4 * k)


def server(x, y, lamp='a'):
    box(x, y, 0, 110, 90, 190)
    for i in range(4):
        z = 16 + i * 43
        front(x + 10, y + 90, z, 90, 32, 'g1')
        for n in range(4): line([(x + 40 + n * 13, y + 90, z + 9), (x + 40 + n * 13, y + 90, z + 23)])
        front(x + 18, y + 90, z + 11, 10, 10, lamp + '2', lamp)


def sheet(x, y, z, a, b, rows, col='c'):
    flat(x, y, z, a, b, 'panel', col)
    for i, (start, end) in enumerate(rows): line([(x + start, y + 16 + i * 17, z), (x + end, y + 16 + i * 17, z)], col if i % 3 == 0 else 'g5', 3)


def cover(): shelf(); belt(); parcel(); till(); lock()


def purpose(): belt(150, 120, 230); parcel(270, 138); till(40, 120); lock(210, 290)


def scenarios():
    # A phone as large as a table, with the card of an order on it.
    box(70, 40, 0, 210, 330, 20); flat(82, 62, 20, 186, 286, 'panel', 'c')
    flat(98, 82, 20, 154, 180, 'c1', 'c'); line([(114, 104, 20), (186, 104, 20)], 'c', 5)
    box(206, 96, 20, 32, 16, 3, 'a')
    box(114, 134, 20, 56, 76, 14, 'b'); line([(124, 134, 34), (124, 210, 34)], 'b')
    line([(184, 154, 20), (236, 154, 20)], 'c', 4); line([(184, 174, 20), (222, 174, 20)], 'g5', 3)
    line([(114, 236, 20), (150, 236, 20)], 'g5', 3); line([(196, 236, 20), (236, 236, 20)], 'c', 4)
    box(98, 284, 20, 154, 38, 8, 'c'); line([(140, 303, 28), (210, 303, 28)], 'c', 4)
    parcel(310, 230, 0)


def blackbox():
    # One slot for a request, one tray for the answer. The inside stays closed.
    box(110, 90, 0, 180, 180, 170, 'a')
    front(140, 270, 104, 120, 10, 'a', 'a'); flat(154, 270, 109, 92, 74, 'panel', 'c')
    for i, n in enumerate((60, 40, 52)): line([(166, 286 + i * 16, 109), (166 + n, 286 + i * 16, 109)], 'c', 3)
    poly([(290, 130, 34), (290, 230, 34), (290, 230, 46), (290, 130, 46)], 'a', 'a')
    flat(290, 142, 38, 96, 76, 'panel', 'b')
    for i, n in enumerate((56, 36, 60)): line([(304, 158 + i * 18, 38), (304 + n, 158 + i * 18, 38)], 'b', 3)
    for x, y in ((128, 108), (258, 108), (128, 238), (258, 238)): box(x, y, 170, 14, 14, 4, 'a')


def inside():
    # The same box, open: a tray with the three parts and the wires between them.
    box(30, 60, 0, 350, 290, 16); flat(44, 74, 16, 322, 262, 'g1')
    line([(200, 150, 16), (200, 250, 16)], 'a', 4); line([(120, 205, 16), (300, 205, 16)], 'a', 4)
    move[2] = 16
    box(150, 90, 0, 100, 70, 60, 'a'); front(164, 160, 34, 72, 10, 'panel', 'a'); line([(168, 160, 18), (210, 160, 18)], 'a', 3)
    parcel(272, 170, 0); lock(76, 196, 1.15)
    box(170, 236, 0, 64, 64, 26, 'c'); line([(184, 300, 13), (218, 300, 13)], 'c', 3)
    move[2] = 0


def failures():
    server(40, 30); server(230, 30)
    move[2] = 190; lock(66, 50, .85); lock(256, 50, .85); move[2] = 0
    line([(95, 120, 4), (95, 190, 4), (150, 190, 4), (150, 224, 4)], 'a', 4); line([(285, 120, 4), (285, 190, 4), (230, 190, 4), (230, 224, 4)], 'a', 4)
    till(130, 220)


def reading():
    # A laptop with the code, one line is marked.
    box(60, 170, 0, 280, 180, 16)
    for r in range(4):
        for k in range(11): box(78 + k * 22, 186 + r * 21, 16, 17, 15, 3)
    flat(150, 286, 16, 100, 50, 'g2')
    box(60, 152, 16, 280, 16, 190); front(74, 168, 30, 252, 162, 'panel', 'a')
    front(74, 168, 108, 252, 20, 'a1', 'a1')
    for i, (start, end, c) in enumerate([(16, 90, 'g5'), (16, 140, 'c'), (34, 170, 'g5'), (34, 206, 'a'), (52, 120, 'g5'), (34, 150, 'b'), (34, 190, 'g5'), (16, 40, 'c')]):
        line([(74 + start, 168, 172 - i * 18), (74 + end, 168, 172 - i * 18)], c, 5)


def practice():
    # A list of tasks: two are done, one is left.
    box(80, 50, 0, 210, 300, 12); flat(94, 72, 12, 182, 264, 'panel', 'c'); box(150, 44, 12, 70, 26, 12)
    for i, c in enumerate('bba'):
        y = 104 + i * 76
        box(112, y, 12, 40, 40, 8, c)
        if i < 2: line([(121, y + 20, 20), (130, y + 30, 20), (144, y + 10, 20)], c, 5)
        line([(170, y + 10, 12), (254, y + 10, 12)], 'c', 4); line([(170, y + 28, 12), (230, y + 28, 12)], 'g5', 3)
    box(318, 120, 0, 16, 190, 12, 'd'); poly([(318, 310, 0), (334, 310, 0), (326, 336, 6)], 'panel', 'd'); poly([(318, 310, 12), (334, 310, 12), (326, 336, 6)], 'panel', 'd')


for name in ('cover', 'purpose', 'scenarios', 'blackbox', 'inside', 'failures', 'reading', 'practice'):
    out.clear(); plate(); globals()[name]()
    (Path(sys.argv[1]) / f'{name}.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 802 696" role="img">' + ''.join(out) + '</svg>\n')
