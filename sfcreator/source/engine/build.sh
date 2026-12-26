#!/bin/sh
# Builds the engines (pin.bin, adv.bin): 32 KB each, the first bank of the game. Needs ca65 and ld65 (cc65).
set -e
cd "$(dirname "$0")"; O=${OBJ:-/tmp/sfc-obj}; mkdir -p "$O"
for f in core fx tables ${GAMES:-pin adv}; do ca65 --cpu 65816 -o "$O/$f.o" $f.s; done
for g in ${GAMES:-pin adv}; do
  ld65 -C lorom.cfg -o $g.bin -m "$O/$g.map" -Ln "$O/$g.lbl" "$O/core.o" "$O/fx.o" "$O/$g.o" "$O/tables.o"
  grep -E '^(CODE|BSS) ' "$O/$g.map" | awk -v g=$g '{print g, $1, "0x" $4, "bytes"}'
done
python3 syms.py
