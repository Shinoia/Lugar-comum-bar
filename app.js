(function(){
var R=document.documentElement.getAttribute('data-raiz')||'';
function sem(s){return s.toLowerCase().normalize?s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''):s.toLowerCase()}
function abre(){var h=location.hash.slice(1);if(!h)return;var e=document.getElementById(h);if(e&&e.tagName==='DETAILS'){e.open=true;e.scrollIntoView()}}
window.addEventListener('hashchange',abre);abre();
var sair=document.getElementById('sair');
if(sair)sair.addEventListener('click',function(){try{document.body.innerHTML=''}catch(e){}location.replace('https://www.google.com.br/')});
/* busca */
var cx=document.getElementById('q');
if(cx){
 var L=document.getElementById('achados'),D=null,vazio=/^(a|o|as|os|um|uma|de|do|da|dos|das|em|no|na|nos|nas|e|ou|que|meu|minha|meus|minhas|para|pra|com|por|eu|ele|ela|nao|tem|ter|ser|foi|quero|posso|como|se|esta|estou|fui|vou|me|mim|mais)$/;
 /* palavras do povo -> palavras do site */
 var SIN={despejar:'despejo aluguel',expulsar:'despejo aluguel',escala:'jornada hora',folga:'escala descanso',jornada:'escala hora',patrao:'empresa chefe salario',chefe:'chefe empresa',mandaram:'demitido',mandado:'demitido',desempregado:'seguro-desemprego demitido',desempregada:'seguro-desemprego demitido',bater:'violencia medida protetiva',bateu:'violencia bati',agrediu:'violencia medida protetiva',apanhei:'violencia medida protetiva',ameaca:'ameaca medida protetiva',cachorro:'animal cachorro',gato:'animal',barulho:'festa',som:'festa barulho',casar:'uniao',separar:'divorcio separei',separacao:'divorcio',faleceu:'morreu obito heranca',falecimento:'morreu obito',morte:'morreu obito',terreno:'terreno usucapiao',escritura:'escritura usucapiao',aposentar:'aposentadoria inss',aposentado:'aposentadoria inss',perdao:'mei divida',das:'mei',estagiario:'estagio',carteirinha:'autismo',estrangeiro:'imigrante',telemarketing:'ligacao',velho:'idoso',velhinho:'idoso',deficiente:'deficiencia',autista:'autismo deficiencia',autismo:'deficiencia autismo',serasa:'nome negativado',spc:'negativado',carteira:'carteira',habilitacao:'cnh',identidade:'rg identidade',loas:'bpc',gravida:'gravida gravidez',bebe:'maternidade creche',roubaram:'roubaram boletim',golpista:'golpe pix'};
 var RAIZ=[[/^(agre[dg]|agrid|bate|batid|espanc|apanh|surr|soco|tapa|chut|empurr|machuc|enforc|esfaq|facad)/,'agride agressao violencia'],[/^(ameac|persegu|stalk|controla|humilh|xinga|prend[ei]|tranc)/,'ameaca medida violencia'],[/^(estupr|abus|molest|forc)/,'estupro abuso'],[/^(roub|furt|assalt)/,'roubaram boletim'],[/^(demit|mandou|dispens)/,'demitido'],[/^(alug|inquilin)/,'aluguel'],[/^(aposent)/,'aposentadoria inss'],[/^(separ|divorc)/,'divorcio separei'],[/^(golp|clonar|clonad)/,'golpe pix'],[/^(gravid|gestan)/,'gravida gravidez'],[/^(morr|falec)/,'morreu obito']];
 var PERIGO=/\b(agre[dg]\w*|agrid\w*|bate(u|r|ndo)?( em)? (em )?(mim|minha|meu)|me (bate|bateu|batem|batia|bati\w*|soc\w*|chut\w*|espanc\w*|empurr\w*|enforc\w*|ameac\w*|persegu\w*|machuc\w*|xing\w*|humilh\w*|matar|tranc\w*|forc\w*|abus\w*)|apanh\w*|espanc\w*|estupr\w*|abus(o|ou|ada|ado|ando|a)|molest\w*|violencia|ameac\w*|esfaq\w*|enforc\w*)\b/,
  VIDA=/\b(suicid\w*|(quero|vou|queria|vontade de|pensando em|penso em) (morrer|me matar|sumir)|me matar|tirar (a )?minha vida|nao aguento mais|acabar com (a )?(minha vida|tudo))\b/;
 var fala=function(h){var li=document.createElement('li');li.className='urgente';li.innerHTML=h;L.appendChild(li)};
 var fora=function(t){var li=document.createElement('li'),k=document.createElement('a'),s=document.createElement('small');li.className='fora';k.href='https://www.google.com/search?q='+encodeURIComponent(t+' direitos (site:gov.br OR site:jus.br OR site:leg.br OR site:def.br)');k.target='_blank';k.rel='noopener noreferrer';k.textContent='Procurar “'+t+'” na internet';s.textContent='Abre o Google só com sites do governo, da Justiça e da Defensoria. A busca fica no histórico do aparelho.';k.appendChild(s);li.appendChild(k);L.appendChild(li)};
 var VOC=null,perto=function(w){/* erro de digitação: uma letra trocada, a mais ou a menos */
  if(w.length<5)return '';if(!VOC){VOC={};D.forEach(function(d){(d.t+d.k).split(/[^a-z0-9-]+/).forEach(function(z){if(z.length>4)VOC[z]=(VOC[z]||0)+1})})}
  var best='',n=0;for(var z in VOC){if(z===w)return '';var a=z.length,b=w.length;if(Math.abs(a-b)>1||VOC[z]<=n)continue;var i=0;while(i<a&&i<b&&z[i]===w[i])i++;var x=a,y=b;while(x>i&&y>i&&z[x-1]===w[y-1]){x--;y--}if(x-i<=1&&y-i<=1||x-i===2&&y-i===2&&z[i]===w[i+1]&&z[i+1]===w[i]){best=z;n=VOC[z]}}return best};
 var carrega=function(f){if(D)return f();var x=new XMLHttpRequest();x.open('GET',R+'busca.json?v='+document.documentElement.getAttribute('data-v'));x.onload=function(){try{D=JSON.parse(x.responseText);D.forEach(function(d){d.t=' '+sem(d.p+' '+d.g)+' ';d.k=' '+sem(d.x)+' '})}catch(e){D=[]}f()};x.onerror=function(){L.innerHTML='<li><a href="#temas">Sem internet para buscar. Veja os assuntos abaixo.</a></li>'};x.send()};
 var busca=function(){
  var ps=sem(cx.value).split(/[^a-z0-9-]+/).filter(function(w){return w.length>1&&!vazio.test(w)});
  var txt=sem(cx.value).replace(/\s+/g,' ').trim();
  L.innerHTML='';
  if(VIDA.test(txt)){fala('<b>Você não precisa passar por isso em silêncio.</b> Converse agora com alguém: <a href="tel:188">188 (CVV)</a>, de graça, a qualquer hora. Se há risco agora, ligue <a href="tel:192">192</a>.');if(!PERIGO.test(txt))return}
  if(PERIGO.test(txt))fala('<b>Em perigo agora? Ligue <a href="tel:190">190</a>.</b> Mulher: <a href="tel:180">180</a>. Criança, idoso ou pessoa com deficiência: <a href="tel:100">100</a>. São de graça, 24 horas.');
  if(!ps.length)return;
  var r=D.map(function(d){var n=0;ps.forEach(function(w){var mx=0;var ex=SIN[w]||'';RAIZ.forEach(function(q){if(q[0].test(w)&&!(/^bat/.test(w)&&/carro|moto|caminhao|onibus/.test(txt)))ex+=' '+q[1]});var pt=ex?'':perto(w);[w].concat((ex+' '+pt).split(' ')).forEach(function(z,i){if(!z)return;var b=z.length>5?z.slice(0,-1):z,m=i?.8:1;mx=Math.max(mx,d.t.indexOf(' '+b)>=0?4*m:d.k.indexOf(' '+b)>=0?1.5*m:0)});n+=mx});return[n,d]}).filter(function(a){return a[0]>1}).sort(function(a,b){return b[0]-a[0]}).slice(0,7);
  if(!r.length){var nl=document.createElement('li');nl.innerHTML='<a href="#temas">Ainda não temos essa resposta aqui. Veja os assuntos ou procure na internet, logo abaixo.<small>Ver os assuntos</small></a>';L.appendChild(nl)}
  r.forEach(function(a){var li=document.createElement('li'),k=document.createElement('a'),s=document.createElement('small');k.href=R+a[1].u;k.textContent=a[1].p;s.textContent=a[1].g;k.appendChild(s);li.appendChild(k);L.appendChild(li)});
  if(txt.length>3)fora(cx.value.replace(/\s+/g,' ').trim())};
 var tm;cx.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(function(){carrega(busca)},150)});
 document.getElementById('fb').addEventListener('submit',function(e){e.preventDefault();carrega(busca)});
}
/* perguntas dos benefícios */
var fq=document.getElementById('perguntas');
if(fq){
 fq.hidden=false;
 fq.addEventListener('submit',function(e){e.preventDefault();
  var v=function(n){var a=fq.querySelector('[name='+n+']:checked');return a?a.value:''},c=function(n){return !!fq.querySelector('[value='+n+'].m:checked')};
  var id=v('idade'),rd=v('renda'),er=document.getElementById('erro');
  if(!id||!rd){er.hidden=false;er.scrollIntoView();return}er.hidden=true;
  var r=+rd,i=+id,S=[],T=[];/* S = pode ter; renda 1<=218 2<=1/4sm 3<=1/2 4<=1 5<=3 6 acima */
  var a=function(k){if(S.indexOf(k)<0)S.push(k)};
  if(r===1)a('bolsa');
  if((i===4||c('pcd'))&&r<=2)a('bpc');
  if(c('bpcj')){a('luz');if(c('pcd'))a('inclusao')}
  if(r<=3){a('luz');a('agua');a('gas');a('concurso');a('eventual');a('cnh')}
  if(r===4)a('luz2');
  if(c('demit')){a('seguro');a('fgts')}
  if(c('clt')){a('pis');a('fgts');if(c('filho')&&r<=4)a('salfam')}
  if(c('bebe'))a('maternidade');
  if(c('doente'))a('doenca');
  if(c('sequela'))a('acidente');
  if(c('perdeu'))a('morte');
  if(c('preso'))a('reclusao');
  if(c('medio')&&r<=3&&i<=2)a('pedemeia');
  if(c('medio')||r<=3)a('enem');
  if(c('fac')){if(r<=5){a('prouni');a('fies')}}
  if(i===2&&r<=4){a('idjovem')}
  if(i===2&&r<=4||i>=35||i===4||c('medio')||c('fac')||c('pcd'))a('meia');
  if(i===4||i===35){if(r<=5)a('idoso');a('vaga')}
  if(i===4)a('onibus65');
  if(c('pcd')){a('vaga');a('carropcd');if(r<=4)a('passe')}
  if(c('grave'))a('ir');
  if(c('remedio')){a('farmacia');a('caro')}
  if(c('semcasa')&&r<6)a('casa');
  a('farmacia');a('esquecido');
  var n=0,ds=document.querySelectorAll('#lista details');
  for(var j=0;j<ds.length;j++){var ok=S.indexOf(ds[j].id)>=0;ds[j].hidden=!ok;if(ok)n++;ds[j].open=false}
  document.getElementById('tit').textContent=n+' benefícios para você conferir';
  document.getElementById('sub').textContent='Pelas suas respostas, vale a pena ver estes. Quem decide é o órgão que paga, depois de olhar seus documentos.';
  document.getElementById('todos').hidden=false;document.getElementById('tit').scrollIntoView();document.getElementById('tit').focus()});
 document.getElementById('todos').addEventListener('click',function(){var ds=document.querySelectorAll('#lista details');for(var j=0;j<ds.length;j++)ds[j].hidden=false;this.hidden=true;document.getElementById('tit').textContent='Todos os benefícios';document.getElementById('sub').textContent=''});
}
/* estado */
var uf=document.getElementById('uf');
if(uf){var mostra=function(){var ds=document.querySelectorAll('[data-uf]');for(var j=0;j<ds.length;j++)ds[j].hidden=ds[j].getAttribute('data-uf')!==uf.value;try{if(uf.value)localStorage.setItem('td_uf',uf.value)}catch(e){}};
 try{var g=localStorage.getItem('td_uf');if(g)uf.value=g}catch(e){}uf.addEventListener('change',mostra);mostra()}
/* Libras: só carrega quando a pessoa pede */
var lb=document.getElementById('libras');
if(lb)lb.addEventListener('click',function(){lb.disabled=true;var w=document.createElement('div');w.setAttribute('vw','');w.className='enabled';w.innerHTML='<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';document.body.appendChild(w);var s=document.createElement('script');s.src='https://vlibras.gov.br/app/vlibras-plugin.js';s.onload=function(){try{new window.VLibras.Widget('https://vlibras.gov.br/app');if(document.readyState==='complete'&&typeof window.onload==='function')window.onload();lb.textContent='Libras ligado'}catch(e){}};s.onerror=function(){w.remove();lb.disabled=false;lb.textContent='Libras não abriu. Tente de novo'};document.head.appendChild(s)});
})();
