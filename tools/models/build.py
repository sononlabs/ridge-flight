# 모델을 만들어 data/foe-hi.bin, jet-hi.bin(PC)과 foe-lo.bin, jet-lo.bin(휴대폰)으로 내보낸다.
# "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/models/build.py -- [hi|lo] [이름,이름]
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; import foes, items
try: import planes; EXTRA = planes.ALL
except ImportError: EXTRA = {}
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; which = a[0] if a else 'hi'; only = a[1].split(',') if len(a) > 1 else None; HI = which == 'hi'
MINE = {'p%d' % i for i in range(6)}
root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
for group, parts in (('foe', foes.ALL), ('jet', EXTRA), ('item', items.ALL)):
    out = {}
    for name, f in parts.items():
        if only and name not in only: continue
        t = time.time(); d = 1 if HI else .62 if name[:2] in MINE else .5 if group == 'item' else .3; k = f(d); v, i = k.bake(rays=40 if HI else 28, reach=.22 if name in ('ship', 'body', 'wingL', 'wingR', 'bomber', 'raider', 'cruiser') else .3, floor=.32); out[name] = (v, i)
        print('%-8s 꼭짓점 %6d 삼각형 %6d  %.1f초' % (name, len(v), len(i) // 3, time.time() - t), flush=True)
    if out: p = os.path.join(root, 'data' if not only else 'shots', '%s-%s.bin' % (group, which)); pack(p, out); print('저장', p, os.path.getsize(p))
