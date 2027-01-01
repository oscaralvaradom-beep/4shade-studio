# SFCreator

Editor de juegos para Super Nintendo que exporta ROMs .sfc: pinball (mesas de una a tres pantallas), point & click, carreras y vuelo en modo 7, carretera por escalado y peleas. Próximamente: plataformas, shmup y RPG/aventura.

Abrir: https://oscaralvaradom-beep.github.io/4shade-studio/sfcreator/

- `index.html`: la app completa (un solo archivo), con emulador para probar.
- `demos/`: ROMs de ejemplo.
- `source/engine/`: motores en ensamblador 65816 y SPC700 (`build.sh`, necesita cc65).
- `source/web/`: el editor (`python3 build.py` arma `index.html`).
- `source/engine/wip/`: borradores de los géneros que siguen.

Letras japonesas: Misaki Gothic, (C) 2002-2021 Num Kadoma, de uso libre (`source/tools/jpfont.py`).
