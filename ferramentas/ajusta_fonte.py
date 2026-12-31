#!/usr/bin/env python3
"""Acerta o espaço das letras com acento da Esticada Luna Web: ficam com a mesma largura da letra sem acento."""
import os
from fontTools.ttLib import TTFont
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F = 'fontes/esticada-luna-web.woff2'
t = TTFont(F); c = t.getBestCmap(); h = t['hmtx']; n = 0
for b, l in {'i': 'íìîï', 'I': 'ÍÌÎÏ', 'a': 'áàâãä', 'e': 'éèêë', 'o': 'óòôõö', 'u': 'úùûü', 'c': 'ç', 'n': 'ñ', 'A': 'ÁÀÂÃÄ', 'E': 'ÉÈÊË', 'O': 'ÓÒÔÕÖ', 'U': 'ÚÙÛÜ', 'C': 'Ç', 'N': 'Ñ'}.items():
    for x in l:
        if ord(x) not in c: continue
        g = c[ord(x)]; larg = h[c[ord(b)]][0] + (24 if b == 'i' else 0)  # o acento do i é mais largo que ele
        if h[g][0] != larg: h[g] = (larg, h[g][1]); n += 1
t.save(F); print(n, 'letras ajustadas')
