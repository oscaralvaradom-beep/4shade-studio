#!/usr/bin/env python3
"""Joins everything into one file: ../../index.html"""
import base64, glob, json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
js = lambda p: open(p, encoding='utf8').read().replace('</script', '<\\/script')
eng = ['pin', 'adv', 'race', 'road', 'fight']
roms = {}
for k in eng:
    b = open(f'../engine/{k}.bin', 'rb').read(); roms[k] = {'head': base64.b64encode(b[0x7FB0:]).decode(), 'code': base64.b64encode(b[:0x7FB0].rstrip(b'\xff')).decode()}
for k in ('race', 'road'):
    a, b = (open(f'../engine/{n}.bin', 'rb').read() for n in (k, k + '2')); sub = [i for i in range(0x8000) if a[i] != b[i]]
    assert all(b[i] - a[i] == 2 for i in sub)
    roms[k]['sub'] = sub  # what changes when it is the second engine of a cartridge: these bytes are 2 more (4 in the third)
syms = {k: json.load(open(f'../engine/{k}.sym.json')) for k in eng}
out = open('index.src.html', encoding='utf8').read()
out = out.replace('/*CORE*/', '\n'.join(js(p) for p in ['snescpu.js', 'snesapu.js', 'snesemu.js', 'sounddrv.js', 'sound.js', 'soundgen.js', 'jpfont.js', 'lang.js', 'core.js', 'race.js', 'road.js', 'fight.js', 'art.js', 'demopin.js', 'demoadv.js', 'demorace.js', 'demofight.js']))
out = out.replace('/*ROM*/', 'window.SF_ROMS=' + json.dumps(roms) + ';window.SF_SYMS=' + json.dumps(syms) + ';')
out = out.replace('/*APP*/', '(function(){\n"use strict";\n' + '\n'.join(js(p) for p in sorted(glob.glob('app/*.js'))) + '\n})();')
out = out.replace('/*ICON*/', 'data:image/png;base64,' + base64.b64encode(open('apple-touch-icon.png', 'rb').read()).decode())
out = out.replace('/*TABLE*/', 'data:image/png;base64,' + base64.b64encode(open('splash-table.png', 'rb').read()).decode())  # the table of the welcome, drawn by Oscar Alvarado
open('../../index.html', 'w', encoding='utf8').write(out); print(len(out), 'bytes')
