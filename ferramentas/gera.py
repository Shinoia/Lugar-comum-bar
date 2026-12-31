#!/usr/bin/env python3
"""Monta o site: dados/*.json, páginas, sitemap, logo, ícones e cartão.
Uso: python3 ferramentas/gera.py   (na pasta do repositório)
Curso novo: ferramentas/cursos.txt. Exercício novo: ferramentas/exercicios.txt. Depois, rode de novo."""
import json, re, hashlib, os, sys, html
from datetime import date
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
NOME = 'Cursos'                       # nome provisório: trocar aqui quando o Shino escolher
SITE = 'https://shinoia.github.io/Lugar-comum-bar/'
RAIZ = '/Lugar-comum-bar/'            # vira '/' com domínio próprio
TESTE = True                          # área de testes: não aparece no Google
API = re.search(r"const API_URL = '(.*?)'", open('app.js', encoding='utf8').read()).group(1)
V = re.search(r"const VERSAO_SITE = '(\d+)'", open('app.js', encoding='utf8').read()).group(1)
CATS = {
 'informatica': ('Informática e Tecnologia', 'Computador, planilha, internet, programação e inteligência artificial.'),
 'administracao': ('Administração e Negócios', 'Escritório, atendimento, estoque, equipes e emprego.'),
 'financas': ('Finanças', 'Dinheiro da casa, contabilidade e finanças de empresa.'),
 'direito': ('Direito e Cidadania', 'Leis, contratos, serviço público e direitos.'),
 'saude': ('Saúde', 'Cuidado com idosos e crianças, prevenção e bem-estar.'),
 'educacao': ('Educação', 'Para professores e para quem trabalha em escola.'),
 'idiomas': ('Idiomas', 'Inglês, espanhol, Libras e português para estrangeiros.'),
 'portugues': ('Português e Matemática', 'Escrita, leitura, contas, estatística e probabilidade.'),
 'industria': ('Indústria e Construção', 'Impressão 3D, solda, tintas, medidas e manutenção.'),
 'alimentacao': ('Alimentação e Beleza', 'Pães, bolos, higiene dos alimentos e cosméticos.'),
 'agro': ('Agro e Meio Ambiente', 'Plantio, criação, reciclagem e cuidado com a natureza.'),
 'comunicacao': ('Comunicação e Artes', 'Desenho no computador, mídia e comunicação digital.'),
}
ESCOLAS = {'ifrs': ('IFRS - Instituto Federal do Rio Grande do Sul', 'https://moodle.ifrs.edu.br/course/view.php?id='),
           'bradesco': ('Fundação Bradesco - Escola Virtual', 'https://www.ev.org.br/cursos/')}
ide = lambda t: hashlib.sha1(t.encode()).hexdigest()[:8]
e = html.escape

cursos, onde = [], None
for n, l in enumerate(open('ferramentas/cursos.txt', encoding='utf8'), 1):
    l = l.strip()
    if not l or l[0] == '#': continue
    if l[0] == '@': esc, cat = l[1:].split(); assert cat in CATS, (n, cat); onde = (esc.rstrip('?'), cat, esc.endswith('?')); continue
    nome, h, cam, niv = (l.split('|') + [''])[:4]
    org, base = ESCOLAS[onde[0]]
    c = {'nome': nome, 'org': org, 'cat': onde[1], 'link': base + cam}
    if h: c['horas'] = int(h)
    if niv: c['nivel'] = niv
    if onde[0] == 'ifrs' and not onde[2]: c['prazo'] = '2027-01-31'   # prazo escrito na lista do IFRS
    cursos.append(c)
assert len({c['link'] for c in cursos}) == len(cursos), 'curso repetido'
cursos.sort(key=lambda c: re.sub(r'\d+', lambda m: m.group().zfill(3), c['nome'].lower()))
ex, cat = [], None
for n, l in enumerate(open('ferramentas/exercicios.txt', encoding='utf8'), 1):
    l = l.strip()
    if not l or l[0] == '#': continue
    if l[0] == '@': cat = l[1:]; assert cat in CATS; continue
    p = l.split('|'); assert len(p) == 6 and len(set(p[1:5])) == 4, (n, l)
    ex.append({'id': ide(p[0]), 'cat': cat, 'p': p[0], 'o': p[1:5], 'e': p[5]})
assert len({q['id'] for q in ex}) == len(ex)
nc = {k: sum(c['cat'] == k for c in cursos) for k in CATS}; ne = {k: sum(q['cat'] == k for q in ex) for k in CATS}
assert all(nc.values()) and all(ne.values()), (nc, ne)
dump = lambda n, d: open(f'dados/{n}.json', 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
dump('cursos', {'categorias': {k: {'nome': v[0]} for k, v in CATS.items()}, 'cursos': cursos}); dump('exercicios', ex)

ACESS = open('ferramentas/_acess.txt', encoding='utf8').read().strip()
def pagina(cam, titulo, desc, corpo, inicio, corpo_cls='', indexar=True):
    p = '../' if cam else './'
    menu = ''.join(f'<a href="{p}{h}/"{" class=ativo aria-current=page" if cam == h + "/" else ""}>{t}</a>' for h, t in (('cursos', 'CATÁLOGO'), ('exercicios', 'EXERCÍCIOS')))
    og = ''.join(f'<meta property="og:{k}" content="{e(v)}">\n' for k, v in [('type', 'website'), ('site_name', NOME), ('locale', 'pt_BR'), ('title', titulo), ('description', desc), ('url', SITE + cam), ('image', SITE + 'og-cursos-1.jpg'), ('image:secure_url', SITE + 'og-cursos-1.jpg'), ('image:type', 'image/jpeg'), ('image:width', '1200'), ('image:height', '630'), ('image:alt', 'Cursos grátis, separados por categoria')])
    s = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
{ACESS}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
{'<meta name="robots" content="noindex">' if TESTE or not indexar else ''}
<link rel="canonical" href="{SITE + cam}">
<link rel="manifest" href="{p}manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="{p}icones/favicon-32.png">
<link rel="apple-touch-icon" href="{p}icones/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{NOME}">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>{e(titulo)}</title>
<meta name="description" content="{e(desc)}">
{og}<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="{p}estilo.css?v={V}">
</head>
<body{corpo_cls}>
<a class="pular-conteudo" href="#conteudo">Pular para o conteúdo</a>
<header>
  <a class="logo" href="{p}"><img src="{p}logo.svg" alt="" width="40" height="40">{NOME}</a>
  <nav aria-label="Menu">{menu}</nav>
  <div id="login"></div>
</header>
{corpo}
<footer><a class="hub" href="#" data-contato>Contato</a> <a class="hub" href="{p}privacidade.html">Privacidade</a> <a class="hub" href="https://estudaevai.com.br/">Mais sites</a><p class="direitos">© {date.today().year} {NOME}. Todos os direitos reservados.</p><span id="versao"></span></footer>
<script src="{p}app.js?v={V}"></script>
{f'<script src="{p}contato.js?v={V}" data-api="{API}" data-site="cursos" data-fundo="#0e0e0e" data-texto="#fff" data-cor="#fff" data-cor-texto="#000"></script>' if API else ''}
<script>{inicio}</script>
</body>
</html>
'''
    arq = cam + 'index.html' if not cam.endswith('.html') else cam
    if '/' in arq: os.makedirs(os.path.dirname(arq), exist_ok=True)
    open(arq, 'w', encoding='utf8').write(re.sub(r'\n{2,}', '\n', s))

tot, totx = len(cursos), len(ex)
plural = lambda n, s: f'{n} {s}' + ('' if n == 1 else 's')
folhas = ''.join(f'''
    <a class="folha" href="{k}/"><span class="folha-nome">{e(v[0])}</span><span class="folha-bolas" aria-hidden="true">{''.join('<i class="b"></i>' if j == i % 4 else '<i></i>' for j in range(4))}</span><span class="folha-info">{plural(nc[k], 'curso')} e {plural(ne[k], 'exercício')}</span></a>''' for i, (k, v) in enumerate(CATS.items()))
pagina('', f'{NOME}: cursos grátis por categoria', f'{tot} cursos grátis de escolas conhecidas, separados por categoria, e exercícios com gabarito e explicação na hora.', f'''<section class="h-topo" id="conteudo" tabindex="-1">
  <h1 class="sr">Qual curso você faz hoje?</h1>
  <div class="vitrine" aria-hidden="true">
    <div class="v-linha"><a class="pilula" href="idiomas/" tabindex="-1">IDIOMAS</a><span class="fio"></span><span class="v-txt cheia">QUAL</span></div>
    <div class="v-linha dir"><span class="v-txt contorno">CURSO</span><span class="fio"></span><a class="pilula" href="informatica/" tabindex="-1">INFORMÁTICA</a></div>
    <div class="v-linha"><a class="pilula" href="saude/" tabindex="-1">SAÚDE</a><span class="fio"></span><span class="v-txt inclinada">HOJE?</span></div>
  </div>
  <div class="h-texto">
    <p class="h-sub">Cursos grátis de escolas conhecidas, separados por categoria. Escolha um, abra na página da escola e treine aqui com exercícios que mostram a certa na hora.</p>
    <div class="h-acoes"><a class="h-btn" href="cursos/">Ver os cursos</a><a class="h-btn sec" href="exercicios/">Fazer exercícios</a></div>
    <form class="busca-home" id="h-busca" role="search"><input name="q" type="search" autocomplete="off" aria-label="Buscar curso" placeholder="O que você quer aprender?"><button>Buscar</button></form>
  </div>
  <div class="cartao">
    <div class="cartao-cab"><span class="pilula mini">Teste rápido</span><span class="fio"></span></div>
    <div id="h-questao" class="cartao-corpo"><p class="muted">Separando uma questão…</p></div>
  </div>
</section>
<main class="h-main">
  <section class="folhas" aria-label="Categorias"><h2>Escolha a categoria</h2>{folhas}
  </section>
  <section class="passos" aria-label="Como funciona"><h2>Como funciona</h2><ol>
    <li><b>Escolha o curso</b><span>Veja a duração, o prazo e a escola antes de abrir.</span></li>
    <li><b>Faça na escola</b><span>A inscrição, as aulas e o certificado são no site da própria escola.</span></li>
    <li><b>Treine aqui</b><span>Responda os exercícios da categoria. A resposta e a explicação aparecem na hora.</span></li>
  </ol></section>
  <section class="app-faixa"><img src="icones/icone-192.png" alt="" width="64" height="64"><div><h2>Leve no bolso</h2><p>Instale no celular, no tablet ou no computador. Abre com um toque, em tela cheia.</p></div><button class="h-btn" data-instalar hidden>Instalar app</button></section>
</main>''', 'CS.iniciaHome();', ' class="home"')
NOTA_C = '<p class="nota">Os cursos são das escolas indicadas em cada cartão. Este site não tem vínculo com elas: confira horas, vagas, prazo e certificado na página do curso.</p>'
NOTA_E = '<p class="nota">Exercícios escritos para este site, para treinar o assunto. Não são as provas dos cursos.</p>'
pagina('cursos/', f'Todos os cursos | {NOME}', f'Busque entre {tot} cursos grátis por assunto, categoria, escola e duração.', f'<main id="conteudo" tabindex="-1" class="larga">\n<h1>Cursos</h1>\n<p class="lead">Todos grátis, pela internet. Busque pelo assunto ou use os filtros.</p>\n<div id="lista-cursos"><p class="muted">Carregando os cursos…</p></div>\n{NOTA_C}\n</main>', "CS.iniciaCursos('');")
pagina('exercicios/', f'Exercícios com gabarito | {NOME}', f'{totx} exercícios com gabarito e explicação na hora, em 12 categorias.', f'<main id="conteudo" tabindex="-1">\n<h1>Exercícios</h1>\n<p class="lead">Escolha a categoria ou faça todas misturadas. A certa e a explicação aparecem assim que você responde.</p>\n<div id="exercicios"><p class="muted">Carregando os exercícios…</p></div>\n{NOTA_E}\n</main>', "CS.iniciaExercicios('');")
for k, (n, d) in CATS.items():
    pagina(k + '/', f'{n}: cursos grátis | {NOME}', f'{d} {plural(nc[k], "curso")} grátis e {plural(ne[k], "exercício")} com gabarito.', f'''<main id="conteudo" tabindex="-1" class="larga">
<h1>{e(n)}</h1>
<p class="lead">{e(d)}</p>
<p class="atalhos-uf"><a href="#lista-cursos">{plural(nc[k], 'curso')}</a><a href="#exerc">{plural(ne[k], 'exercício')}</a></p>
<div id="lista-cursos"><p class="muted">Carregando os cursos…</p></div>
{NOTA_C}
<section class="exerc" id="exerc"><h2>Exercícios com gabarito</h2><div id="exercicios"><p class="muted">Carregando os exercícios…</p></div>{NOTA_E}</section>
</main>''', f"CS.iniciaCursos('{k}');CS.iniciaExercicios('{k}');")
pagina('privacidade.html', f'Política de Privacidade | {NOME}', 'Quais dados o site guarda e como apagar.', open('ferramentas/_privacidade.html', encoding='utf8').read(), 'CS.iniciaPagina();')
# privacidade.html fica na raiz: caminhos sem ../
s = open('privacidade.html', encoding='utf8').read().replace('"../', '"./'); open('privacidade.html', 'w', encoding='utf8').write(s)

pags = [''] + ['cursos/', 'exercicios/'] + [k + '/' for k in CATS] + ['privacidade.html']
open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITE + p}</loc><lastmod>{date.today()}</lastmod></url>\n' for p in pags) + '</urlset>\n')
open('robots.txt', 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
json.dump({'name': NOME, 'short_name': NOME, 'description': 'Cursos grátis por categoria e exercícios com gabarito.', 'lang': 'pt-BR', 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'any', 'background_color': '#000000', 'theme_color': '#000000', 'categories': ['education'],
  'icons': [{'src': f'icones/icone-{m}{t}.png', 'sizes': f'{t}x{t}', 'type': 'image/png', 'purpose': u} for m, u in (('', 'any'), ('maskable-', 'maskable')) for t in (192, 512)]}, open('manifest.webmanifest', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
sw = open('ferramentas/_sw.js', encoding='utf8').read().replace('@@V@@', V).replace('@@P@@', json.dumps(['./', 'estilo.css', 'app.js', 'dados/cursos.json', 'dados/exercicios.json', 'manifest.webmanifest', 'fontes/russo-one-latin-400-normal.woff2', 'fontes/archivo-latin-400-normal.woff2', 'icones/icone-192.png'] + pags[1:]))
open('sw.js', 'w', encoding='utf8').write(sw)
open('404.html', 'w', encoding='utf8').write(open('ferramentas/_404.html', encoding='utf8').read().replace('@@RAIZ@@', RAIZ).replace('@@NOME@@', NOME))
print(tot, 'cursos', nc, totx, 'exercícios', 'v' + V)
