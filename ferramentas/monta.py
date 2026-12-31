"""Monta todas as páginas. Uso: python3 ferramentas/monta.py
Conteúdo: ferramentas/conteudo.py e ferramentas/dados/*.csv"""
import csv,json,os,re,sys,html,unicodedata,shutil
sys.dont_write_bytecode=True
A=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(A);sys.path.insert(0,A)
from conteudo import *
V='0012';PLA='0001';BASE='https://shinoia.github.io/Lugar-comum-bar/';NOME='Tenho Direito?';DATA='31/12/2026'
e=html.escape
def slug(s):return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).strip('-')
def local(s):
    s=s.replace(' (MUDA POR LOCAL o critério de renda)','. O limite de renda para ser atendido muda de um estado para outro')
    s=re.sub(r'\(MUDA POR LOCAL ([^)]*)\)',r'(muda conforme o lugar: \1)',s)
    s=s.replace(' (MUDA POR LOCAL)',' (muda conforme o lugar)').replace('; MUDA POR LOCAL',' (muda conforme o lugar)').replace(', MUDA POR LOCAL',' (muda conforme o lugar)').replace('MUDA POR LOCAL','muda conforme o lugar')
    s=s.replace('CEJUSC do fórum','centro de acordos do fórum (CEJUSC)')
    return s
usou=set()
def le(f):
    o=[]
    for i,x in enumerate(csv.reader(open(f'{A}/dados/{f}.csv',encoding='utf-8-sig'),delimiter=';')):
        if not i:continue
        c=CORR.get((f,i),{})
        if c is None:continue
        d=dict(n=i,g=x[0],s=x[1],q=x[2],r=x[3],c=x[4],p=x[5],d=x[6],o=x[7],a=x[8],l=x[9],u=x[10]);d.update(c)
        c2=dict(CORR2.get(d['q'].strip(),{}));usou.add(d['q'].strip());soma=c2.pop('+','');d.update(c2);d['r']=(d['r']+' '+soma).strip()
        for k in 'rcpdol':d[k]=local(d[k])
        assert 'CONFIRMADO' not in ''.join(map(str,d.values())),d
        d['u']=d['u'].split('?utm')[0].replace('http://','https://')
        d['q']=d['q'].strip();d['id']=slug(d['s']);o.append(d)
    return o
FM,RS=le('familia-moradia'),EXTRA+le('resto');P6=le('parte6')
falta=set(CORR2)-usou-{d['q'] for d in EXTRA};assert not falta,falta
viol=VIOL+[d for d in FM if d['n'] in(38,39,40,10)]
g=lambda n:[d for d in RS+P6 if d['g'].startswith(n)]
T=[ # pasta, título, resumo no início, chamada, itens
('familia','Família','Pensão, guarda, divórcio, herança, adoção','Pensão, guarda, separação, herança e cuidado com quem envelhece.',[d for d in FM if d['g']=='Família' and d['n'] not in(38,39,40)]),
('violencia','Violência em casa','Pedir proteção, denunciar, sair com segurança','Você não tem culpa e não precisa resolver sem ajuda. Vale para mulher, homem, criança e idoso.',viol),
('moradia','Moradia','Aluguel, despejo, usucapião, escritura, condomínio','Para quem aluga, para quem é dono e para quem mora há anos sem papel.',[d for d in FM if d['g']=='Moradia']),
('vizinhos','Vizinhos','Barulho, muro, infiltração, árvore, obra','O que cada lado pode exigir e o que é melhor combinar.',[d for d in FM if d['g']=='Vizinhos']),
('aposentadoria','Aposentadoria e INSS','Idade, pontos, roça, pedido negado, perícia','Quando pedir, como provar e o que fazer se negarem.',g('Aposentado')),
('trabalho','Trabalho','Demissão, férias, hora extra, sem carteira','O que a empresa deve pagar e o prazo para cobrar.',g('Trabalho')),
('dividas-e-compras','Dívidas e compras','Nome sujo, cobrança, golpe do Pix, troca, luz cortada','Dívida, banco, loja, companhia de luz, plano de saúde e viagem.',g('Consumo')+g('Telefone')),
('mei','MEI e autônomo','Dívida, perdão, direitos no INSS','Dívida do MEI, direitos e empregado.',g('MEI')),
('saude','Saúde','SUS, remédio caro, fila, acompanhante','O que pedir no SUS e no hospital.',g('Saúde')),
('mae-e-bebe','Mãe, pai e bebê','Licença, amamentação, parto, consultas','Direitos na gravidez, no parto e na volta ao trabalho.',g('Mãe')),
('autismo','Autismo','Diagnóstico, carteirinha, escola, terapia','Para crianças e adultos.',g('Autismo')),
('escola','Escola','Creche, matrícula, inclusão, bullying','Vaga, transporte, inclusão e respeito na escola.',g('Escola')),
('prioridade','Idoso, deficiência e gestante','Fila, ônibus, vaga e atendimento','Quem passa na frente e quem viaja de graça.',g('Idoso')),
('jovem','Primeiro emprego','Aprendiz, estágio, bolsa','Para quem está começando a trabalhar.',g('Jovem')),
('documentos','Documentos','Certidão, identidade, CPF, título','O que é de graça e onde tirar.',g('Documentos')),
('transito','Trânsito','Multa, batida, venda de carro, CNH','Recorrer, transferir e se defender.',g('Trânsito')),
('policia-e-justica','Polícia e Justiça','Boletim, abordagem, intimação, Defensoria','Como ser ouvido e como se defender sem pagar advogado.',g('Polícia')),
('imigrante','Imigrante no Brasil','SUS, escola, trabalho','O que a lei brasileira garante a quem veio de outro país.',g('Imigrante')),
('luto','Quando alguém morre','Certidão, enterro, pensão, dívidas','O que resolver, com calma, uma coisa de cada vez.',g('Morte')),
('discriminacao','Racismo e discriminação','Denunciar e guardar provas','É crime. Veja como denunciar.',g('Racismo')),
('animais','Animais','Maus-tratos, separação, condomínio, mordida','Direitos e deveres de quem tem animal.',g('Animais')),
]
def pagina(pasta,titulo,desc,corpo,extra=''):
    r='../' if pasta else ''
    url=BASE+(pasta+'/' if pasta else '');t=f'{titulo} — {NOME}' if pasta else f'{NOME} Seus direitos em palavras simples'
    return f'''<!DOCTYPE html>
<html lang="pt-BR" data-raiz="{r}" data-v="{V}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(t)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#ffd23f">
<meta property="og:type" content="website"><meta property="og:site_name" content="{NOME}"><meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{e(t)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}og-imagem.png"><meta property="og:image:secure_url" content="{BASE}og-imagem.png"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{NOME} Seus direitos em palavras simples">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{r}icones/icone.svg" type="image/svg+xml"><link rel="icon" href="{r}icones/icone-192.png" sizes="192x192"><link rel="apple-touch-icon" href="{r}icones/icone-180.png"><link rel="manifest" href="{r}manifest.webmanifest">
<link rel="stylesheet" href="{r}estilo.css?v={V}">
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo"><div class="meio"><a class="marca" href="{r or './'}">{NOME}</a><nav aria-label="Principal"><a href="{r}beneficios/">Benefícios</a><a href="{r}ajuda/">Onde ir</a></nav></div></header>
<main id="conteudo" class="meio">
{corpo}
</main>
<footer><div class="meio">
<p><b>Isto é informação geral, não é consulta de advogado.</b> Cada caso tem detalhes que mudam a resposta. Antes de decidir, fale com a <a href="{r}ajuda/#defensoria">Defensoria Pública</a>, que é de graça.</p>
<p>Site particular, sem ligação com o governo. Não pedimos CPF, não guardamos o que você responde e não cobramos nada. Conferido em {DATA}; as leis e os valores podem mudar.</p>
<nav aria-label="Rodapé"><a href="{r or './'}">Início</a><a href="{r}ajuda/">Telefones úteis</a><a href="{r}violencia/">Violência em casa</a></nav>
<p><button type="button" class="botao claro" id="libras" style="margin-top:16px">Ligar Libras</button></p>
<span class="versao">Si v{V[-3:]} - Pla v{PLA[-3:]}</span>
</div></footer>
{extra}<script src="{r}app.js?v={V}"></script>
</body>
</html>
'''
def grava(p,s):
    p=os.path.join(R,p);os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w',encoding='utf-8').write(s)
ADV={'sim':'Sim. Quem não pode pagar tem a Defensoria.','nao':'Não.','depende':'Depende do caso. A Defensoria orienta de graça.'}
def item(d):
    dl=''.join(f'<dt>{t}</dt><dd>{e(v)}{"" if v.endswith(".") else "."}</dd>' for t,v in(('Vale para',d['c']),('Prazo',d['p']),('O que separar',d['d']),('Onde resolver sem pagar',d['o'])) if v)
    dl+=f'<dt>Precisa de advogado?</dt><dd>{ADV[d["a"]]}</dd><dt>Está na lei</dt><dd><a href="{e(d["u"])}" rel="noopener">{e(d["l"])}</a></dd>'
    return f'<details id="{d["id"]}"><summary>{e(d["q"])}</summary><div class="resp"><p>{e(d["r"])}</p><dl>{dl}</dl></div></details>'
B=[] # busca
for pasta,tit,sub,ch,itens in T:
    ids=[d['id'] for d in itens];assert len(ids)==len(set(ids)) and itens,pasta
    c=f'<h1>{tit}</h1><p>{ch}</p>'
    ex=''
    if pasta=='violencia':
        c+='<div class="perigo"><h2 style="margin-top:0">Está em perigo agora? Ligue 190.</h2><p><a href="tel:190">190 – Polícia</a>. Vale também para quem ouve ou vê a agressão.</p><p><a href="tel:180">180 – Central da Mulher</a>, de graça, 24 horas, todos os dias. Você pode ligar sem dizer o nome. Também atende no <a href="https://wa.me/556196100180" rel="noopener">WhatsApp (61) 9610-0180</a>.</p><p style="margin:0"><a href="tel:100">100 – Direitos Humanos</a>, para violência contra criança, idoso ou pessoa com deficiência.</p></div><p>O botão <b>Sair rápido</b> fecha esta página e abre o Google. Se alguém mexe no seu celular, apague também o histórico.</p>'
        ex='<button type="button" id="sair" class="botao sair">Sair rápido</button>\n'
    if pasta=='moradia':c+='<p>Quer comprar? Veja <a href="../casa-propria/">Casa própria: Minha Casa Minha Vida e ajuda do seu estado</a>.</p>'
    if pasta=='trabalho':c+='<p>Trabalha por aplicativo? As regras estão em discussão no Congresso e no Supremo. Por enquanto, preferimos não dar uma resposta que pode mudar logo.</p>'
    c+='<h2>Toque na sua dúvida</h2>'+''.join(map(item,itens))
    grava(f'{pasta}/index.html',pagina(pasta,tit,f'{sub}. {len(itens)} dúvidas respondidas em palavras simples, com a lei e onde resolver de graça.',c,ex))
    for d in itens:B.append(dict(p=d['q'],g=tit,u=f'{pasta}/#{d["id"]}',x=d['s']+' '+d['r']+' '+d.get('k','')))
# benefícios
def ben(b):
    k,n,o,q,on,dc,at,u,l=b
    u2='../'+u if not u.startswith('http') else u
    dl=''.join(f'<dt>{t}</dt><dd>{e(v)}</dd>' for t,v in(('Quem pode ter',q),('Onde pedir',on),('O que levar',dc)) if v)
    lk='Ver como comprar a casa' if k=='casa' else 'Abrir o site oficial'
    return f'<details id="{k}"><summary>{e(n)}</summary><div class="resp"><p>{e(o)}</p><dl>{dl}<dt>Regra</dt><dd>{e(l)}</dd></dl>'+(f'<p class="cuidado"><b>Cuidado:</b> {e(at)}</p>' if at else '')+f'<p style="margin-top:14px"><a href="{e(u2)}" rel="noopener">{lk}</a></p></div></details>'
def radio(n,ops):return ''.join(f'<label class="op"><input type="radio" name="{n}" value="{v}"><span>{t}</span></label>' for v,t in ops)
CK=[('filho','Tenho filho de até 14 anos'),('bebe','Estou grávida, tive bebê ou adotei há pouco tempo'),('pcd','Alguém da casa tem deficiência ou autismo'),('bpcj','Alguém da casa já recebe BPC'),('clt','Trabalho com carteira assinada'),('demit','Fui demitido sem justa causa nos últimos meses'),('doente','Estou doente ou machucado e não consigo trabalhar'),('sequela','Fiquei com sequela de acidente'),('grave','Sou aposentado ou pensionista e tenho doença grave'),('remedio','Preciso de remédio todo mês'),('medio','Estudo no ensino médio em escola pública'),('fac','Quero fazer faculdade'),('perdeu','Perdi alguém da família que trabalhava ou era aposentado'),('preso','Alguém que sustentava a casa está preso'),('semcasa','Não tenho casa própria')]
c=f'''<h1>Benefícios que você pode ter</h1>
<p>Responda e veja o que vale a pena pedir. Nada do que você marcar sai deste aparelho.</p>
<form id="perguntas" hidden>
<fieldset><legend>Qual é a sua idade?</legend>{radio('idade',[(1,'Até 14 anos'),(2,'De 15 a 29 anos'),(3,'De 30 a 59 anos'),(35,'De 60 a 64 anos'),(4,'65 anos ou mais')])}</fieldset>
<fieldset><legend>Quanto entra por mês, por pessoa da casa?</legend><p>Some o que todos ganham e divida pelo número de pessoas da casa. O salário mínimo de 2027 é R$ 1.743.</p>{radio('renda',[(1,'Até R$ 218'),(2,'De R$ 218 a R$ 435 (até 1/4 do salário mínimo)'),(3,'De R$ 435 a R$ 871 (até meio salário mínimo)'),(4,'De R$ 871 a R$ 1.743 (até um salário mínimo)'),(5,'De um a três salários mínimos'),(6,'Mais de três salários mínimos')])}</fieldset>
<fieldset><legend>O que combina com a sua casa?</legend><p>Marque tudo o que valer.</p>{''.join(f'<label class="op"><input type="checkbox" class="m" value="{v}"><span>{t}</span></label>' for v,t in CK)}</fieldset>
<p id="erro" role="alert" class="aviso" hidden>Marque a idade e a renda para ver o resultado.</p>
<button class="botao">Ver meus benefícios</button>
</form>
<div class="aviso" style="margin-top:40px"><h3>O primeiro passo é o Cadastro Único</h3><p style="margin:0">Ele abre a porta para a maioria dos benefícios. Faça de graça no CRAS da sua cidade, com o documento de todos da casa, e atualize a cada 2 anos ou quando algo mudar. <a href="https://www.gov.br/mds/pt-br/acoes-e-programas/cadastro-unico" rel="noopener">Site oficial do Cadastro Único</a></p></div>
<p><a class="botao claro" href="../estados/">Ver as ajudas do seu estado</a></p>
<h2 id="tit" tabindex="-1">Todos os benefícios</h2><p id="sub"></p>
<div id="lista">{''.join(map(ben,BEN))}</div>
<p style="margin-top:18px"><button type="button" class="botao claro" id="todos" hidden>Ver todos os benefícios</button></p>'''
grava('beneficios/index.html',pagina('beneficios','Benefícios',f'Responda poucas perguntas e veja, entre {len(BEN)} benefícios, quais você pode ter e onde pedir de graça.',c))
for b in BEN:B.append(dict(p=b[1],g='Benefícios',u='beneficios/#'+b[0],x=b[2]+' '+b[3]))
B.append(dict(p='Cadastro Único: como fazer',g='Benefícios',u='beneficios/',x='cadunico cras cadastro unico nis bolsa familia'))
# casa própria
SEL={'sim':'Achamos programa','nao':'','duvida':'Falta confirmar'}
def uf(x):
    s,n,st,pr,tx,q,co,l=x
    return f'<section data-uf="{s}" class="aviso"><h3>{n}: {e(pr)}</h3><p>{e(tx)}</p>'+(f'<p><b>Quem pode:</b> {e(q)}</p>' if q else '')+f'<p><b>Como fazer:</b> {e(co)}</p><p style="margin:0"><a href="{l}" rel="noopener">Abrir o site oficial</a></p></section>'
c=f'''<h1>Casa própria</h1>
<p>Como usar o Minha Casa Minha Vida, o FGTS e a ajuda do seu estado. Muitas vezes dá para somar os três.</p>
<h2>Ajuda do seu estado</h2>
<p><label for="uf"><b>Escolha o estado</b></label><br><select id="uf"><option value="">Escolha aqui</option>{''.join(f'<option value="{x[0]}">{x[1]}</option>' for x in sorted(UF,key=lambda x:slug(x[1])))}</select></p>
{''.join(map(uf,UF))}
<p>Os valores vêm de sites dos governos, lidos em {DATA}. Eles mudam e as inscrições abrem e fecham. Confirme antes de contar com o dinheiro. Pergunte também na prefeitura se há desconto no ITBI, o imposto da compra.</p>
<h2>Minha Casa Minha Vida: qual é a sua faixa?</h2>
<div class="tab"><table><tr><th scope="col">Faixa</th><th scope="col">Renda da família por mês</th><th scope="col">O que ajuda</th></tr>
<tr><td>1</td><td>Até R$ 3.200</td><td>Desconto maior no valor da casa e os menores juros. Há também casas entregues pela prefeitura, quase sem custo.</td></tr>
<tr><td>2</td><td>De R$ 3.200,01 a R$ 5.000</td><td>Desconto menor e juros baixos.</td></tr>
<tr><td>3</td><td>De R$ 5.000,01 a R$ 9.600</td><td>Juros abaixo do mercado, sem desconto. Imóvel de até R$ 400 mil.</td></tr>
<tr><td>4</td><td>De R$ 9.600,01 a R$ 13.000</td><td>Juros menores que os do mercado. Imóvel de até R$ 600 mil.</td></tr></table></div>
<p style="margin-top:14px">Nas faixas 1 e 2, o valor máximo do imóvel depende da cidade. Em 17 de dezembro de 2026 foram aprovados limites maiores (até R$ 290 mil) e juros menores em parte das faixas 3 e 4, para 2027. Os juros novos valem a partir de 4 de janeiro de 2027. <a href="https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/habitacao/programa-minha-casa-minha-vida" rel="noopener">Site oficial do programa</a></p>
<h2>Jeitos de usar o programa</h2>
{''.join(f'<details id="{slug(q)}"><summary>{q}</summary><div class="resp"><p>{r}</p></div></details>' for q,r in CASA)}
<h2>O caminho da compra</h2>
<ol>{''.join(f'<li style="margin-bottom:10px"><b>{a}</b> {b}</li>' for a,b in PASSOS)}</ol>
<div class="aviso"><h3>Golpes mais comuns</h3><p>Ninguém vende vaga no Minha Casa Minha Vida. A inscrição na prefeitura é gratuita.</p><p style="margin:0">Não faça Pix para “garantir” a casa, não pague guia de ITBI para pessoa física e não passe a senha do gov.br ou do banco ao corretor.</p></div>'''
grava('casa-propria/index.html',pagina('casa-propria','Casa própria','Minha Casa Minha Vida, FGTS e a ajuda de cada estado para dar a entrada na primeira casa, em palavras simples.',c))
B.append(dict(p='Minha Casa Minha Vida: qual é a minha faixa?',g='Casa própria',u='casa-propria/',x='mcmv comprar casa propria financiamento caixa primeiro imovel entrada subsidio apartamento'))
B.append(dict(p='Ajuda do estado para dar a entrada na casa',g='Casa própria',u='casa-propria/',x='cheque moradia subsidio estadual entrada primeiro imovel comprar casa '+' '.join(x[1] for x in UF)))
for q,r in CASA:B.append(dict(p=q,g='Casa própria',u='casa-propria/#'+slug(q),x=r))
# programas de cada estado (ferramentas/dados/estados.txt)
AJ=dict(dinheiro='Dinheiro',comida='Comida',gas='Gás',agua='Água',luz='Luz',passagem='Passagem',estudo='Estudo',cnh='Carteira de motorista')
SIT={'A':'Dá para pedir ou usar agora, segundo a página oficial.','S':'Sem inscrição: o próprio governo escolhe quem entra.','E':'Entra quem a assistência social encaminha.','F':'Inscrição fechada quando olhamos.','N':'A página oficial não diz se está aberto agora. Pergunte antes de juntar os papéis.'}
PE=[l.split('|') for l in open(f'{A}/dados/estados.txt',encoding='utf-8').read().strip().split('\n')];NUF={x[0]:x[1] for x in UF};assert {x[0] for x in PE}==set(NUF)
def prog(x):
    s,st,ct,n,da,q,co,l=x
    return f'<div class="aviso"><h3>{AJ[ct]}: {e(n)}</h3><p>{e(da)}</p><p><b>Quem pode:</b> {e(q)}</p><p><b>Como fazer:</b> {e(co)}</p><p><b>Situação:</b> {SIT[st]}</p><p style="margin:0"><a href="{e(l)}" rel="noopener">Abrir a página oficial</a></p></div>'
c=f'''<h1>Ajudas do seu estado</h1>
<p>Dinheiro, comida, gás, passagem, estudo e carteira de motorista pagos pelo governo do estado, além do que vem de Brasília.</p>
<p><label for="uf"><b>Escolha o estado</b></label><br><select id="uf"><option value="">Escolha aqui</option>{''.join(f'<option value="{k}">{v}</option>' for k,v in sorted(NUF.items(),key=lambda x:slug(x[1])))}</select></p>
{''.join(f'<section data-uf="{k}"><h2>{v}</h2>'+''.join(prog(x) for x in PE if x[0]==k)+'<p>Estes são os que achamos em página oficial. Pode haver outros: pergunte no CRAS.</p></section>' for k,v in sorted(NUF.items(),key=lambda x:slug(x[1])))}
<h2>Vale em todos os estados</h2>
<p>Quem tem pouca renda e Cadastro Único tem desconto na conta de água e na de luz. Em regra, entra sozinho. <a href="../beneficios/">Veja todos os benefícios do governo federal</a>.</p>
<div class="aviso"><h3>Cuidado com golpe</h3><p style="margin:0">Nenhum destes programas cobra para inscrever. Não faça Pix, não pague taxa e só use o site oficial.</p></div>
<p>Páginas oficiais lidas em 30/12/2026. Valores, vagas e prazos mudam. Confirme antes de contar com a ajuda.</p>'''
grava('estados/index.html',pagina('estados','Ajudas do seu estado',f'{len(PE)} ajudas dos governos dos 27 estados: dinheiro, comida, gás, passagem, estudo e CNH sem pagar. Quem pode e como pedir.',c))
B.append(dict(p='Ajudas do governo do meu estado',g='Ajudas do estado',u='estados/',x='programa estadual auxilio cartao alimentacao comida vale gas passe livre bolsa estudo cnh social carteira de motorista gratis '+' '.join(NUF.values())))
for k,v in NUF.items():B.append(dict(p=f'Ajudas do governo: {v}',g='Ajudas do estado',u='estados/',x=v+' '+' '.join(f'{x[3]} {AJ[x[2]]}: {x[4]}' for x in PE if x[0]==k)))
# ajuda
c='<h1>Onde ir e para quem ligar</h1><p>As ligações para estes números são gratuitas.</p><h2>Telefones</h2><ul class="fones">'+''.join(f'<li><a href="tel:{n}">{n}</a><span><b>{t}</b><br>{d}</span></li>' for n,t,d in FONES)+'</ul>'
c+='<h2>Quem resolve o quê, sem cobrar</h2><dl class="resp">'+''.join(f'<dt><h3 style="margin-top:14px">{a}</h3></dt><dd>{b}</dd>' for a,b in LUGAR)+'</dl>'
c+='<h2 id="defensoria">Defensoria Pública do seu estado</h2><p>São advogados pagos pelo estado para atender quem não pode pagar. Leve documento, comprovante de endereço, comprovante de renda e os papéis do caso.</p><div class="tab"><table><tr><th scope="col">Estado</th><th scope="col">Telefone</th><th scope="col">Site</th></tr>'
for x in list(csv.reader(open('/dev/null')))+list(csv.reader(open(f'{A}/dados/defensorias.csv',encoding='utf-8-sig'),delimiter=';'))[1:]:
    tl='Veja no site' if 'CONFIRMADO' in x[2] else x[2]
    c+=f'<tr><td>{e(re.sub(r" [(]..[)]","",x[0]))}</td><td>{e(tl)}<br><small>{e(x[3])}</small></td><td><a href="{e(x[1])}" rel="noopener">Abrir</a></td></tr>'
c+='</table></div>'
grava('ajuda/index.html',pagina('ajuda','Onde ir e para quem ligar','Telefones úteis e a Defensoria Pública de cada estado, para resolver seu problema de graça.',c))
B.append(dict(p='Telefones úteis: 190, 180, 100, 192, 135',g='Onde ir',u='ajuda/',x='policia samu bombeiros inss disque denuncia telefone emergencia'))
B.append(dict(p='Defensoria Pública do meu estado',g='Onde ir',u='ajuda/#defensoria',x='advogado de graca gratuito defensor '+' '.join(x[1] for x in UF)))
# início
tot=sum(len(t[4]) for t in T)
c=f'''<section class="senha"><h1>O que está acontecendo com você?</h1>
<p>Escreva do seu jeito e veja o que a lei diz, em palavras simples, e onde resolver sem pagar.</p>
<form class="busca" id="fb" role="search"><label for="q">Sua dúvida</label><input id="q" type="search" autocomplete="off" placeholder="meu vizinho faz barulho" enterkeyhint="search"><ul id="achados" aria-live="polite"></ul></form>
</section>
<p><a class="botao" href="beneficios/">Ver quais benefícios posso ter</a></p>
<p>Bolsa Família, BPC, conta de luz mais barata, remédio de graça e outros {len(BEN)-4}. São poucas perguntas, sem CPF.</p>
<h2 id="temas">Escolha o assunto</h2>
<ul class="temas"><li><a href="casa-propria/"><b>Casa própria</b><span>Minha Casa Minha Vida e a ajuda do seu estado</span></a></li><li><a href="estados/"><b>Ajudas do seu estado</b><span>Dinheiro, comida, gás, passagem, estudo e CNH</span></a></li>{''.join(f'<li><a href="{t[0]}/"><b>{t[1]}</b><span>{t[2]}</span></a></li>' for t in T)}</ul>
<div class="perigo" style="margin-top:44px"><h2 style="margin-top:0">Perigo agora? Ligue 190.</h2><p style="margin:0">Violência contra a mulher: <a href="tel:180">180</a>. Contra criança, idoso ou pessoa com deficiência: <a href="tel:100">100</a>. Precisa conversar? O <a href="tel:188">188</a> atende a qualquer hora. <a href="violencia/">Como pedir proteção</a></p></div>'''
grava('index.html',pagina('','Início',f'{tot} dúvidas do dia a dia e {len(BEN)} benefícios em palavras simples: família, moradia, vizinhos, trabalho, dívidas e casa própria. Grátis e sem CPF.',c))
nf=pagina('','Página não encontrada','Página não encontrada','<h1>Esta página não existe</h1><p>O endereço pode ter mudado. Comece pelo início e escreva sua dúvida.</p><p><a class="botao" href="./">Ir para o início</a></p>').replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="/Lugar-comum-bar/"><meta name="robots" content="noindex">').replace(f'<title>{NOME} Seus direitos em palavras simples',f'<title>Página não encontrada — {NOME}').replace('href="#conteudo"','href="/Lugar-comum-bar/404.html#conteudo"')
grava('404.html',nf)
grava('busca.json',json.dumps(B,ensure_ascii=False,separators=(',',':')))
pg=['']+[p+'/' for p in ['beneficios','estados','casa-propria','ajuda']+[t[0] for t in T]]
grava('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{BASE}{p}</loc><lastmod>2026-12-30</lastmod></url>' for p in pg)+'</urlset>\n')
grava('robots.txt',f'User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n')
grava('manifest.webmanifest',json.dumps(dict(name=NOME,short_name=NOME,description='Seus direitos em palavras simples',lang='pt-BR',start_url='./',display='standalone',background_color='#eef2fb',theme_color='#ffd23f',icons=[dict(src=f'icones/icone-{n}.png',sizes=f'{n}x{n}',type='image/png',purpose='any') for n in(192,512)]+[dict(src='icones/icone-512.png',sizes='512x512',type='image/png',purpose='maskable')]),ensure_ascii=False))
print(tot,'dúvidas',len(BEN),'benefícios',len(B),'na busca',len(pg),'páginas')
