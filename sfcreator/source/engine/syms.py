#!/usr/bin/env python3
"""Addresses the editor needs while a game is being tried: pin.sym.json, adv.sym.json, race.sym.json, road.sym.json, fight.sym.json"""
import json, os, sys
d = os.environ.get('OBJ', '/tmp/sfc-obj'); os.chdir(os.path.dirname(os.path.abspath(__file__)))
W = {'pin': 'inj injy b_on b_x b_y b_vx b_vy cmy frame bright table demo'.split(), 'adv': 'inj injy curx cury camx hx hy room busy frame bright held flags inv ninv hid'.split(), 'race': 'inj injy r_x r_y r_a r_s r_l r_n r_z place over track frame bright demo'.split(), 'road': 'inj injy r_x r_f r_s r_l r_n r_z place over track frame bright demo'.split(), 'fight': 'inj injy frame bright demo mode stage phase f_life f_x f_y f_st f_slot lvl secs f_gau'.split()}
for g, names in W.items():
    if not os.path.exists(f'{d}/{g}.lbl'): continue
    L = {p[2][1:]: int(p[1], 16) & 0x1FFFF for p in (l.split() for l in open(f'{d}/{g}.lbl')) if len(p) == 3}
    json.dump({n: L[n] for n in names}, open(f'{g}.sym.json', 'w'))
