# 공중 아이템. 앞면 +z, 위 +y, 반지름 1 안팎. 카메라를 보고 서서 돈다.
from kit import *

def turn(k, f): k.V = [f(*v) for v in k.V]; k._b = None; return k
def tilt(a): return lambda x, y, z: (x * cos(a) + y * sin(a), -x * sin(a) + y * cos(a), z)
up = lambda x, y, z: (x, -z, y)  # 기수 -z를 위로 세운다

def frame(d):  # 육각 테: 여섯 변과 모서리 죔쇠, 앞뒤의 빛나는 줄
    k = Kit(d, 41); P = lambda i, r, z=0: (cos(i * PI / 3 + PI / 6) * r, sin(i * PI / 3 + PI / 6) * r, z)
    for i in range(6):
        k.plate([P(i, 1.36), P(i + 1, 1.36), P(i + 1, 1.2), P(i, 1.2)], .2, 5, .035)
        a, b = Vector(P(i, 1.28)), Vector(P(i + 1, 1.28)); q = lambda t, r, z: tuple(a.lerp(b, t) * r + Vector((0, 0, z)))
        for z in (.11, -.11): k.plate([q(.2, 1.02, z), q(.8, 1.02, z), q(.8, .98, z), q(.2, .98, z)], .03, 3)
        c, w = cos(i * PI / 3 + PI / 6), sin(i * PI / 3 + PI / 6); R = Matrix(((c, -w, 0), (w, c, 0), (0, 0, 1))); k.box(c * 1.27, w * 1.27, 0, .24, .32, .3, 1, .05, at=R)
    return k

def power(d):  # 화력: 겹친 화살촉 둘
    k = Kit(d, 42); C = lambda y, w, h, t, g=0: [(-w - g, y - g * .6, 0), (0, y + h + g * 1.3, 0), (w + g, y - g * .6, 0), (w + g, y - t - g * 1.4, 0), (0, y + h - t - g * .9, 0), (-w - g, y - t - g * 1.4, 0)]
    def half(y, m):
        for q in (-1, 1):
            a = C(y, .74, .62, .4); L = [a[0], a[1], a[4], a[5]]; g = C(y, .74, .62, .4, .07); G = [g[0], g[1], g[4], g[5]]; f = lambda p: [(x * q, yy, z) for x, yy, z in p]
            k.plate(f(G), .3, 1, .03); k.plate(f(L), .5, m, .06)
            i = C(y - .13, .6, .5, .1); k.plate(f([(x, yy, .255) for x, yy, _ in (i[0], i[1], i[4], i[5])]), .03, 3); k.plate(f([(x, yy, -.255) for x, yy, _ in (i[0], i[1], i[4], i[5])]), .03, 3)
    half(.36, 0); half(-.34, 5); return k

def fix(d):  # 수리: 두꺼운 십자와 네 귀의 나사
    k = Kit(d, 43); X = lambda a, b: [(-a, b, 0), (a, b, 0), (a, a, 0), (b, a, 0), (b, -a, 0), (a, -a, 0), (a, -b, 0), (-a, -b, 0), (-a, -a, 0), (-b, -a, 0), (-b, a, 0), (-a, a, 0)]
    bars = lambda a, b, th, m, bev, z=0: (k.plate([(-a, b, z), (a, b, z), (a, -b, z), (-a, -b, z)], th, m, bev), [k.plate([(q * a, a, z), (q * b, a, z), (q * b, -a, z), (q * a, -a, z)], th, m, bev) for q in (-1, 1)])
    bars(.36, .94, .4, 4, .05); bars(.29, .87, .6, 0, .07)
    for z in (.305, -.305): bars(.09, .56, .03, 3, 0, z)
    for x, y in ((.72, 0), (-.72, 0), (0, .72), (0, -.72)):
        for q in (-1, 1): k.cyl((x, y, .28 * q), (x, y, .35 * q), .075, m=1, n=8)
    return k

def cell(d):  # 충전: 위아래 마개 사이로 빛나는 속이 보이는 전지
    k = Kit(d, 44); k.cyl((0, -.6, 0), (0, .6, 0), .4, m=3, n=20)
    for q in (-1, 1):
        k.cyl((0, .46 * q, 0), (0, .84 * q, 0), .62, .56, 1, 20, .07); k.ring((0, .5 * q, 0), (0, q, 0), .68, .5, .13, 5, 20, bev=.03); k.cyl((0, .84 * q, 0), (0, .96 * q, 0), .3, .26, 4, 14, .03)
        for i in range(6 if k.mid else 0): a = i * PI / 3 + PI / 6; k.box(cos(a) * .6, .7 * q, sin(a) * .6, .16, .2, .1, 5, .02, rot=(0, PI / 2 - a))
    for i in range(6): a = i * PI / 3; k.box(cos(a) * .5, 0, sin(a) * .5, .13, 1.02, .13, 4 if i % 2 else 1, .03, rot=(0, -a))
    k.ring((0, -.05, 0), (0, 1, 0), .56, .46, .1, 1, 20, bev=.02); return k

def shell(d):  # 필살 포탄: 붉은 탄두, 놋쇠 몸통, 빛나는 띠, 테 두른 꼬리날개
    k = Kit(d, 45); n = 22
    k.loft([[-1.16, 0, 0, .03, .03, 2], [-1.08, 0, 0, .14, .14, 2], [-.84, 0, 0, .34, .34, 2], [-.52, 0, 0, .5, .5, 2], [-.26, 0, 0, .55, .55, 2]], 5, n, 3); k.cyl((0, 0, -1.22), (0, 0, -1.08), .07, .11, 4, 12, .02)
    k.cyl((0, 0, -.28), (0, 0, -.2), .53, m=1, n=n); k.cyl((0, 0, -.2), (0, 0, -.1), .55, m=3, n=n); k.cyl((0, 0, -.1), (0, 0, -.02), .53, m=1, n=n)
    k.loft([[-.03, 0, 0, .57, .57, 2], [.2, 0, 0, .57, .57, 2], [.44, 0, 0, .46, .46, 2], [.74, 0, 0, .27, .27, 2], [.8, 0, 0, .25, .25, 2]], 0, n, 3); k.ring((0, 0, .12), (0, 0, 1), .61, .55, .09, 1, n, bev=.02)
    k.ring((0, 0, .72), (0, 0, 1), .6, .53, .3, 1, n, bev=.03); k.cyl((0, 0, .78), (0, 0, .98), .2, .24, 4, 14); k.cyl((0, 0, .95), (0, 0, 1), .17, m=3, n=12)
    for i in range(4): a = PI / 4 + i * PI / 2; c, w = cos(a), sin(a); v = lambda r, z: (c * r, w * r, z); k.plate([v(.42, .34), v(.6, .62), v(.6, 1.04), v(.2, .98), v(.2, .7)], .08, 5, .02)
    for i in range(6 if k.mid else 0): a = i * PI / 3; k.box(cos(a) * .575, sin(a) * .575, .3, .05, .16, .1, 8, 0, rot=(0, 0, a))
    return turn(k, up)

def missile(d):  # 비행 모드 유도미사일: 흰 몸통, 주황 탄두
    k = Kit(d, 46); n = 16; r = .27
    k.loft([[-1.24, 0, 0, .02, .02, 2], [-1.12, 0, 0, .12, .12, 2], [-.9, 0, 0, .22, .22, 2], [-.66, 0, 0, r, r, 2]], 0, n, 3); k.cyl((0, 0, -.67), (0, 0, 1.0), r, m=8, n=n); k.cyl((0, 0, -.62), (0, 0, -.52), r + .02, m=1, n=n); k.cyl((0, 0, -.46), (0, 0, -.38), r + .015, m=3, n=n); k.cyl((0, 0, .46), (0, 0, .58), r + .02, m=0, n=n); k.ring((0, 0, .96), (0, 0, 1), .25, .15, .2, 1, n, 3, .02); k.cyl((0, 0, .98), (0, 0, 1.02), .15, m=3, n=12)
    for i in range(4): a = PI / 4 + i * PI / 2; c, w = cos(a), sin(a); v = lambda q, z: (c * q, w * q, z); k.plate([v(.22, .42), v(.72, .84), v(.72, 1.1), v(.22, 1.06)], .07, 0, .02); k.plate([v(.22, -.3), v(.5, .0), v(.5, .14), v(.22, .16)], .06, 1, .015)
    return turn(turn(k, up), tilt(.55))

def flare(d):  # 플레어: 가운데 통에서 여덟 갈래로 튀어 나가는 불꽃탄
    k = Kit(d, 47)
    for q in (-1, 1): k.cyl((0, 0, 0), (0, 0, .3 * q), .36, .3, 1, 18, .05); k.ring((0, 0, .1 * q), (0, 0, q), .42, .3, .12, 5, 18, bev=.03); k.cyl((0, 0, .29 * q), (0, 0, .34 * q), .16, m=3, n=12)
    for i in range(8):
        a = i * PI / 4; c, w = cos(a), sin(a); L = .98 if i % 2 == 0 else .76; v = lambda r: (c * r, w * r, 0)
        k.cyl(v(.34), v(L - .16), .1, .12, 0 if i % 2 == 0 else 4, 10, .02); k.cyl(v(L - .3), v(L - .24), .145, m=1, n=10); k.cyl(v(L - .16), v(L), .11, .02, 3, 10)
    return k

def star(d):  # 별: 모서리를 깎은 다섯 뿔
    k = Kit(d, 48); P = [(sin(i * PI / 5) * (1 if i % 2 == 0 else .47), cos(i * PI / 5) * (1 if i % 2 == 0 else .47)) for i in range(10)]; vs = [(x, y, z) for z in (.13, -.13) for x, y in P] + [(0, 0, .4), (0, 0, -.4)]; fs, ms = [], []
    for i in range(10): q = (i + 1) % 10; fs += [[i, q, 20][::-1], [10 + i, 10 + q, 21], [i, q, 10 + q, 10 + i]]; ms += [0, 0, 5]
    k.raw(vs, fs, ms, tone=.5); return k

ALL = {'iframe': frame, 'ipower': power, 'ifix': fix, 'icell': cell, 'ishell': shell, 'imissile': missile, 'iflare': flare, 'istar': star}
