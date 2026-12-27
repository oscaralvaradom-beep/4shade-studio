#!/usr/bin/env python3
"""Makes roadtab.inc: how big things are at each distance (z = pieces of road from the camera). Each number has 14 bits, seven in each byte."""
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
K = 24480; f = lambda z: (lambda v: (v >> 7) << 8 | v & 127)(min(16383, round(K / z)))
W = lambda L: '\n'.join('  .word ' + ','.join(str(v) for v in L[i:i + 16]) for i in range(0, len(L), 16))
S = [1, .72, .5, .33, .2, .12]
o = ['; made by gentabr.py', 'snear:', W([f(max(i, 1) / 128) for i in range(16 * 128)]), 'sfar:', W([f(max(i, 1) / 8) for i in range(80 * 8)])]
o += [f'SZ{i} = {f(4.5 / ((S[i] * S[i + 1]) ** .5))}' for i in range(5)]
open('roadtab.inc', 'w').write('\n'.join(o) + '\n')
