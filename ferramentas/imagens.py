#!/usr/bin/env python3
"""Desenha os ícones e o cartão de compartilhamento, provisórios e sem logo (precisa do Google Chrome)."""
import os, subprocess, tempfile
from PIL import Image
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# Sem logo até o nome ser escolhido: só uma lista, em branco e verde-claro
CAD = ''.join(f'<rect x="16" y="{y}" width="{w}" height="13" fill="{c}"/>' for y, w, c in ((20, 68, '#a9e3c6'), (43.5, 52, '#fff'), (67, 60, '#fff')))
def foto(html, w, h, sai):
    with tempfile.NamedTemporaryFile('w', suffix='.html', dir='.', delete=False) as t: t.write(html)
    try: subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', f'--window-size={w},{h}', f'--screenshot={sai}', 'file://' + os.path.abspath(t.name)], check=True, capture_output=True)
    finally: os.unlink(t.name)
q = lambda z: f'<body style="margin:0;background:#0a3a2f"><svg width="1024" height="1024" viewBox="0 0 100 100"><g transform="translate({50 - 50 * z} {50 - 50 * z}) scale({z})">{CAD}</g></svg>'
foto(q(.84), 1024, 1024, '/tmp/i.png'); foto(q(.66), 1024, 1024, '/tmp/m.png'); foto(q(1.08), 1024, 1024, '/tmp/p.png')
i, m, p = (Image.open(f'/tmp/{x}.png').convert('RGB') for x in 'imp')
for n, im, t in (('icone-192', i, 192), ('icone-512', i, 512), ('icone-maskable-192', m, 192), ('icone-maskable-512', m, 512), ('apple-touch-icon', i, 180), ('favicon-32', p, 32)): im.resize((t, t), Image.LANCZOS).save(f'icones/{n}.png', optimize=True)
foto('''<style>@font-face{font-family:T;src:url(fontes/krona-one-latin-400-normal.woff2)}@font-face{font-family:N;src:url(fontes/noto-sans-latin-wght-normal.woff2)}body{margin:0;width:1200px;height:630px;background:#0a3a2f;color:#fff;box-sizing:border-box;padding:0 60px;display:grid;align-content:center}h1{font:400 88px/1.2 T;letter-spacing:-5px;margin:0 0 38px}h1 span{display:block;color:#a9e3c6}b{font:400 40px/1 T;letter-spacing:-2px;margin:0 0 44px}p{font:500 36px/1.35 N;margin:0}</style><b>BoraCurso</b><h1>Cursos grátis. <span>Qual é o seu?</span></h1><p>12 categorias e exercícios com gabarito.</p>''', 1200, 630, '/tmp/o.png')
Image.open('/tmp/o.png').convert('RGB').save('og-boracurso-1.jpg', quality=90)
