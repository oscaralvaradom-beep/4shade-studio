.include "defs.inc"
.export race_main, race_nmi, race_irq, race_upload
.segment "CODE"
race_main: rts
race_nmi: rts
race_irq: rti
race_upload: rts
