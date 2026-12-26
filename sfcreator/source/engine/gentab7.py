#!/usr/bin/env python3
"""Makes m7tab.inc: logarithms, their inverse and the matrix routine of the races. Everything is multiplied by adding logarithms:
256 steps for each doubling; tables of words, so an index is twice the logarithm."""
import math, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
Z, YH, TOP = 2400, 56, 64            # bytes of the inverse under 1; horizon and first lines that are not floor
U = lambda v: 2 * round(256 * math.log2(v))
W = lambda L: '\n'.join('  .word ' + ','.join(str(v) for v in L[i:i + 16]) for i in range(0, len(L), 16))
LN = [(64 + i, 1) for i in range(64)] + [(128 + i * 2, 2) for i in range(48)]
o = [f'; made by gentab7.py', f'EXPZ = {Z}', f'YH = {YH}', f'M7N = {len(LN)}', f'BUFSZ = {(len(LN) + 1) * 5 + 1}', f'LBIAS = {2 * 256 * 9}', f'LFOC = {U(192 - YH)}', f'LH0 = {U(60)}',
     'exptab:', W([int(2 ** ((i - Z / 2) / 256) + .5) for i in range(int(Z / 2 + 256 * 12.9))]),
     'logtab:', W([U(max(1, n)) for n in range(1024)]),
     'lqtab:', W([max(0, U(math.cos(f * math.pi / 512)) + 2 * 256 * 9) if f < 256 else 0 for f in range(257)]),
     'lncnt: .byte ' + ','.join(str(c) for _, c in LN)]
def run(kind, sign):
    r = []
    for i, (l, c) in enumerate(LN):
        a = (i + 1) * 5 + 1; r.append(f'  lda #{4000 - U(l + c / 2 + .5 - YH)}\n  adc lk\n  tax\n  lda exptab,x')
        neg = '\n  eor #$FFFF\n  inc'
        if kind == 'cos': r.append(('' if sign > 0 else neg[1:] + '\n') + f'  sta m7ab+{a},y\n  sta m7cd+{a + 2},y')
        else: r.append((f'  sta m7cd+{a},y{neg}\n  sta m7ab+{a + 2},y') if sign > 0 else (f'  sta m7ab+{a + 2},y{neg}\n  sta m7cd+{a},y'))
        if neg[1:4] and ('eor' in r[-1]): pass
    return '\n'.join(r)
for k in ('cos', 'sin'):
    for s in (1, -1): o.append(f'm7_{k}{"p" if s > 0 else "n"}:\n  clc\n{run(k, s)}\n  rts')
open('m7tab.inc', 'w').write('\n'.join(o) + '\n')
