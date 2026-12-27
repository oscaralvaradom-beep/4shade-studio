#!/bin/sh
# Builds the engines (pin.bin, adv.bin, race.bin): 32 KB each, the first bank of the game. Needs ca65 and ld65 (cc65).
set -e
cd "$(dirname "$0")"; O=${OBJ:-/tmp/sfc-obj}; mkdir -p "$O"
python3 gentab7.py
for f in core fx tables rec ${GAMES:-pin adv race}; do ca65 --cpu 65816 -o "$O/$f.o" $f.s; done
for g in ${GAMES:-pin adv race}; do
  R=''; [ $g = adv ] || R="$O/rec.o"
  ld65 -C lorom.cfg -o $g.bin -m "$O/$g.map" -Ln "$O/$g.lbl" "$O/core.o" "$O/fx.o" "$O/$g.o" $R "$O/tables.o"
  grep -E '^(CODE|BSS) ' "$O/$g.map" | awk -v g=$g '{print g, $1, "0x" $4, "bytes"}'
done
# the races again as the second engine of a cartridge (bonus of a pinball): race2.bin
for f in core fx tables rec race; do ca65 --cpu 65816 -D SUB -o "$O/$f.2.o" $f.s; done
ld65 -C lorom.cfg -o race2.bin -Ln "$O/race2.lbl" "$O/core.2.o" "$O/fx.2.o" "$O/race.2.o" "$O/rec.2.o" "$O/tables.2.o"
python3 syms.py
