/* BoraCurso — app.js
   Site: GitHub Pages | Cursos e exercícios: pasta dados/ | Login e placar: Apps Script + planilha.
   Login, acessibilidade e instalação vieram do Bateu Gabarito. */
'use strict';

// ====== CONFIGURAÇÃO ======
const API_URL = ''; // endereço /exec do Apps Script; vazio = login e contato ficam escondidos
const VERSAO_SITE = '0008';
const VERSAO_PLANILHA_PADRAO = '0001';
const ESPERA_AUTO = 2600; // ms até ir para a próxima depois de acertar
const POR_VEZ = 24; // cursos mostrados por vez

const BASE = new URL('.', document.currentScript.src).href;
const ESTADOS = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal',
  ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará',
  PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul',
  RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };

// ====== UTILIDADES ======
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const url = (p) => (/^https?:/.test(p) ? p : BASE + p);
const ls = {
  get(k, d) { try { const v = localStorage.getItem('cs_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cs_' + k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } },
  del(k) { try { localStorage.removeItem('cs_' + k); } catch (e) { /* idem */ } },
};

function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
// ====== MÁSCARAS (cadastro) ======
const soDigitos = (v) => String(v || '').replace(/\D/g, '');
function fmtTel(v) { // (xx)xxx.xxx.xxx
  const d = soDigitos(v).slice(0, 11);
  let o = '';
  if (d.length) o = '(' + d.slice(0, 2);
  if (d.length >= 2) o += ')';
  if (d.length > 2) o += d.slice(2, 5);
  if (d.length > 5) o += '.' + d.slice(5, 8);
  if (d.length > 8) o += '.' + d.slice(8, 11);
  return o;
}
/** Aplica a máscara enquanto digita: letras não entram. */
function mascara(input, fmt) {
  if (!input) return;
  input.addEventListener('input', () => { input.value = fmt(input.value); });
  input.addEventListener('keypress', (ev) => { if (ev.key.length === 1 && !/\d/.test(ev.key)) ev.preventDefault(); });
}

// ====== API (planilha) ======
async function api(dados) {
  if (!API_URL) return { ok: false, erro: 'As contas ainda não foram ligadas.' };
  try {
    const r = await fetch(API_URL, { method: 'POST', body: JSON.stringify(dados) });
    const j = await r.json();
    if (j.versaoPlanilha) { ls.set('versaoPlanilha', j.versaoPlanilha); rodape(); }
    return j;
  } catch (e) { return { ok: false, erro: 'Sem conexão com a planilha. Tente de novo.' }; }
}

const sessao = {
  get() { return ls.get('sessao', null); },
  set(s) { ls.set('sessao', s); },
  quem() { const s = this.get(); return s ? s.nick : 'anon'; },
  admin() { const s = this.get(); return !!(s && (s.perfil === 'ADMIN' || s.perfil === 'SUPREME')); },
  sair() { ls.del('sessao'); ls.del('remoto'); },
};

function rodape() {
  const el = $('#versao');
  if (el) el.textContent = `Si v${VERSAO_SITE.slice(-3)} - Pla v${String(ls.get('versaoPlanilha', VERSAO_PLANILHA_PADRAO)).slice(-3)}`;
}

// ====== ACESSIBILIDADE (mesmo painel do Nobusão) ======
const ACESS = ['dalt', 'bv', 'contraste', 'disl', 'mov', 'ler', 'voz', 'alvos', 'tempo', 'libras'];
const acessOn = (k) => document.documentElement.hasAttribute('data-' + k);
function setAcess(k, v) {
  try { localStorage.setItem('cs_a_' + k, v ? '1' : '0'); } catch (e) { /* sem armazenamento */ }
  if (v) document.documentElement.setAttribute('data-' + k, ''); else document.documentElement.removeAttribute('data-' + k);
  if (k === 'libras') { if (v) ligaLibras(); else desligaLibras(); }
  if (k === 'voz') botoesFala();
}
function setFonte(v) {
  try { localStorage.setItem('cs_a_fonte', v); } catch (e) { /* idem */ }
  if (v && v !== '1') document.documentElement.setAttribute('data-fonte', v); else document.documentElement.removeAttribute('data-fonte');
  document.querySelectorAll('[data-fonte-b]').forEach((b) => { const on = b.dataset.fonteB === (v || '1'); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
}

function fala(texto) {
  if (!('speechSynthesis' in window) || !texto) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(texto).replace(/\s+/g, ' ').slice(0, 3000));
  u.lang = 'pt-BR'; u.rate = 0.95;
  const voz = speechSynthesis.getVoices().find((v) => /^pt(-|_)BR/i.test(v.lang)) || speechSynthesis.getVoices().find((v) => /^pt/i.test(v.lang));
  if (voz) u.voice = voz;
  speechSynthesis.speak(u);
}

// "Ler a questão": botão 🔊 em cada questão
function botoesFala() {
  document.querySelectorAll('.questao .cab, .cartao-corpo .cab').forEach((cab) => {
    let b = cab.querySelector('.falar');
    if (!acessOn('voz')) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('button');
    b.type = 'button'; b.className = 'falar'; b.textContent = '🔊 Ouvir';
    b.setAttribute('aria-label', 'Ouvir a questão em voz alta');
    b.onclick = () => {
      const q = cab.parentElement;
      const partes = [q.querySelector('.ctx'), q.querySelector('.intro')].filter(Boolean).map((e) => e.innerText);
      q.querySelectorAll('.alt').forEach((a) => partes.push('Alternativa ' + a.innerText.replace(/\n+/g, '. ')));
      fala(partes.join('. '));
    };
    cab.appendChild(b);
  });
}
new MutationObserver(() => { if (acessOn('voz')) botoesFala(); }).observe(document.documentElement, { childList: true, subtree: true });

// "Ler o que eu tocar"
document.addEventListener('click', (ev) => {
  if (!acessOn('ler')) return;
  const el = ev.target;
  if (!el || el.closest('button,a,input,select,textarea,label,[role=button],.acess')) return;
  const b = el.closest('p,h1,h2,h3,li,small,span,div,b,td');
  const t = b && (b.innerText || '').trim();
  if (t && t.length <= 1500) fala(t);
}, true);

// Libras: VLibras do Governo Federal, carregado só quando a pessoa liga
function ligaLibras() {
  let w = document.querySelector('[vw]');
  if (w) { w.style.display = ''; return; }
  w = document.createElement('div');
  w.setAttribute('vw', ''); w.className = 'enabled';
  w.innerHTML = '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
  document.body.appendChild(w);
  const sc = document.createElement('script');
  sc.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
  sc.onload = () => { try { new window.VLibras.Widget('https://vlibras.gov.br/app'); if (document.readyState === 'complete' && typeof window.onload === 'function') window.onload(); } catch (e) { /* segue */ } };
  sc.onerror = () => { w.remove(); alert('Não foi possível abrir o VLibras agora. Tente mais tarde.'); };
  document.head.appendChild(sc);
}
function desligaLibras() { const w = document.querySelector('[vw]'); if (w) w.style.display = 'none'; }

function acessPainel() {
  const op = (k, ic, t, d) => `<label class="ac-op"><input type="checkbox" data-acess="${k}" ${acessOn(k) ? 'checked' : ''}><span><b>${ic} ${t}</b><small>${d}</small></span></label>`;
  let f = '1'; try { f = localStorage.getItem('cs_a_fonte') || '1'; } catch (e) { /* idem */ }
  const fb = (v, t, px) => `<button type="button" class="ac-fonte ${f === v ? 'sel' : ''}" data-fonte-b="${v}" aria-pressed="${f === v}" style="font-size:${px}px">${t}</button>`;
  let m = $('#modal');
  if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="fundo-modal"></div><div class="caixa acess" role="dialog" aria-modal="true" aria-labelledby="ac-tit">
    <button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2 id="ac-tit">♿ Acessibilidade</h2>
    <p class="muted">Vale para todo o site e para o app. Fica guardado neste aparelho.</p>
    <h3>👁️ Visão</h3>
    <div class="ac-linha"><b>🔠 Tamanho das letras</b><span class="ac-fontes" role="group" aria-label="Tamanho das letras">${fb('1', 'A', 16)}${fb('2', 'A+', 20)}${fb('3', 'A++', 24)}</span></div>
    ${op('bv', '🔍', 'Baixa visão', 'Letras maiores, mais grossas e mais contraste.')}
    ${op('contraste', '🌓', 'Alto contraste', 'Fundo preto com letras brancas e amarelas.')}
    ${op('dalt', '🎨', 'Modo daltônico', 'Azul e laranja no lugar de verde e vermelho, com ✔ e ✖.')}
    ${op('disl', '📖', 'Leitura facilitada (dislexia)', 'Mais espaço entre letras, palavras e linhas.')}
    ${op('mov', '🧘', 'Menos movimento', 'Tira animações e efeitos que mexem na tela.')}
    <h3>👂 Audição</h3>
    ${op('libras', '🤟', 'Tradução em Libras (VLibras)', 'Mostra o botão do VLibras, do Governo Federal, que traduz os textos para Libras.')}
    <p class="muted">O site não usa som: tudo o que importa está escrito na tela.</p>
    <h3>🔊 Leitura em voz alta</h3>
    ${op('voz', '🗣️', 'Ouvir a questão', 'Mostra o botão 🔊 Ouvir em cada questão, que lê o texto e as alternativas.')}
    ${op('ler', '👆', 'Ler o que eu tocar', 'Toque em qualquer texto e ouça. Os botões continuam funcionando normalmente.')}
    <h3>✋ Movimento e coordenação</h3>
    ${op('alvos', '👆', 'Botões maiores', 'Botões e espaços maiores, mais fáceis de tocar.')}
    ${op('tempo', '⏳', 'Mais tempo', 'Depois de acertar, a próxima questão só abre quando você tocar em Próxima.')}
    <h3>⌨️ Teclado e leitor de tela</h3>
    <p class="muted">O site funciona com teclado (Tab, Enter e Esc) e com leitores de tela como TalkBack, VoiceOver e NVDA. No começo de cada página há o atalho "Pular para o conteúdo".</p>
    <button type="button" class="ok-ac">Fechar</button></div>`;
  m.hidden = false;
  const fecha = () => { m.hidden = true; const b = $('.ac-flut'); if (b) b.focus(); };
  m.querySelector('.fechar').onclick = fecha; m.querySelector('.fundo-modal').onclick = fecha; m.querySelector('.ok-ac').onclick = fecha;
  m.querySelectorAll('[data-acess]').forEach((c) => { c.onchange = () => setAcess(c.dataset.acess, c.checked); });
  m.querySelectorAll('[data-fonte-b]').forEach((b) => { b.onclick = () => setFonte(b.dataset.fonteB); });
  m.querySelector('#ac-tit').setAttribute('tabindex', '-1'); m.querySelector('#ac-tit').focus();
}

function acessIni() {
  if (!document.querySelector('.ac-flut')) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ac-flut'; b.textContent = '♿';
    b.setAttribute('aria-label', 'Acessibilidade'); b.title = 'Acessibilidade';
    b.onclick = acessPainel;
    document.body.appendChild(b);
  }
  if (acessOn('libras')) ligaLibras();
  // avisos de acerto/erro são lidos pelo leitor de tela
  document.querySelectorAll('.feed').forEach((f) => { f.setAttribute('role', 'status'); f.setAttribute('aria-live', 'polite'); });
}
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape') return;
  const m = $('#modal'); if (m && !m.hidden) { m.hidden = true; }
  const pt = document.querySelector('.pergunta-tipo'); if (pt) pt.remove();
});
document.addEventListener('DOMContentLoaded', acessIni);

// ====== APP INSTALÁVEL (celular, tablet, computador) ======
let pedidoInstalar = null;
const jaInstalado = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register(BASE + 'sw.js', { scope: BASE }).catch(() => {}); });
}
window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); pedidoInstalar = ev; botaoInstalar(); });
window.addEventListener('appinstalled', () => { pedidoInstalar = null; document.querySelectorAll('.instalar').forEach((b) => b.remove()); });

function comoInstalar() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const safariMac = /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua) && !ios;
  const firefox = /Firefox|FxiOS/.test(ua), edge = /Edg/.test(ua), samsung = /SamsungBrowser/.test(ua);
  if (ios) return ['iPhone e iPad', ['Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima).', 'Escolha <b>Adicionar à Tela de Início</b>.', 'Toque em <b>Adicionar</b>. O ícone do site aparece junto dos seus apps.']];
  if (android && samsung) return ['Android (Samsung Internet)', ['Toque no menu <b>☰</b> no canto de baixo.', 'Escolha <b>Adicionar página a</b> e depois <b>Tela de início</b>.']];
  if (android && firefox) return ['Android (Firefox)', ['Toque no menu <b>⋮</b>.', 'Escolha <b>Instalar</b> ou <b>Adicionar à tela inicial</b>.']];
  if (android) return ['Android', ['Toque no menu <b>⋮</b> do navegador.', 'Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.']];
  if (safariMac) return ['Mac (Safari)', ['No menu de cima, clique em <b>Arquivo</b>.', 'Escolha <b>Adicionar ao Dock</b>.']];
  if (firefox) return ['Computador (Firefox)', ['O Firefox no computador não instala apps.', 'Abra este site no <b>Chrome</b> ou no <b>Edge</b> e clique em <b>Instalar app</b>.']];
  if (edge) return ['Computador (Edge)', ['Clique no menu <b>…</b> no canto de cima.', 'Escolha <b>Aplicativos</b> e depois <b>Instalar este site como aplicativo</b>.']];
  return ['Computador (Chrome)', ['Clique no ícone de instalar na barra de endereço (um monitor com uma seta).', 'Ou abra o menu <b>⋮</b>, vá em <b>Transmitir, salvar e compartilhar</b> e escolha <b>Instalar página como app</b>.']];
}

async function instalar() {
  if (pedidoInstalar) {
    pedidoInstalar.prompt();
    const r = await pedidoInstalar.userChoice.catch(() => null);
    if (r && r.outcome === 'accepted') { pedidoInstalar = null; document.querySelectorAll('.instalar').forEach((b) => b.remove()); }
    return;
  }
  const [onde, passos] = comoInstalar();
  let m = $('#modal');
  if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="fundo-modal"></div><div class="caixa" role="dialog" aria-label="Instalar o app">
    <button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2>Instalar o app</h2>
    <p class="muted">${esc(onde)}</p>
    <ol class="passos-inst">${passos.map((p) => `<li>${p}</li>`).join('')}</ol>
    <p class="muted">O app abre em tela cheia, com ícone próprio, e usa a mesma conta do site.</p>
    <button type="button" class="ok-inst">Entendi</button></div>`;
  m.hidden = false;
  const fecha = () => { m.hidden = true; };
  m.querySelector('.fechar').onclick = fecha; m.querySelector('.fundo-modal').onclick = fecha; m.querySelector('.ok-inst').onclick = fecha;
}

function botaoInstalar() {
  if (jaInstalado()) return;
  const login = $('#login');
  if (login && !document.querySelector('header .instalar')) {
    const b = document.createElement('button');
    b.className = 'instalar'; b.type = 'button'; b.textContent = 'Instalar app'; b.onclick = instalar;
    login.before(b);
  }
  document.querySelectorAll('[data-instalar]').forEach((b) => { b.hidden = false; b.onclick = instalar; });
}
document.addEventListener('DOMContentLoaded', botaoInstalar);

// ====== LOGIN / CADASTRO (todas as páginas) ======
function montaLogin(aoEntrar) {
  const box = $('#login');
  if (!box) return;
  if (!API_URL) { box.innerHTML = ''; document.querySelectorAll('[data-conta],[data-contato],[data-so-contato]').forEach((e) => { e.hidden = true; }); return; }
  const s = sessao.get();
  if (s) {
    box.innerHTML = `<span>Olá, <b>${esc(s.nick)}</b></span> <button class="link" id="troca-senha">Trocar senha</button> ${sessao.admin() ? '' : '<button class="link" id="exclui-conta">Excluir conta</button> '}<button class="link" id="sair">Sair</button>`;
    $('#sair').onclick = () => { sessao.sair(); location.reload(); };
    $('#troca-senha').onclick = abreTrocaSenha;
    if ($('#exclui-conta')) $('#exclui-conta').onclick = abreExcluiConta;
    document.querySelectorAll('[data-conta]').forEach((e) => { e.hidden = true; });
    return;
  }
  box.innerHTML = '<button id="abre-login">Entrar</button> <button id="abre-cad" class="sec">Criar conta</button>';
  $('#abre-login').onclick = () => abreModal('entrar', aoEntrar);
  $('#abre-cad').onclick = () => abreModal('cadastro', aoEntrar);
  document.querySelectorAll('[data-conta]').forEach((e) => { e.onclick = () => abreModal('cadastro', aoEntrar); });
}
window.contatoDados = () => { const s = sessao.get(); return s ? { nick: s.nick } : {}; };

// Caixa "Mostrar senha": liga/desliga os campos indicados em data-mostra
document.addEventListener('change', (ev) => {
  const c = ev.target;
  if (!c.matches || !c.matches('input[data-mostra]')) return;
  document.querySelectorAll(c.dataset.mostra).forEach((i) => { i.type = c.checked ? 'text' : 'password'; });
});

/** A própria pessoa exclui a conta. Pede a senha e apaga também o que ficou neste aparelho. */
function abreExcluiConta() {
  const s = sessao.get();
  if (!s) return;
  let m = $('#modal');
  if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="fundo-modal"></div><form class="caixa" id="f-exclui" novalidate role="dialog" aria-modal="true" aria-labelledby="ex-tit">
    <button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2 id="ex-tit">Excluir conta</h2>
    <p>Apaga seu cadastro, seu progresso, seus resultados e suas mensagens.<b>Não dá para desfazer.</b></p>
    <label>Sua senha <input id="ex-senha" type="password" maxlength="20" autocomplete="current-password" required></label>
    <label class="ver-senha"><input type="checkbox" data-mostra="#ex-senha"> Mostrar senha</label>
    <label class="ver-senha"><input type="checkbox" id="ex-certo"> Quero apagar tudo para sempre</label>
    <small class="msg" role="status" aria-live="polite"></small>
    <button type="submit">Excluir minha conta</button></form>`;
  m.hidden = false;
  const fecha = () => { m.hidden = true; };
  m.querySelector('.fechar').onclick = fecha; m.querySelector('.fundo-modal').onclick = fecha;
  $('#ex-senha').focus();
  const msg = m.querySelector('.msg');
  $('#f-exclui').onsubmit = async (ev) => {
    ev.preventDefault();
    const codigo = $('#ex-senha').value.trim();
    if (!codigo) { msg.textContent = 'Digite a sua senha.'; return; }
    if (!$('#ex-certo').checked) { msg.textContent = 'Marque a caixa para confirmar.'; return; }
    const bt = m.querySelector('button[type=submit]'); bt.disabled = true; msg.textContent = 'Excluindo…';
    const r = await api({ acao: 'excluir', nick: s.nick, codigo });
    if (!r.excluida) { bt.disabled = false; msg.textContent = r.erro || 'Não deu certo. Tente de novo.'; return; }
    try { Object.keys(localStorage).forEach((k) => { if (k.indexOf('cs_') === 0 && k.indexOf('cs_a_') !== 0) localStorage.removeItem(k); }); } catch (e) { /* sem armazenamento */ }
    m.querySelector('.caixa').innerHTML = '<h2>Conta excluída</h2><p>Seus dados foram apagados.</p><button type="button" id="ex-fim">Voltar ao início</button>';
    $('#ex-fim').onclick = () => { location.href = BASE; }; $('#ex-fim').focus();
    m.querySelector('.fundo-modal').onclick = () => { location.href = BASE; }; m.onkeydown = null;
  };
}

function abreTrocaSenha() {
  const s = sessao.get();
  if (!s) return;
  let m = $('#modal');
  if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="fundo-modal"></div><form class="caixa" id="f-senha" novalidate role="dialog" aria-modal="true" aria-labelledby="ts-tit">
    <button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2 id="ts-tit">Trocar senha</h2>
    <p class="muted">A troca só acontece se a senha atual estiver certa.</p>
    <label>Senha atual <input id="ts-atual" type="password" maxlength="20" autocomplete="current-password" required></label>
    <label>Nova senha <input id="ts-nova" type="password" maxlength="20" autocomplete="new-password" required></label>
    <label>Repita a nova senha <input id="ts-nova2" type="password" maxlength="20" autocomplete="new-password" required></label>
    <label class="ver-senha"><input type="checkbox" data-mostra="#ts-atual,#ts-nova,#ts-nova2"> Mostrar senhas</label>
    <small class="msg" role="status" aria-live="polite"></small>
    <button type="submit">Trocar senha</button></form>`;
  m.hidden = false;
  const fecha = () => { m.hidden = true; };
  m.querySelector('.fechar').onclick = fecha; m.querySelector('.fundo-modal').onclick = fecha;
  $('#ts-atual').focus();
  const msg = m.querySelector('.msg');
  $('#f-senha').onsubmit = async (ev) => {
    ev.preventDefault();
    const atual = $('#ts-atual').value.trim(), nova = $('#ts-nova').value.trim();
    msg.className = 'msg';
    if (!atual) { msg.textContent = 'Digite a senha atual.'; return; }
    if (nova.length < 4) { msg.textContent = 'Nova senha: pelo menos 4 caracteres.'; return; }
    if (nova !== $('#ts-nova2').value.trim()) { msg.textContent = 'As duas novas senhas não são iguais.'; return; }
    if (nova === atual) { msg.textContent = 'A nova senha precisa ser diferente da atual.'; return; }
    const bt = m.querySelector('button[type=submit]'); bt.disabled = true; msg.textContent = 'Trocando…';
    const r = await api({ acao: 'senha', nick: s.nick, codigo: atual, nova });
    bt.disabled = false;
    if (!r.ok) { msg.textContent = r.erro || 'Não deu certo.'; return; }
    const s2 = sessao.get(); s2.codigo = nova; sessao.set(s2);
    msg.className = 'msg ok'; msg.textContent = '✔ Senha trocada! Use a nova senha da próxima vez.';
    m.querySelector('form').querySelectorAll('input').forEach((i) => { i.disabled = true; });
    bt.textContent = 'Fechar'; bt.onclick = (e) => { e.preventDefault(); fecha(); };
  };
}

/** "Esqueci a senha": a planilha manda uma senha nova para o e-mail do cadastro. */
function abreEsqueci() {
  let m = $('#modal');
  if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="fundo-modal"></div><form class="caixa" id="f-esq" novalidate>
    <button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2>Esqueci a senha</h2>
    <p class="troca">Digite o seu nick e o e-mail do cadastro. A senha nova chega no seu e-mail.</p>
    <label>Nick <input id="e-nick" maxlength="20" autocomplete="username" required></label>
    <label>E-mail do cadastro <input id="e-email" type="email" maxlength="80" autocomplete="email" required></label>
    <button id="e-ok" type="submit">Receber senha nova</button>
    <small id="e-msg" class="msg" role="status" aria-live="polite"></small>
    <p class="troca">Lembrou? <a href="#" id="e-volta">Entrar</a></p>
  </form>`;
  m.hidden = false;
  m.querySelector('.fechar').onclick = m.querySelector('.fundo-modal').onclick = () => { m.hidden = true; };
  $('#e-volta').onclick = (ev) => { ev.preventDefault(); abreModal('entrar'); };
  $('#e-nick').focus();
  $('#f-esq').onsubmit = async (ev) => {
    ev.preventDefault();
    const msg = $('#e-msg'), nick = $('#e-nick').value.trim(), email = $('#e-email').value.trim();
    msg.className = 'msg';
    if (!nick) { msg.textContent = 'Informe o nick.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'E-mail precisa ter @ (ex.: nome@email.com).'; return; }
    $('#e-ok').disabled = true; msg.textContent = 'Enviando…';
    const r = await api({ acao: 'esqueci', nick, email });
    if (!r.enviado) { $('#e-ok').disabled = false; msg.textContent = r.erro || 'Ainda não disponível. Tente mais tarde.'; return; }
    msg.className = 'msg ok'; msg.textContent = 'Se o nick e o e-mail estiverem certos, a senha nova chega em alguns minutos. Olhe também a caixa de spam.';
  };
}

function abreModal(modo, aoEntrar) {
  let m = $('#modal');
  if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  const cad = modo === 'cadastro';
  m.innerHTML = `<div class="fundo-modal"></div><form class="caixa" id="f-conta" novalidate>
    <button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2>${cad ? 'Criar conta' : 'Entrar'}</h2>
    <label>Nick <input id="c-nick" maxlength="20" autocomplete="username" required></label>
    <label>Senha <input id="c-cod" type="password" maxlength="20" autocomplete="${cad ? 'new-password' : 'current-password'}" required></label>
    <label class="ver-senha"><input type="checkbox" data-mostra="#c-cod"> Mostrar senha</label>
    ${cad ? `
    <label>Nome completo <input id="c-nome" maxlength="80" autocomplete="name" required></label>
    <label>Telefone com DDD <input id="c-tel" maxlength="15" inputmode="numeric" autocomplete="tel" placeholder="(11)912.345.678" required></label>
    <label>E-mail <input id="c-email" type="email" maxlength="80" autocomplete="email" required></label>
    <div class="linha2">
      <label>Cidade <input id="c-cidade" maxlength="60" autocomplete="address-level2" placeholder="Ex.: Guarulhos" required></label>
      <label>Estado <select id="c-uf" autocomplete="address-level1" required><option value="">UF</option>${Object.keys(ESTADOS).map((u) => `<option title="${ESTADOS[u]}">${u}</option>`).join('')}</select></label>
    </div>
    <label class="aceite"><input type="checkbox" id="c-aceite"> Li e aceito a <a href="${BASE}privacidade.html" target="_blank">Política de Privacidade</a></label>` : ''}
    <button id="c-ok">${cad ? 'Criar conta' : 'Entrar'}</button>
    <small id="c-msg"></small>
    ${cad ? '' : '<p class="troca"><a href="#" id="c-esqueci">Esqueci a senha</a></p>'}
    <p class="troca">${cad ? 'Já tem conta? <a href="#" id="c-troca">Entrar</a>' : 'Novo por aqui? <a href="#" id="c-troca">Criar conta</a>'}</p>
  </form>`;
  m.hidden = false;
  const fecha = () => { m.hidden = true; };
  m.querySelector('.fechar').onclick = fecha;
  m.querySelector('.fundo-modal').onclick = fecha;
  if (cad) {
    mascara($('#c-tel'), fmtTel);
  }
  if (!cad) $('#c-esqueci').onclick = (ev) => { ev.preventDefault(); abreEsqueci(); };
  $('#c-troca').onclick = (ev) => { ev.preventDefault(); abreModal(cad ? 'entrar' : 'cadastro', aoEntrar); };
  $('#c-nick').focus();
  $('#f-conta').onsubmit = async (ev) => {
    ev.preventDefault();
    const msg = $('#c-msg');
    const d = { acao: 'login', nick: $('#c-nick').value.trim(), codigo: $('#c-cod').value.trim() };
    if (cad && !/^[A-Za-z0-9_]{3,20}$/.test(d.nick)) { msg.textContent = 'Nick: 3 a 20 letras, números ou _.'; return; }
    if (!d.nick) { msg.textContent = 'Informe o nick.'; return; }
    if (d.codigo.length < 4) { msg.textContent = 'Senha: pelo menos 4 caracteres.'; return; }
    if (cad) {
      Object.assign(d, { cadastro: true, nome: $('#c-nome').value.trim(), telefone: $('#c-tel').value, email: $('#c-email').value.trim(),
        cidade: $('#c-cidade').value.trim(), uf: $('#c-uf').value, aceite: $('#c-aceite').checked });
      if (d.nome.split(/\s+/).length < 2) { msg.textContent = 'Informe nome e sobrenome.'; return; }
      if (!/^\(\d{2}\)\d{3}\.\d{3}\.\d{3}$/.test(d.telefone)) { msg.textContent = 'Telefone no formato (xx)xxx.xxx.xxx.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { msg.textContent = 'E-mail precisa ter @ (ex.: nome@email.com).'; return; }
      if (d.cidade.length < 2) { msg.textContent = 'Informe a sua cidade.'; return; }
      if (!d.uf) { msg.textContent = 'Escolha o seu estado.'; return; }
      if (!d.aceite) { msg.textContent = 'Marque o aceite da Política de Privacidade.'; return; }
    }
    $('#c-ok').disabled = true; msg.textContent = cad ? 'Criando conta…' : 'Entrando…';
    const r = await api(d);
    $('#c-ok').disabled = false;
    if (!r.ok) {
      msg.textContent = r.erro || 'Não deu certo.'; return;
    }
    sessao.set({ nick: d.nick, codigo: d.codigo, perfil: r.perfil });
    juntaRemoto(r.progresso);
    fecha();
    if (aoEntrar) aoEntrar(); else location.reload();
  };
}

// ====== DADOS ======
const guardados = {};
function dados(nome) {
  guardados[nome] = guardados[nome] || fetch(url('dados/' + nome + '.json?v=' + VERSAO_SITE)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  return guardados[nome];
}

// ====== PROGRESSO DOS EXERCÍCIOS ======
// { "id da pergunta": 1 acertou | 2 errou }; o id vem do texto da pergunta e não muda se a ordem mudar
const chaveProg = () => 'prog_' + sessao.quem();
const progresso = () => ls.get(chaveProg(), {});
function juntaRemoto(txt) {
  let r = {}; try { r = JSON.parse(txt || '{}'); } catch (e) { /* vazio */ }
  const anon = ls.get('prog_anon', {}); // o que a pessoa fez antes de entrar vai para a conta
  ls.set(chaveProg(), { ...anon, ...r, ...progresso() });
  ls.del('prog_anon');
  salvaProgresso();
}
let esperaSalvar = null;
function salvaProgresso() {
  if (!API_URL || !sessao.get()) return;
  clearTimeout(esperaSalvar);
  esperaSalvar = setTimeout(() => {
    const p = progresso(), v = Object.values(p), s = sessao.get();
    if (s) api({ acao: 'salvar', nick: s.nick, codigo: s.codigo, acertos: v.filter((x) => x === 1).length, erros: v.filter((x) => x === 2).length, progresso: JSON.stringify(p) });
  }, 1500);
}

// ====== CURSOS ======
/** A aula está feita quando todas as perguntas dela foram respondidas. */
const aulaFeita = (a) => { const p = progresso(); return a.q.every((q) => p[q.id]); };
const feitas = (c) => c.aulas.filter(aulaFeita).length;
function linhaCurso(c, cats, comMateria) {
  const n = feitas(c), t = c.aulas.length, rot = n === 0 ? 'Começar' : n < t ? 'Continuar' : 'Rever';
  return `<li class="curso m-${c.cat}">
    <div><h3>${esc(c.nome)}</h3><p class="curso-org">${comMateria ? `<span class="curso-mat">${esc(cats[c.cat].nome)}</span>` : ''}${esc(c.sobre)}</p></div>
    <p class="curso-fatos"><b>${t} aulas</b>${n ? (n === t ? '<span class="ok">✔ Curso feito</span>' : n + (n === 1 ? ' feita' : ' feitas')) : c.aulas.reduce((x, a) => x + a.q.length, 0) + ' perguntas'}</p>
    <a class="botao curso-ir" href="${BASE + c.slug}/">${rot}<span class="sr"> o curso ${esc(c.nome)}</span></a>
  </li>`;
}

/** fixa = categoria da página ('' = todas). A busca só aparece quando a lista fica grande. */
async function iniciaCursos(fixa, maximo) {
  montaLogin(() => location.reload()); rodape();
  const box = $('#lista-cursos');
  let d; try { d = await dados('cursos'); } catch (e) { box.innerHTML = '<p>Não deu para carregar os cursos. Atualize a página.</p>'; return; }
  const base = d.cursos.filter((c) => !fixa || c.cat === fixa);
  box.innerHTML = `${!maximo && base.length > 8 ? '<div class="filtros"><label>Buscar curso <input id="f-q" type="search" autocomplete="off"></label></div><p id="f-total" class="muted" role="status"></p>' : ''}<ul class="linhas"></ul>${maximo ? (base.length > maximo ? `<p class="mais"><a class="botao sec" href="${BASE}cursos/">Ver todos os cursos</a></p>` : '') : '<p class="mais" hidden><button type="button" class="sec">Mostrar mais cursos</button></p>'}`;
  let quantos = POR_VEZ;
  const mostra = () => {
    const q = norm($('#f-q', box) ? $('#f-q', box).value : '').split(/\s+/).filter(Boolean);
    const l = base.filter((c) => { const t = norm([c.nome, c.sobre, d.categorias[c.cat].nome, ...c.aulas.map((a) => a.t)].join(' ')); return q.every((p) => t.includes(p)); });
    $('.linhas', box).innerHTML = l.slice(0, maximo || quantos).map((c) => linhaCurso(c, d.categorias, !fixa)).join('');
    if ($('#f-total', box)) $('#f-total', box).textContent = l.length ? l.length + (l.length === 1 ? ' curso' : ' cursos') : 'Nenhum curso com essa busca. Tente outra palavra.';
    if ($('.mais', box)) $('.mais', box).hidden = l.length <= quantos;
  };
  if ($('#f-q', box)) $('#f-q', box).oninput = () => { quantos = POR_VEZ; mostra(); };
  if (!maximo) $('.mais button', box).onclick = () => { quantos += POR_VEZ; mostra(); };
  mostra();
}

/** Página de um curso: uma aula por vez, com as perguntas no fim. O texto já está na página. */
async function iniciaCurso(slug) {
  montaLogin(() => location.reload()); rodape();
  const secoes = [...document.querySelectorAll('.aula')], links = [...document.querySelectorAll('.aulas a')];
  let d; try { d = await dados('cursos'); } catch (e) { document.querySelectorAll('.aula .questao').forEach((x) => { x.innerHTML = '<p>Não deu para carregar as perguntas. Atualize a página.</p>'; }); return; }
  const c = d.cursos.find((x) => x.slug === slug);
  const marca = () => {
    c.aulas.forEach((a, i) => { $('.feita', links[i]).hidden = !aulaFeita(a); });
    const n = feitas(c); $('#c-prog').textContent = n ? `Você fez ${n} de ${c.aulas.length} aulas.` : `${c.aulas.length} aulas.`;
  };
  function perguntas(i) {
    const box = $('.questao', secoes[i]), qs = c.aulas[i].q, ultima = i === c.aulas.length - 1;
    const fim = (foco) => {
      const p = progresso(), a = qs.filter((q) => p[q.id] === 1).length, falta = c.aulas.findIndex((x) => !aulaFeita(x));
      box.innerHTML = `<div class="vazio"><p class="ctx">${feitas(c) === c.aulas.length ? 'Você terminou o curso' : 'Aula feita'}</p><p>Acertou ${a} de ${qs.length} nesta aula.</p><p class="dois">${!ultima ? `<a class="botao" href="#aula-${i + 2}">Próxima aula</a>` : falta >= 0 ? `<a class="botao" href="#aula-${falta + 1}">Ir para a aula que falta</a>` : `<a class="botao" href="${BASE}cursos/">Escolher outro curso</a>`}<button type="button" class="sec">Refazer as perguntas</button></p></div>`;
      $('button', box).onclick = () => { const n = progresso(); qs.forEach((q) => { delete n[q.id]; }); ls.set(chaveProg(), n); salvaProgresso(); marca(); perguntas(i); };
      if (foco) $('.botao', box).focus({ preventScroll: true });
    };
    const proxima = (foco) => {
      const p = progresso(), k = qs.findIndex((q) => !p[q.id]);
      if (k < 0) { fim(foco); return; }
      mostraExercicio(box, qs[k], d.categorias, { proxima: () => proxima(true), respondeu: marca, rotulo: `Pergunta ${k + 1} de ${qs.length}`, semPular: true });
    };
    proxima(false);
  }
  function abre(rola) {
    const m = /^#aula-(\d+)$/.exec(location.hash), falta = c.aulas.findIndex((a) => !aulaFeita(a));
    const i = m && secoes[m[1] - 1] ? m[1] - 1 : Math.max(falta, 0);
    secoes.forEach((s, j) => { s.hidden = j !== i; });
    links.forEach((l, j) => { if (j === i) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
    perguntas(i);
    if (rola) { secoes[i].scrollIntoView(); $('h2', secoes[i]).focus({ preventScroll: true }); }
  }
  document.documentElement.classList.add('uma-aula');
  addEventListener('hashchange', () => { if (/^#aula-/.test(location.hash)) abre(true); });
  marca(); abre(/^#aula-/.test(location.hash));
}

// ====== EXERCÍCIOS ======
/** Sorteia a ordem das alternativas (no arquivo, a certa é sempre a primeira). */
function embaralha(q) {
  const l = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l.map((k, i) => ({ l: 'ABCD'[i], t: q.o[k], certa: k === 0 }));
}
function mostraExercicio(box, q, cats, o) {
  const alts = embaralha(q);
  box.innerHTML = `<div class="cab m-${q.cat}"><span class="tag">${esc(o.rotulo || cats[q.cat].nome)}</span></div>
    <div class="ctx"><p>${esc(q.p)}</p></div>
    <div class="alts">${alts.map((a) => `<button type="button" class="alt" data-l="${a.l}"><b>${a.l}</b><span>${esc(a.t)}</span></button>`).join('')}</div>
    <div class="feed" role="status" aria-live="polite"></div>
    <div class="acoes"><button type="button" class="link pular"${o.semPular ? ' hidden' : ''}>Pular</button><button type="button" class="prox" hidden>Próxima ›</button></div>`;
  let timer = null;
  const segue = () => { clearTimeout(timer); o.proxima(); };
  $('.pular', box).onclick = segue; $('.prox', box).onclick = segue;
  const certa = alts.find((a) => a.certa), bts = box.querySelectorAll('.alt');
  bts.forEach((b) => { b.onclick = () => {
    const ok = b.dataset.l === certa.l;
    bts.forEach((x) => { x.disabled = true; if (x.dataset.l === certa.l) x.classList.add('certa'); });
    if (!ok) b.classList.add('errada');
    $('.feed', box).innerHTML = `<div class="${ok ? 'ok' : 'ruim'}">${ok ? '✔ Acertou!' : '✘ Errou.'} Resposta: <b>${certa.l}</b></div><p class="explica">${esc(q.e)}</p>`;
    $('.pular', box).hidden = true; $('.prox', box).hidden = false; $('.prox', box).focus({ preventScroll: true });
    const p = progresso(); p[q.id] = ok ? 1 : 2; ls.set(chaveProg(), p); salvaProgresso();
    if (o.respondeu) o.respondeu(ok);
    if (ok && o.sozinho && !acessOn('tempo')) timer = setTimeout(segue, ESPERA_AUTO);
  }; });
}

/** fixa = categoria ('' = a pessoa escolhe; começa com todas misturadas). */
async function iniciaExercicios(fixa) {
  montaLogin(() => location.reload()); rodape();
  const box = $('#exercicios');
  let d, c; try { [d, c] = await Promise.all([dados('exercicios'), dados('cursos')]); } catch (e) { box.innerHTML = '<p>Não deu para carregar os exercícios. Atualize a página.</p>'; return; }
  const cats = c.categorias;
  let cat = fixa || new URLSearchParams(location.search).get('c') || '';
  if (!cats[cat]) cat = '';
  box.innerHTML = `<div class="barra">${fixa ? '' : `<label>Categoria <select id="e-cat"><option value="">Todas misturadas</option>${Object.keys(cats).map((k) => `<option value="${k}"${k === cat ? ' selected' : ''}>${esc(cats[k].nome)}</option>`).join('')}</select></label>`}
    <div class="placar" role="status"></div></div><section class="questao"></section>`;
  const area = $('.questao', box);
  let fila = [];
  const daqui = () => d.filter((q) => !cat || q.cat === cat);
  function placar() {
    const p = progresso(), v = daqui().map((q) => p[q.id]).filter(Boolean), a = v.filter((x) => x === 1).length;
    $('.placar', box).innerHTML = `<span>${v.length} de ${daqui().length}</span><span class="ok">✔ ${a}</span><span class="ruim">✘ ${v.length - a}</span>`;
  }
  function nova() {
    const p = progresso();
    fila = daqui().filter((q) => !p[q.id]);
    if (!cat) fila.sort(() => Math.random() - 0.5);
    proxima();
  }
  function proxima() {
    const q = fila.shift();
    if (q) { mostraExercicio(area, q, cats, { proxima, respondeu: placar, sozinho: true }); return; }
    const p = progresso(), faltam = daqui().filter((x) => !p[x.id]).length, a = daqui().filter((x) => p[x.id] === 1).length;
    area.innerHTML = `<div class="vazio"><h2>${faltam ? 'Você pulou ' + faltam + (faltam === 1 ? ' questão' : ' questões') : 'Você fez todas'}</h2><p>Acertou ${a} de ${daqui().length}.</p><p><button type="button" id="e-de-novo">${faltam ? 'Fazer as que pulei' : 'Começar de novo'}</button></p></div>`;
    $('#e-de-novo', area).onclick = () => { if (!faltam) { const n = progresso(); daqui().forEach((x) => { delete n[x.id]; }); ls.set(chaveProg(), n); salvaProgresso(); } placar(); nova(); };
  }
  const s = $('#e-cat', box);
  if (s) s.onchange = () => { cat = s.value; placar(); nova(); };
  placar(); nova();
}

// ====== PÁGINA INICIAL ======
async function iniciaHome() {
  iniciaCursos('', 6);
  const box = $('#h-questao'); if (!box) return;
  try {
    const [d, c] = await Promise.all([dados('exercicios'), dados('cursos')]);
    const outra = () => mostraExercicio(box, d[Math.floor(Math.random() * d.length)], c.categorias, { proxima: outra });
    outra();
  } catch (e) { box.innerHTML = '<p class="muted">Não deu para carregar a questão agora.</p>'; }
}

window.CS = { iniciaHome, iniciaCursos, iniciaCurso, iniciaExercicios, iniciaPagina() { montaLogin(); rodape(); } };
