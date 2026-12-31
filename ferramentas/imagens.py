#!/usr/bin/env python3
"""Desenha os ícones e o cartão de compartilhamento, provisórios e sem logo (precisa do Google Chrome)."""
import os, subprocess, tempfile
from PIL import Image
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CORES = ['#ff9fa8', '#ffe066', '#7fdde0', '#c9b6ff', '#9bdb8b', '#ffc46b']
# Sem logo até o nome ser escolhido: só as cores das divisórias
CAD = ''.join(f'<rect x="14" y="{14 + i * 12.2:.1f}" width="72" height="10.6" rx="3" fill="{c}"/>' for i, c in enumerate(CORES))
def foto(html, w, h, sai):
    with tempfile.NamedTemporaryFile('w', suffix='.html', dir='.', delete=False) as t: t.write(html)
    try: subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', f'--window-size={w},{h}', f'--screenshot={sai}', 'file://' + os.path.abspath(t.name)], check=True, capture_output=True)
    finally: os.unlink(t.name)
q = lambda z: f'<body style="margin:0;background:#17313b"><svg width="1024" height="1024" viewBox="0 0 100 100"><g transform="translate({50 - 50 * z} {50 - 50 * z}) scale({z})">{CAD}</g></svg>'
foto(q(.84), 1024, 1024, '/tmp/i.png'); foto(q(.66), 1024, 1024, '/tmp/m.png'); foto(q(1.08), 1024, 1024, '/tmp/p.png')
i, m, p = (Image.open(f'/tmp/{x}.png').convert('RGB') for x in 'imp')
for n, im, t in (('icone-192', i, 192), ('icone-512', i, 512), ('icone-maskable-192', m, 192), ('icone-maskable-512', m, 512), ('apple-touch-icon', i, 180), ('favicon-32', p, 32)): im.resize((t, t), Image.LANCZOS).save(f'icones/{n}.png', optimize=True)
foto(f'''<style>@font-face{{font-family:Y;src:url(fontes/young-serif-latin-400-normal.woff2)}}@font-face{{font-family:F;src:url(fontes/figtree-latin-wght-normal.woff2)}}body{{margin:0;width:1200px;height:630px;background:#bfe3d6;color:#17313b;box-sizing:border-box;padding:0 40px 0 76px;display:grid;grid-template-columns:1fr 400px;align-items:center}}h1{{font:400 96px/1.03 Y;margin:0 0 28px;letter-spacing:-1px}}p{{font:500 37px/1.35 F;margin:0}}</style><div><h1>Cursos grátis por matéria</h1><p>Informática, saúde, idiomas e mais 9.<br>Exercícios com gabarito.</p></div><div style="align-self:stretch;display:grid;gap:9px;padding:38px 0;margin-right:-40px">{''.join(f'<i style="background:{c};border-radius:16px 0 0 16px"></i>' for c in CORES)}</div>''', 1200, 630, '/tmp/o.png')
Image.open('/tmp/o.png').convert('RGB').save('og-cursos-2.jpg', quality=90)
