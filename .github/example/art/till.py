# The cover picture: a till with a card in it, one parcel on its way, and a shelf that holds one book aside.
import math
C, S = math.cos(math.pi / 6), .5
out = []
def p(x, y, z): return (401 + (x - y) * C, 262 + (x + y) * S - z)
def poly(pts, fill, line, w=1.5):
    out.append(f'<path d="M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in (p(*q) for q in pts)) + f'z" fill="var(--{fill})" stroke="var(--{line})" stroke-width="{w}" stroke-linejoin="round"/>')
def line(pts, col, w=1.5):
    out.append(f'<path d="M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in (p(*q) for q in pts)) + f'" fill="none" stroke="var(--{col})" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
def box(x, y, z, a, b, h, top, left, right, col):
    poly([(x, y, z+h), (x+a, y, z+h), (x+a, y+b, z+h), (x, y+b, z+h)], top, col)
    poly([(x, y+b, z), (x+a, y+b, z), (x+a, y+b, z+h), (x, y+b, z+h)], left, col)
    poly([(x+a, y, z), (x+a, y+b, z), (x+a, y+b, z+h), (x+a, y, z+h)], right, col)
part = lambda *q, c: box(*q, c + '1', c + '2', c + '3', c)
grey = lambda *q: box(*q, 'panel', 'g2', 'g3', 'g5')

box(-10, -10, -12, 420, 420, 12, 'g1', 'g2', 'g3', 'g4')
# The shelf at the back, two boards with books, one of them kept aside.
grey(20, 20, 0, 240, 70, 230)
for level in (18, 122):
    poly([(32, 90, level), (248, 90, level), (248, 90, level + 90), (32, 90, level + 90)], 'g1', 'g5')
    x = 38
    for i, (w, h) in enumerate([(18, 70), (24, 62), (16, 76), (26, 66), (20, 72), (24, 58), (18, 76), (22, 64)]):
        held = level == 122 and i == 5
        if x + w > 246: break
        a, b = ('b2', 'b') if held or (level, i) in ((18, 2), (122, 1), (18, 6)) else ('g2', 'g5')
        poly([(x, 90, level), (x + w, 90, level), (x + w, 90, level + h), (x, 90, level + h)], a, b)
        line([(x + 5, 90, level + h - 12), (x + w - 5, 90, level + h - 12)], b)
        x += w + 3
# The belt from the till to the buyer.
grey(150, 210, 0, 20, 90, 26); grey(330, 210, 0, 20, 90, 26)
part(130, 200, 26, 250, 110, 16, c='c')
for x in range(150, 380, 22): line([(x, 206, 42), (x, 304, 42)], 'c')
# One parcel, one book in it.
part(262, 218, 42, 84, 72, 60, c='b')
poly([(296, 218, 102), (312, 218, 102), (312, 290, 102), (296, 290, 102)], 'panel', 'b')
poly([(296, 290, 102), (312, 290, 102), (312, 290, 42), (296, 290, 42)], 'panel', 'b')
line([(322, 290, 62), (338, 290, 62)], 'b'); line([(322, 290, 54), (334, 290, 54)], 'b')
# The till: a screen, keys, a card in the slot and a lock on its side.
part(20, 190, 0, 120, 180, 44, c='a')
poly([(34, 204, 44), (126, 204, 44), (126, 256, 44), (34, 256, 44)], 'panel', 'a')
line([(48, 222, 44), (92, 222, 44)], 'a'); line([(48, 238, 44), (112, 238, 44)], 'a')
for r in range(3):
    for k in range(3):
        x, y = 36 + k * 31, 268 + r * 25
        box(x, y, 44, 24, 17, 5, 'panel', 'a1', 'a2', 'a')
poly([(40, 370, 12), (120, 370, 12), (120, 370, 18), (40, 370, 18)], 'a', 'a')
poly([(48, 370, 15), (112, 370, 15), (112, 420, 15), (48, 420, 15)], 'panel', 'a')
poly([(48, 398, 15), (112, 398, 15), (112, 408, 15), (48, 408, 15)], 'a2', 'a')
# The lock stands before the belt: the second click waits here.
X, Y = 232, 340
a0 = [(X + 32 + 20 * math.cos(t), Y + 24, 62 + 30 * math.sin(t)) for t in [math.pi * i / 16 for i in range(17)]]
line([(X + 52, Y + 14, 40)] + [(q[0], Y + 14, q[2]) for q in a0] + [(X + 12, Y + 14, 40)], 'd', 9)
line([(X + 52, Y + 14, 40)] + [(q[0], Y + 14, q[2]) for q in a0] + [(X + 12, Y + 14, 40)], 'd1', 6)
part(X, Y, 0, 64, 30, 50, c='d')
poly([(X + 32 + 7 * math.cos(t), Y + 30, 29 + 7 * math.sin(t)) for t in [math.pi * i / 8 for i in range(16)]], 'd', 'd')
line([(X + 32, Y + 30, 26), (X + 32, Y + 30, 13)], 'd', 4)
print('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 802 696" role="img">' + ''.join(out) + '</svg>')
