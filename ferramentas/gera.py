#!/usr/bin/env python3
"""Monta o site: dados/*.json, páginas, sitemap, logo, ícones e cartão.
Uso: python3 ferramentas/gera.py   (na pasta do repositório)
Curso novo: um arquivo em ferramentas/aulas/ (o nome dele vira o endereço). Exercício novo: ferramentas/exercicios.txt. Depois, rode de novo."""
import json, re, hashlib, os, sys, html
from datetime import date
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
NOME = 'BoraCurso'
SITE = 'https://shinoia.github.io/Lugar-comum-bar/'
RAIZ = '/Lugar-comum-bar/'            # vira '/' com domínio próprio
TESTE = True                          # área de testes: não aparece no Google
API = re.search(r"const API_URL = '(.*?)'", open('app.js', encoding='utf8').read()).group(1)
V = re.search(r"const VERSAO_SITE = '(\d+)'", open('app.js', encoding='utf8').read()).group(1)
CATS = {
 'informatica': ('Informática e Tecnologia', 'Planilha, internet, programação e inteligência artificial.'),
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
ide = lambda t: hashlib.sha1(t.encode()).hexdigest()[:8]
e = html.escape

def questao(l, cat, onde):
    p = l.split('|'); assert len(p) == 6 and len(set(p[1:5])) == 4, (onde, l)
    return {'id': ide(p[0]), 'cat': cat, 'p': p[0], 'o': p[1:5], 'e': p[5]}
def bloco(tipo, ls):
    if tipo == '|':
        cel = lambda l, t: '<tr>' + ''.join(f'<{t}>{e(c)}</{t}>' for c in l.strip('|').split('|')) + '</tr>'
        return f'<div class="rola"><table><thead>{cel(ls[0], "th")}</thead><tbody>{"".join(cel(l, "td") for l in ls[1:])}</tbody></table></div>'
    if tipo == '*': return '<ul>' + ''.join(f'<li>{e(l[2:])}</li>' for l in ls) + '</ul>'
    if tipo == '>': return ''.join('<p class="exemplo">' + re.sub(r'^([^:"]{3,25}:)', r'<b>\1</b>', e(l[2:], quote=False)) + '</p>' for l in ls)
    return ''.join(f'<p>{e(l)}</p>' for l in ls)
# aula: "# título|categoria|sobre", "== aula", texto, "* item", "|tabela|", "> exemplo", "? pergunta|certa|errada|errada|errada|explicação"
cursos = []
for arq in sorted(os.listdir('ferramentas/aulas')):
    c, tipo, junta = None, None, []
    def fecha():
        global junta
        if junta: c['aulas'][-1]['html'] += bloco(tipo, junta) + '\n'
        junta = []
    for l in open('ferramentas/aulas/' + arq, encoding='utf8'):
        l = l.strip()
        if not l: continue
        if l[0] == '#': n, k, d = l[2:].split('|'); assert k in CATS, arq; c = {'slug': arq[:-4], 'nome': n, 'cat': k, 'sobre': d, 'aulas': []}; continue
        if l[:2] == '==': fecha(); c['aulas'].append({'t': l[3:], 'html': '', 'q': []}); continue
        if l[0] == '?': fecha(); q = questao(l[2:], c['cat'], arq); q['id'] = ide(q['p'] + '|' + q['o'][0]); c['aulas'][-1]['q'].append(q); continue  # a mesma pergunta pode voltar com outras frases
        t = l[0] if l[0] in '|*>' else ''
        if t != tipo: fecha()
        tipo = t; junta.append(l)
    assert all(a['q'] and a['html'] for a in c['aulas']) and c['slug'] not in CATS, arq
    cursos.append(c)
ex, cat = [], None
for n, l in enumerate(open('ferramentas/exercicios.txt', encoding='utf8'), 1):
    l = l.strip()
    if not l or l[0] == '#': continue
    if l[0] == '@': cat = l[1:]; assert cat in CATS; continue
    ex.append(questao(l, cat, n))
todas = ex + [q for c in cursos for a in c['aulas'] for q in a['q']]
assert len({q['id'] for q in todas}) == len(todas), 'pergunta repetida'
nc = {k: sum(c['cat'] == k for c in cursos) for k in CATS}; ne = {k: sum(q['cat'] == k for q in ex) for k in CATS}
assert all(ne.values()), ne
dump = lambda n, d: open(f'dados/{n}.json', 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
dump('cursos', {'categorias': {k: {'nome': v[0], 'sobre': v[1]} for k, v in CATS.items()}, 'cursos': [{**c, 'aulas': [{'t': a['t'], 'q': a['q']} for a in c['aulas']]} for c in cursos]}); dump('exercicios', ex)

ACESS = open('ferramentas/_acess.txt', encoding='utf8').read().strip()
def pagina(cam, titulo, desc, corpo, inicio, corpo_cls='', indexar=True):
    p = '../' if cam else './'
    menu = ''.join(f'<a href="{p}{h}/"{" class=ativo aria-current=page" if cam == h + "/" else ""}>{t}</a>' for h, t in (('cursos', 'Todos os cursos'), ('exercicios', 'Exercícios')))
    if cam[:-1] in CATS: menu += f'<a href="./" class="ativo aqui" aria-current="page">{e(CATS[cam[:-1]][0])}</a>'
    og = ''.join(f'<meta property="og:{k}" content="{e(v)}">\n' for k, v in [('type', 'website'), ('site_name', NOME), ('locale', 'pt_BR'), ('title', titulo), ('description', desc), ('url', SITE + cam), ('image', SITE + 'og-boracurso-1.jpg'), ('image:secure_url', SITE + 'og-boracurso-1.jpg'), ('image:type', 'image/jpeg'), ('image:width', '1200'), ('image:height', '630'), ('image:alt', 'BoraCurso: cursos grátis')])
    s = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
{ACESS}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0a3a2f">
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
  <a class="logo" href="{p}">{NOME}</a>
  <nav aria-label="Menu">{menu}</nav>
  <div id="login"></div>
</header>
{corpo}
<footer><a class="hub" href="#" data-contato>Contato</a> <a class="hub" href="{p}privacidade.html">Privacidade</a> <a class="hub" href="https://estudaevai.com.br/">Mais sites</a><p class="direitos">© {date.today().year} {NOME}. Todos os direitos reservados.</p><span id="versao"></span></footer>
<script src="{p}app.js?v={V}"></script>
{f'<script src="{p}contato.js?v={V}" data-api="{API}" data-site="boracurso" data-fundo="#fff" data-texto="#0d1f19" data-cor="#0a3a2f" data-cor-texto="#fff"></script>' if API else ''}
<script>{inicio}</script>
</body>
</html>
'''
    arq = cam + 'index.html' if not cam.endswith('.html') else cam
    if '/' in arq: os.makedirs(os.path.dirname(arq), exist_ok=True)
    open(arq, 'w', encoding='utf8').write(re.sub(r'\n{2,}', '\n', s))

tot, totx = len(cursos), len(ex)
plural = lambda n, s: f'{n} {s}' + ('' if n == 1 else 's')
naula = sum(len(c['aulas']) for c in cursos)
indice = ''.join(f'\n    <li><a href="{k}/"><b>{e(v[0])}<small>{e(v[1])}</small></b><span>{plural(nc[k], "curso") if nc[k] else plural(ne[k], "exercício")}</span></a></li>' for k, v in CATS.items())
LISTA = '<div id="lista-cursos"><p class="muted">Carregando os cursos…</p></div>'
pagina('', f'{NOME}: cursos grátis com gabarito', 'Leia a aula, responda e veja na hora se acertou. Cursos grátis, feitos aqui mesmo no site.', f'''<main id="conteudo" tabindex="-1">
<section class="abre">
  <h1>Cursos grátis. <span>Com gabarito.</span></h1>
  <p>Leia a aula, responda e veja na hora se acertou. Tudo aqui no site, sem pagar nada.</p>
  <a class="botao" href="#comece">Escolher um curso</a>
</section>
<section class="indice" id="comece"><h2>Comece por um destes</h2>
  {LISTA}
</section>
<section class="indice" id="categorias"><h2>Todas as categorias</h2>
  <ul>{indice}
  </ul>
</section>
<section class="treino">
  <div><h2>Teste o que você já sabe</h2><p>A certa e a explicação aparecem assim que você responde.</p><a class="botao" href="exercicios/">Fazer todos os exercícios</a></div>
  <div id="h-questao" class="questao"><p class="muted">Separando uma questão…</p></div>
</section>
<section class="como"><h2>Como funciona</h2>
  <ol class="passos">
    <li>Escolha o curso e leia a primeira aula. Não precisa de conta.</li>
    <li>Responda às perguntas no fim da aula. O gabarito vem com a explicação.</li>
    <li>Pare quando quiser. O site lembra, neste aparelho, em qual aula você ficou.</li></ol>
  <div class="app-faixa"><p>Instale no celular ou no computador e abra com um toque.</p><button data-instalar hidden>Instalar app</button></div>
</section>
</main>''', 'CS.iniciaHome();')
FOLHA = lambda m, h1, corpo, volta='', dados='': f'<main id="conteudo" tabindex="-1">\n<div class="capa">{volta}<h1>{h1}</h1>{dados}</div>\n<div class="miolo">\n{corpo}\n</div>\n</main>'
NOTA_E = '<p class="nota">Exercícios escritos para este site, para treinar o assunto.</p>'
pagina('cursos/', f'Todos os cursos | {NOME}', f'{plural(len(cursos), "curso")} grátis, com aula, exercício e gabarito no próprio site.', FOLHA('todas', 'Todos os cursos', f'<p class="lead">Aula, exercício e gabarito aqui no site. Sem pagar e sem criar conta.</p>\n{LISTA}'), "CS.iniciaCursos('');")
pagina('exercicios/', f'Exercícios com gabarito | {NOME}', f'{totx} exercícios com gabarito e explicação na hora, em 12 categorias.', FOLHA('todas', 'Exercícios', f'<p class="lead">Escolha a categoria ou faça todas misturadas. A certa e a explicação aparecem assim que você responde.</p>\n<div id="exercicios"><p class="muted">Carregando os exercícios…</p></div>\n{NOTA_E}'), "CS.iniciaExercicios('');")
for k, (n, d) in CATS.items():
    tem = nc[k] > 0; dado = f'<a href="#exerc">{plural(ne[k], "exercício")}</a>'
    pagina(k + '/', f'{n}: {"cursos grátis" if tem else "exercícios com gabarito"} | {NOME}', f'{d} {plural(nc[k], "curso") + " grátis e " if tem else ""}{plural(ne[k], "exercício")} com gabarito.', FOLHA(k, e(n), f'''<p class="lead">{e(d)}</p>
{LISTA if tem else '<p class="aviso">O primeiro curso desta categoria ainda está sendo escrito. Enquanto isso, treine com os exercícios.</p>'}
<section id="exerc"><h2>Exercícios com gabarito</h2><div id="exercicios"><p class="muted">Carregando os exercícios…</p></div>{NOTA_E}</section>''', '<a class="volta" href="../#categorias">Todas as categorias</a>', f'<p class="dados">{plural(nc[k], "curso") + " e " if tem else ""}{dado}</p>'), (f"CS.iniciaCursos('{k}');" if tem else '') + f"CS.iniciaExercicios('{k}');")
for c in cursos:
    au = c['aulas']
    menu_a = ''.join(f'<li><a href="#aula-{i}">{e(a["t"])}<span class="feita" hidden> ✔<span class="sr"> feita</span></span></a></li>' for i, a in enumerate(au, 1))
    corpo = ''.join(f'<article class="aula" id="aula-{i}"><p class="tag">Aula {i} de {len(au)}</p><h2 tabindex="-1">{e(a["t"])}</h2>\n{a["html"]}<h3>Agora é com você</h3><div class="questao"><p class="muted">Carregando as perguntas…</p></div></article>\n' for i, a in enumerate(au, 1))
    pagina(c['slug'] + '/', f'{c["nome"]}: curso grátis | {NOME}', f'{c["sobre"]} {len(au)} aulas com exercícios e gabarito.', FOLHA('', e(c['nome']), f'<div class="curso-corpo"><nav class="aulas" aria-label="Aulas do curso"><ol>{menu_a}</ol></nav><div>{corpo}</div></div>', f'<a class="volta" href="../{c["cat"]}/">{e(CATS[c["cat"]][0])}</a>', f'<p class="dados">{e(c["sobre"])} <span id="c-prog"></span></p>'), f"CS.iniciaCurso('{c['slug']}');")
pagina('privacidade.html', f'Política de Privacidade | {NOME}', 'Quais dados o site guarda e como apagar.', open('ferramentas/_privacidade.html', encoding='utf8').read(), 'CS.iniciaPagina();')
# privacidade.html fica na raiz: caminhos sem ../
s = open('privacidade.html', encoding='utf8').read().replace('"../', '"./'); open('privacidade.html', 'w', encoding='utf8').write(s)

pagina('404.html', f'Página não encontrada | {NOME}', 'Este endereço não existe.', FOLHA('', 'Esta página não existe', '<p class="lead">O endereço pode ter mudado ou foi digitado errado.</p>\n<p class="dois"><a class="botao" href="../">Voltar ao início</a> <a class="botao sec" href="../cursos/">Ver os cursos</a></p>'), 'CS.iniciaPagina();', indexar=False)
# a 404 abre em qualquer endereço errado: caminhos completos
s = open('404.html', encoding='utf8').read().replace('"../', '"' + RAIZ); s = re.sub(r'<link rel="canonical".*?>\n', '', s); open('404.html', 'w', encoding='utf8').write(s)

pags = [''] + ['cursos/', 'exercicios/'] + [k + '/' for k in CATS] + [c['slug'] + '/' for c in cursos] + ['privacidade.html']
open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITE + p}</loc><lastmod>{date.today()}</lastmod></url>\n' for p in pags) + '</urlset>\n')
open('robots.txt', 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
json.dump({'name': NOME, 'short_name': NOME, 'description': 'Cursos grátis por categoria e exercícios com gabarito.', 'lang': 'pt-BR', 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'any', 'background_color': '#0a3a2f', 'theme_color': '#0a3a2f', 'categories': ['education'],
  'icons': [{'src': f'icones/icone-{m}{t}.png', 'sizes': f'{t}x{t}', 'type': 'image/png', 'purpose': u} for m, u in (('', 'any'), ('maskable-', 'maskable')) for t in (192, 512)]}, open('manifest.webmanifest', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
sw = open('ferramentas/_sw.js', encoding='utf8').read().replace('@@V@@', V).replace('@@P@@', json.dumps(['./', 'estilo.css', 'app.js', 'dados/cursos.json', 'dados/exercicios.json', 'manifest.webmanifest', 'fontes/krona-one-latin-400-normal.woff2', 'fontes/noto-sans-latin-wght-normal.woff2', 'icones/icone-192.png'] + pags[1:]))
open('sw.js', 'w', encoding='utf8').write(sw)
print(tot, 'cursos', naula, 'aulas', totx, 'exercícios', 'v' + V)
