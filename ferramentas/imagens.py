#!/usr/bin/env python3
"""Desenha logo.svg, ícones e cartão de compartilhamento (precisa de fonttools, brotli e Google Chrome)."""
import os, subprocess, tempfile
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
f = TTFont('fontes/russo-one-latin-400-normal.woff2'); gs = f.getGlyphSet(); cm = f.getBestCmap()
LET, ALT = 'CS', 66.0
esc = ALT / f['OS/2'].sCapHeight; larg = sum(gs[cm[ord(c)]].width for c in LET) * esc
x, d = 74, ''
for c in LET:
    p = SVGPathPen(gs, lambda v: f'{v:.1f}'); gs[cm[ord(c)]].draw(TransformPen(p, (esc, 0, 0, -esc, x, 116 + ALT / 2))); d += p.getCommands(); x += gs[cm[ord(c)]].width * esc
print('letras de 74 a', round(x))
miolo = f'<g fill="none" stroke="#fff" stroke-width="20"><path d="M36.7 89.3A78 78 0 0 1 149.0 48.5"/><path d="M160.1 175.8A78 78 0 0 1 36.7 142.7"/></g><path d="M20 107h24v18H20z" fill="#fff"/><path d="{d}" fill="#fff"/>'
open('logo.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 232 232" role="img" aria-label="Cursos"><circle cx="116" cy="116" r="116" fill="#000"/>{miolo}</svg>')
def foto(html, w, h, sai):
    with tempfile.NamedTemporaryFile('w', suffix='.html', dir='.', delete=False) as t: t.write(html)
    try: subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', f'--window-size={w},{h}', f'--screenshot={sai}', 'file://' + os.path.abspath(t.name)], check=True, capture_output=True)
    finally: os.unlink(t.name)
from PIL import Image
q = lambda z: f'<body style="margin:0;background:#000"><svg width="1024" height="1024" viewBox="0 0 232 232"><g transform="translate({116 - 116 * z} {116 - 116 * z}) scale({z})">{miolo}</g></svg>'
foto(q(1.0), 1024, 1024, '/tmp/i.png'); foto(q(.76), 1024, 1024, '/tmp/m.png')
i, m = Image.open('/tmp/i.png').convert('RGB'), Image.open('/tmp/m.png').convert('RGB')
for n, im, t in (('icone-192', i, 192), ('icone-512', i, 512), ('icone-maskable-192', m, 192), ('icone-maskable-512', m, 512), ('apple-touch-icon', i, 180), ('favicon-32', i, 32)): im.resize((t, t), Image.LANCZOS).save(f'icones/{n}.png', optimize=True)
foto(f'''<style>@font-face{{font-family:R;src:url(fontes/russo-one-latin-400-normal.woff2)}}body{{margin:0;width:1200px;height:630px;background:#000;color:#fff;font-family:R;box-sizing:border-box;padding:64px 72px;display:grid;grid-template-columns:1fr 330px;align-items:center}}h1{{font-size:118px;line-height:.98;margin:0 0 30px;font-weight:400}}h1 i{{font-style:normal;color:transparent;-webkit-text-stroke:3px #fff}}p{{font-size:38px;line-height:1.25;margin:0;color:#ddd}}</style><div><h1>CURSOS<br><i>GRÁTIS</i></h1><p>Separados por categoria.<br>Exercícios com gabarito.</p></div><svg width="330" height="330" viewBox="0 0 232 232">{miolo}</svg>''', 1200, 630, '/tmp/o.png')
Image.open('/tmp/o.png').convert('RGB').save('og-cursos-1.jpg', quality=88)
