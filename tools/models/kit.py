# 모델 만드는 도구 모음. 기수 -z, 오른쪽 +x, 위 +y (게임과 같은 축이라 그대로 내보낸다).
# 재질 번호: 0 도장 1 어두운 금속 2 유리 3 빛 4 밝은 금속 5 보조 도장 6 짙은 도장 7 깊은 틈 8 표식
import bpy, bmesh, math, random, struct, json
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
PI, TAU = math.pi, math.pi * 2
sin, cos = math.sin, math.cos

class Kit:
    """d: 자세함(1 = PC, 0.3 안팎 = 휴대폰). 작은 부품은 d가 낮으면 뺀다."""
    def __init__(s, d=1.0, seed=1):
        s.V, s.F, s.M, s.E, s.T, s.d = [], [], [], [], [], d; s.rng = random.Random(seed); s._b = None; s.hi = d > .75; s.mid = d > .45
    def n(s, k, lo=5): return max(lo, int(round(k * (s.d ** .7))))
    # ── 낱개 넣기 ──
    def raw(s, vs, fs, m, edge=None, tone=None):
        o = len(s.V); t = tone if tone is not None else s.rng.uniform(.38, .62); s.V += [tuple(v) for v in vs]
        for i, f in enumerate(fs):
            s.F.append(tuple(o + k for k in f)); s.M.append(m[i] if isinstance(m, list) else m); s.E.append(edge[i] if edge else 0); s.T.append(t)
        s._b = None
    def solid(s, bm, m, bev=0, tone=None):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        ed = bm.faces.layers.int.new('e')
        if bev > 0 and s.mid:
            es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .5]
            r = bmesh.ops.bevel(bm, geom=es, offset=bev, offset_type='OFFSET', segments=1, profile=.5, affect='EDGES', clamp_overlap=True, material=-1)
            for f in r['faces']: f[ed] = 1
        bm.verts.index_update(); s.raw([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], m, [f[ed] for f in bm.faces], tone); bm.free()
    # ── 기본 덩어리 ──
    def box(s, x, y, z, w, h, l, m=0, bev=None, top=(1, 1), shift=(0, 0), rot=None, nose=(1, 1), at=None, tone=None):
        """top: 윗면을 줄이는 비율(가로, 세로), shift: 윗면을 미는 거리, nose: 앞쪽(-z) 끝을 줄이는 비율(가로, 높이)"""
        bm = bmesh.new(); P = []
        for sy in (-1, 1):
            for sz in (-1, 1):
                for sx in (-1, 1):
                    tx, tz = top if sy > 0 else (1, 1); nx, ny = nose if sz < 0 else (1, 1)
                    P.append(Vector((sx * w / 2 * tx * nx + (shift[0] if sy > 0 else 0), sy * h / 2 * ny, sz * l / 2 * tz + (shift[1] if sy > 0 else 0))))
        R = Matrix.Identity(3)
        if rot: R = Matrix.Rotation(rot[1], 3, 'Y') @ Matrix.Rotation(rot[0], 3, 'X') @ Matrix.Rotation(rot[2] if len(rot) > 2 else 0, 3, 'Z')
        if at is not None: R = at
        vs = [bm.verts.new(R @ p + Vector((x, y, z))) for p in P]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): bm.faces.new([vs[i] for i in f])
        s.solid(bm, m, min(w, h, l) * .16 if bev is None else bev, tone)
    def plate(s, pts, th, m=0, bev=0, tone=None, up=None):
        """평평한 다각형 판. pts: [x, y, z], th: 두께(하나 또는 점마다)"""
        bm = bmesh.new(); P = [Vector(p) for p in pts]; n = Vector((0, 0, 0))
        for i in range(len(P)): n += (P[i] - P[0]).cross(P[(i + 1) % len(P)] - P[0])
        n = Vector(up).normalized() if up else n.normalized(); T = th if isinstance(th, (list, tuple)) else [th] * len(P)
        a = [bm.verts.new(p + n * t / 2) for p, t in zip(P, T)]; b = [bm.verts.new(p - n * t / 2) for p, t in zip(P, T)]; k = len(P)
        bm.faces.new(a); bm.faces.new(b[::-1])
        for i in range(k): bm.faces.new([a[i], b[i], b[(i + 1) % k], a[(i + 1) % k]])
        s.solid(bm, m, bev, tone)
    def prism(s, pts, y0, y1, m=0, bev=0, inset=1, tone=None):
        """위에서 본 모양(x, z)을 y0에서 y1까지 세운다. inset: 윗면을 줄이는 비율"""
        bm = bmesh.new(); cx = sum(p[0] for p in pts) / len(pts); cz = sum(p[1] for p in pts) / len(pts); k = len(pts)
        a = [bm.verts.new((x, y0, z)) for x, z in pts]; b = [bm.verts.new((cx + (x - cx) * inset, y1, cz + (z - cz) * inset)) for x, z in pts]
        bm.faces.new(a); bm.faces.new(b[::-1])
        for i in range(k): bm.faces.new([a[i], b[i], b[(i + 1) % k], a[(i + 1) % k]])
        s.solid(bm, m, bev, tone)
    def cyl(s, p0, p1, r0, r1=None, m=1, n=16, bev=0, capm=None, tone=None):
        r1 = r0 if r1 is None else r1; n = s.n(n); a, b = Vector(p0), Vector(p1); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); vs, fs, ms, es = [], [], [], []; L = (b - a).length; bv = min(bev, L * .3, min(r0, r1) * .5) if s.mid else 0
        rings = [(a, r0 - bv), (a + d * bv, r0), (b - d * bv, r1), (b, r1 - bv)] if bv else [(a, r0), (b, r1)]
        for c, r in rings: vs += [c + (u * cos(k / n * TAU) + w * sin(k / n * TAU)) * r for k in range(n)]
        for j in range(len(rings) - 1):
            for k in range(n): q = (k + 1) % n; fs.append([j * n + k, j * n + q, (j + 1) * n + q, (j + 1) * n + k]); ms.append(m); es.append(1 if bv and j != 1 else 0)
        e = (len(rings) - 1) * n; fs += [[*range(n)][::-1], [e + k for k in range(n)]]; ms += [m if capm is None else capm] * 2; es += [0, 0]; s.raw(vs, fs, ms, es, tone)
    def ring(s, c, axis, R, r, l, m=1, n=24, inner=None, bev=0, tone=None, R1=None, r1=None):
        """속이 빈 고리. R 바깥, r 안쪽, l 길이. R1, r1은 끝 쪽 반지름"""
        n = s.n(n, 8); a = Vector(c); d = Vector(axis).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); R1 = R if R1 is None else R1; r1 = r if r1 is None else r1; bv = min(bev, l * .3, (R - r) * .4) if s.mid else 0
        pr = [(0, r, 0), (0, R - bv, 1), (bv, R, 0), (l - bv, R1, 1), (l, R1 - bv, 0), (l, r1, 0)] if bv else [(0, r, 0), (0, R, 0), (l, R1, 0), (l, r1, 0)]; vs, fs, ms, es = [], [], [], []; K = len(pr)
        for t, q, _ in pr: vs += [a + d * t + (u * cos(k / n * TAU) + w * sin(k / n * TAU)) * q for k in range(n)]
        for j in range(K):
            for k in range(n): q = (k + 1) % n; i = (j + 1) % K; fs.append([j * n + k, j * n + q, i * n + q, i * n + k]); ms.append((m if inner is None else inner) if j == K - 1 else m); es.append(pr[j][2])
        s.raw(vs, fs, ms, es, tone)
    def ball(s, x, y, z, rx, ry=None, rz=None, m=0, n=18, half=False, tone=None):
        ry = rx if ry is None else ry; rz = rx if rz is None else rz; n = s.n(n, 6); h = max(3, n // 2); vs, fs = [], []; lo = 0 if half else -PI / 2
        for j in range(h + 1):
            a = lo + (PI / 2 - lo) * j / h
            for k in range(n): t = k / n * TAU; vs.append((x + cos(a) * cos(t) * rx, y + sin(a) * ry, z - cos(a) * sin(t) * rz))
        for j in range(h):
            for k in range(n): q = (k + 1) % n; f = [j * n + k, j * n + q, (j + 1) * n + q, (j + 1) * n + k]; fs.append(f)
        s.raw(vs, fs, m, None, tone)
    # ── 단면을 이어 만든 몸통: [z, x, y, 반폭, 반높이, 각짐(2 = 타원)] ──
    @staticmethod
    def smooth(st, k, lin=False):
        out = []
        for i in range(len(st) - 1):
            a, b, c, d = st[max(0, i - 1)], st[i], st[i + 1], st[min(len(st) - 1, i + 2)]
            for j in range(k):
                t = j / k; q = []
                for A0, A, C, D in zip(a, b, c, d):
                    if lin: q.append(A + (C - A) * t); continue
                    m0 = (C - A0) / 2 if i else C - A; m1 = (D - A) / 2 if i < len(st) - 2 else C - A; t2, t3 = t * t, t * t * t
                    q.append((2 * t3 - 3 * t2 + 1) * A + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * C + (t3 - t2) * m1)
                out.append(q)
        return out + [list(st[-1])]
    def loft(s, st, m=0, n=28, k=4, lin=False, front=None, back=None, tone=None, turn=0):
        n = s.n(n, 6); n += n % 2; k = max(1, int(round(k * min(1, s.d + .15)))); R = s.smooth(st, k, lin); vs, fs, ms = [], [], []
        for z, x, y, rx, ry, e in R:
            for i in range(n):
                a = i / n * TAU + turn; c, w, q = cos(a), sin(a), 2 / max(1.4, e); vs.append((x + math.copysign(abs(c) ** q, c) * max(rx, 0), y + math.copysign(abs(w) ** q, w) * max(ry, 0), z))
        for j in range(len(R) - 1):
            for i in range(n):
                q = (i + 1) % n; f = [j * n + i, j * n + q, (j + 1) * n + q, (j + 1) * n + i]; fs.append(f)
                if callable(m): c = [sum(vs[t][o] for t in f) / 4 for o in range(3)]; ms.append(m(*c))
                else: ms.append(m)
        if front is not None: fs.append([*range(n)][::-1]); ms.append(front)
        if back is not None: e = (len(R) - 1) * n; fs.append([e + i for i in range(n)]); ms.append(back)
        s.raw(vs, fs, ms, None, .5 if tone is None else tone)
    def band(s, st, z0, z1, grow=.02, m=6, n=28, lin=False):
        """몸통을 두르는 띠: 이음매, 색 띠, 덮개 틀"""
        R = s.smooth(st, 12, lin); at = lambda z: next(([a + (b - a) * (z - p[0]) / ((q[0] - p[0]) or 1) for a, b in zip(p, q)] for p, q in zip(R, R[1:]) if p[0] <= z <= q[0]), R[-1]); A, B = at(z0), at(z1); g = lambda r, z, k: [z, r[1], r[2], r[3] + k, r[4] + k, r[5]]
        s.loft([g(A, z0, 0), g(A, z0, grow), g(B, z1, grow), g(B, z1, 0)], m, n, 1, True)
    # ── 날개: 뿌리와 끝의 [앞전점, 뒷전점, 두께] ──
    def wing(s, r, t, m=0, lead=4, flap=None, S=None):
        K = 7 if s.hi else 5 if s.mid else 4; S = S or (4 if s.hi else 2 if s.mid else 1); mix = lambda a, b, f: [p + (q - p) * f for p, q in zip(a, b)]; sp = Vector((t[0][0] - r[0][0], t[0][1] - r[0][1], 0)).normalized(); up = Vector((-sp.y, sp.x, 0)); rows = []
        if up.y < -1e-6 or (abs(up.y) < 1e-6 and up.x < 0): up = -up
        for j in range(S + 1):
            f = j / S; l, e, th = mix(r[0], t[0], f), mix(r[1], t[1], f), r[2] + (t[2] - r[2]) * f; d = Vector(e) - Vector(l); row = []
            for sg in (1, -1):
                for k in range(K):
                    if sg < 0 and k in (0, K - 1): continue
                    u = (k / (K - 1)) ** 1.5; h = th * 1.3 * math.sqrt(u) * (1 - u) ** .9 + (.012 if k == K - 1 else 0); row.append(Vector(l) + d * u + up * h * sg)
            rows.append(row[:K] + row[K:][::-1]) # 위쪽 앞→뒤, 아래쪽 뒤→앞
        W = len(rows[0]); vs = [v for q in rows for v in q]; fs, ms = [], []; side = 1 if (sp.x > 0 if abs(sp.x) > .02 else sp.y > 0) else -1; N = up.cross(sp).z
        for j in range(S):
            for k in range(W): q = (k + 1) % W; f = [j * W + k, j * W + q, (j + 1) * W + q, (j + 1) * W + k]; fs.append(f if N < 0 else f[::-1]); ms.append(lead if k in (0, W - 1) else m)
        c = [S * W + k for k in range(W)]; fs.append(c if N < 0 else c[::-1]); ms.append(m); s.raw(vs, fs, ms, None, .5)
        if flap and s.mid: # 조종면: 뒷전에 틈과 함께 얇게 얹는다. flap: [시작, 끝, 앞뒤 비율, 재질]
            for a, b, w, fm in flap:
                q = lambda f, u, o: Vector(mix(r[0], t[0], f)) + (Vector(mix(r[1], t[1], f)) - Vector(mix(r[0], t[0], f))) * u + up * o
                for sg in (1, -1):
                    th = lambda f, u: (r[2] + (t[2] - r[2]) * f) * 1.3 * math.sqrt(u) * max(0, 1 - u) ** .9 + .02
                    P = [q(a, 1 - w, sg * th(a, 1 - w)), q(b, 1 - w, sg * th(b, 1 - w)), q(b, 1.005, sg * .02), q(a, 1.005, sg * .02)]; G = [q(a - .012, 1 - w - .035, sg * (th(a, 1 - w - .035) - .004)), q(b + .012, 1 - w - .035, sg * (th(b, 1 - w - .035) - .004)), *[P[1], P[0]]]
                    fl = (sg > 0) == (N < 0); s.raw(P, [[0, 1, 2, 3] if fl else [3, 2, 1, 0]], fm); s.raw(G, [[0, 1, 2, 3] if fl else [3, 2, 1, 0]], 7)
    # ── 자주 쓰는 부품 ──
    def nozzle(s, x, y, z, r, l=1.5, ry=None, petals=14):
        k = (ry or r) / r; n = s.n(petals * 2, 10); n += n % 2; vs, fs, ms = [], [], []
        pr = [(0, 1.1), (l * .28, 1.12), (l * .34, 1.04), (l, .86), (l, .74), (l * .3, .6), (l * .16, .56)]
        for j, (t, q) in enumerate(pr):
            for i in range(n): a = i / n * TAU; g = (1.02 if i % 2 else .965) if j in (2, 3) else 1; vs.append((x + cos(a) * r * q * g, y + sin(a) * r * q * g * k, z + t))
        for j in range(len(pr) - 1):
            for i in range(n): q = (i + 1) % n; fs.append([j * n + i, j * n + q, (j + 1) * n + q, (j + 1) * n + i]); ms.append(4 if j == 0 else 1 if j < 4 else 3)
        e = (len(pr) - 1) * n; fs.append([e + i for i in range(n)]); ms.append(3); s.raw(vs, fs if l > 0 else [f[::-1] for f in fs], ms)
    def canopy(s, z, y, l, w, h, frames=(-.12, .2), m=2):
        st = [[z - l * .55, 0, y, .05, .05, 2], [z - l * .3, 0, y + .05, w * .75, h * .62, 2], [z, 0, y + .06, w, h, 2], [z + l * .35, 0, y + .04, w * .85, h * .72, 2], [z + l * .7, 0, y, .1, .08, 2]]; s.loft(st, m, 18, 4)
        if s.mid:
            for f in frames: s.band(st, z + l * f - .05, z + l * f + .05, .025, 1, 18)
            s.box(0, y + .03, z + .1, w * 2.16, .1, l * .95, 1, .03, top=(.94, .98))
    def intake(s, x, y, z, w, h, l, m=0, rake=.3, lip=.07):
        """네모 흡입구: 얇은 테두리와 깊은 속"""
        o = lambda q, dz: [(x - w * q, y - h * q, z + dz), (x + w * q, y - h * q, z + dz), (x + w * q, y + h * q, z + dz - rake), (x - w * q, y + h * q, z + dz - rake)]; k = 1 - lip / min(w, h)
        P = [o(.5, l), o(.5, 0), o(.5 * k, 0), o(.42 * k, l * .7)]; vs = [v for r in P for v in r]; fs = [[j * 4 + i, (j + 1) * 4 + i, (j + 1) * 4 + (i + 1) % 4, j * 4 + (i + 1) % 4] for j in range(3) for i in range(4)] + [[12, 13, 14, 15]]; s.raw(vs, fs if l > 0 else [f[::-1] for f in fs], [m] * 4 + [4] * 4 + [7] * 5)
    def missile(s, x, y, z, l=2.6, r=.11, m=8, tip=1, fin=.3):
        s.loft([[z - l / 2, x, y, .01, .01, 2], [z - l * .4, x, y, r * .8, r * .8, 2], [z - l * .32, x, y, r, r, 2]], tip, 8, 2, tone=.5); s.cyl((x, y, z - l * .32), (x, y, z + l / 2), r, m=m, n=8, capm=7)
        if s.mid:
            for i in range(4):
                a = PI / 4 + i * PI / 2; c, w = cos(a), sin(a); s.plate([(x + c * r * .8, y + w * r * .8, z + l * .3), (x + c * (r + fin), y + w * (r + fin), z + l * .44), (x + c * (r + fin), y + w * (r + fin), z + l * .5), (x + c * r * .8, y + w * r * .8, z + l * .5)], .025, 1)
    def bvh(s):
        if s._b is None: s._b = BVHTree.FromPolygons([Vector(v) for v in s.V], s.F, all_triangles=False)
        return s._b
    def drop(s, x, z, y=400, up=True):
        h = s.bvh().ray_cast(Vector((x, y if up else -y, z)), Vector((0, -1 if up else 1, 0))); return (h[0], h[1] if (h[1].y > 0) == up else -h[1]) if h[0] else (Vector((x, 0, z)), Vector((0, 1 if up else -1, 0)))
    def pad(s, x, z, w, l, h=.06, m=6, bev=None, up=True, yaw=0, sink=.3):
        """겉면에 붙는 점검창·장갑판. 실제 면의 높이와 기울기에 맞춘다"""
        if not s.mid: return
        p, n = s.drop(x, z, up=up); f = Vector((sin(yaw), 0, cos(yaw))); f = (f - n * f.dot(n)).normalized(); r = n.cross(f); R = Matrix((r, n, f)).transposed(); H = h * (1 + sink); q = p + n * (h - H / 2); s.box(*q, w, H, l, m, h * .45 if bev is None else bev, at=R)
    def rows(s, x, z0, z1, k, w, l, h, m):
        for i in range(k): s.pad(x, z0 + (z1 - z0) * i / max(1, k - 1), w, l, h, m)
    def barrel(s, x, y, z0, z1, r, y1=None, m=1, brake=True, sleeve=4):
        """포신: 덮개, 가는 관, 소염기, 뚫린 끝"""
        y1 = y if y1 is None else y1; P = lambda t: (x, y + (y1 - y) * t, z0 + (z1 - z0) * t); s.cyl(P(0), P(.38), r * 1.45, r * 1.3, sleeve, 12, r * .2); s.cyl(P(.3), P(.88), r, r * .86, m, 10)
        if s.mid: s.cyl(P(.36), P(.42), r * 1.55, m=m, n=12, bev=r * .15); s.cyl(P(.6), P(.63), r * 1.15, m=4, n=10)
        a, b = Vector(P(.84)), Vector(P(1)); s.ring(a, b - a, r * 1.35, r * .7, (b - a).length, m, 12, 7, r * .2)
        if brake and s.hi:
            for t in (.89, .94): s.box(*P(t), r * 3, r * .5, abs(z1 - z0) * .02, 7, 0)
    # ── 마무리: 면 방향, 그늘, 묶기 ──
    def bake(s, angle=36, reach=.3, rays=40, floor=.3, ground=None):
        me = bpy.data.meshes.new('m'); me.from_pydata([Vector(v) for v in s.V], [], s.F); at = me.attributes
        for nm, src in (('mm', s.M), ('ee', s.E)): a = at.new(nm, 'INT', 'FACE'); a.data.foreach_set('value', src)
        a = at.new('tt', 'FLOAT', 'FACE'); a.data.foreach_set('value', s.T); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(angle)); ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob)
        w = ob.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60; dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg).to_mesh(); ev.calc_loop_triangles(); cn = [v.vector.copy() for v in ev.corner_normals]; mm = [d.value for d in ev.attributes['mm'].data]; ee = [d.value for d in ev.attributes['ee'].data]; tt = [d.value for d in ev.attributes['tt'].data]; vs = [v.co.copy() for v in ev.vertices]; T = s.bvh()
        lo = [min(v[i] for v in vs) for i in range(3)]; hi = [max(v[i] for v in vs) for i in range(3)]; far = max(b - a for a, b in zip(lo, hi)) * reach; eps = far * .004; dirs = []
        for i in range(rays): z = math.sqrt((i + .5) / rays); a = i * 2.39996; r = math.sqrt(1 - z * z); dirs.append((r * cos(a), r * sin(a), z))
        memo = {}
        def ao(p, n):
            k = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if k in memo: return memo[k]
            u = n.orthogonal().normalized(); w = n.cross(u); o = p + n * eps * 2; q = 0
            for x, y, z in dirs:
                h = T.ray_cast(o, u * x + w * y + n * z, far)
                if h[0]: q += 1 - (h[3] / far) ** .7
            memo[k] = max(floor, 1 - q / rays * 1.25); return memo[k]
        key, verts, idx = {}, [], []; ln = {}
        for t in ev.loop_triangles:
            a, b, c = (vs[i] for i in t.vertices)
            if (b - a).cross(c - a).length < 1e-9: continue
            f = t.polygon_index
            for li, vi in zip(t.loops, t.vertices):
                p, nn = vs[vi], cn[li]; o = ao(p, nn); q = (*[round(c, 4) for c in p], *[max(-127, min(127, round(c * 127))) for c in nn], mm[f], round(o * 255), 255 if ee[f] else 0, round(tt[f] * 255))
                if q not in key: key[q] = len(verts); verts.append(q)
                idx.append(key[q])
        bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return verts, idx

def pack(path, items):
    head, blob = {}, bytearray()
    for name, (v, ix) in items.items():
        big = max(max(abs(c) for c in q[:3]) for q in v); k = 32000 / big; at = len(blob)
        for q in v: blob += struct.pack('<3h3b5B', *[round(c * k) for c in q[:3]], *q[3:6], q[6], q[7], q[8], q[9], 0) + b'\0\0'
        ia = len(blob); wide = len(v) > 65535; blob += struct.pack('<%d%s' % (len(ix), 'I' if wide else 'H'), *ix); blob += b'\0' * (-len(blob) % 4); head[name] = [len(v), len(ix), at, ia, round(1 / k, 9)]
    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<I', len(j)) + j + blob)
    return head
