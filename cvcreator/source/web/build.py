#!/usr/bin/env python3
"""Joins everything into one file: dist/index.html"""
import base64, glob, json, os, datetime
os.chdir(os.path.dirname(os.path.abspath(__file__)))
js = lambda p: open(p, encoding='utf8').read().replace('</script', '<\\/script')
eng = ['plat', 'adv', 'pin']
roms = {k: base64.b64encode(open(f'../engine/{k}.bin', 'rb').read()).decode() for k in eng}
syms = {k: json.load(open(f'../engine/{k}.sym.json')) for k in eng}
out = open('index.src.html', encoding='utf8').read()
out = out.replace('/*CORE*/', '\n'.join(js(p) for p in ['cfgdef.js', 'cvemu.js', 'music.js', 'core.js', 'bugart.js', 'samples.js']))
out = out.replace('/*ROM*/', 'window.CV_ROMS=' + json.dumps(roms) + ';window.CV_SYMS=' + json.dumps(syms) + ';')
out = out.replace('/*APP*/', '(function(){\n' + '\n'.join(js(p) for p in sorted(glob.glob('app/*.js'))) + '\n})();')
out = out.replace('/*ICON*/', 'data:image/png;base64,' + base64.b64encode(open('apple-touch-icon.png', 'rb').read()).decode())
os.makedirs('dist', exist_ok=True); open('dist/index.html', 'w', encoding='utf8').write(out); print(len(out), 'bytes')
