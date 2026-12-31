/**
 * Cursos (nome provisório) — Apps Script da planilha
 * Menu EXECUTAR: só a função "executar" (as outras terminam com _).
 * doGet/doPost precisam ter esse nome para o app da web funcionar.
 * Os cursos e os exercícios ficam no site. A planilha guarda contas, placar, contato e o LOG.
 */
const VERSAO_PLANILHA = '0001';
const VERSAO_SITE = '0004';
const SITE_NOME = 'Cursos';
const SITE_URL = 'https://shinoia.github.io/Lugar-comum-bar/';
const REMETENTE = 'cursos@estudaevai.com.br';
const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const CAB_KEY = ['Usuário', 'Senha/Código', 'Perfil', 'Celular', 'Criado em', 'Nome', 'E-mail', 'Cidade', 'UF'];
const CAB_PROGRESSO = ['Nick', 'Acertos', 'Erros', '%', 'Respondidas', 'Progresso', 'Último acesso'];
const CAB_CONTATO = ['Data/hora', 'Nome', 'E-mail', 'Telefone', 'Nick', 'Mensagem'];
const LINHA_USUARIOS_KEY = 21; // usuários do site começam abaixo da linha 20
const LINHAS_ENTRE_CONTATOS = 3; // linhas em branco entre uma mensagem e outra
const TAM_TEXTO = 10, TAM_CAB = 13; // cabeçalho 3 tamanhos maior

/** Única função do menu EXECUTAR: monta as abas, fecha as senhas e confere o e-mail. */
function executar() {
  const ss = SpreadsheetApp.getActive();
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  criaLog_(ss); criaManual_(ss); criaKey_(ss); criaContato_(ss); criaProgresso_(ss);
  comTrava_(function () { const k = criaKey_(ss); fechaTodas_(k, colunasKey_(k)['Senha/Código']); });
  formataTudo_(ss);
  const msg = 'Tudo pronto. ' + testaEmail_();
  ss.toast(msg + ' Versão ' + VERSAO_PLANILHA, SITE_NOME, 15);
  Logger.log(msg);
}

function doGet(e) {
  return resposta_(trata_((e && e.parameter) || {}));
}

function doPost(e) {
  let dados = {};
  try { dados = JSON.parse(e.postData.contents); } catch (err) { return resposta_({ ok: false, erro: 'Pedido inválido.' }); }
  return resposta_(trata_(dados));
}

function trata_(d) {
  try {
    const ss = SpreadsheetApp.getActive();
    let r;
    if (d.acao === 'login') r = comTrava_(function () { return login_(ss, d); });
    else if (d.acao === 'salvar') r = comTrava_(function () { return salvar_(ss, d); });
    else if (d.acao === 'contato') r = comTrava_(function () { return contato_(ss, d); });
    else if (d.acao === 'senha') r = comTrava_(function () { return trocaSenha_(ss, d); });
    else if (d.acao === 'excluir') r = comTrava_(function () { return excluir_(ss, d); });
    else if (d.acao === 'esqueci') r = comTrava_(function () { return esqueci_(ss, d); });
    else r = { ok: true };
    r.versaoPlanilha = VERSAO_PLANILHA;
    return r;
  } catch (err) {
    return { ok: false, erro: 'Erro na planilha: ' + err.message, versaoPlanilha: VERSAO_PLANILHA };
  }
}

function comTrava_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function resposta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function colunasKey_(sh) {
  const ult = Math.max(sh.getLastColumn(), 1);
  let cab = sh.getRange(1, 1, 1, ult).getValues()[0].map(String);
  const faltam = CAB_KEY.filter(function (c) { return cab.indexOf(c) < 0; });
  if (faltam.length) {
    sh.getRange(1, cab.length + 1, 1, faltam.length).setValues([faltam])
      .setBackground('#13235b').setFontColor('#ffffff').setFontSize(TAM_CAB).setFontWeight('bold')
      .setHorizontalAlignment('center').setVerticalAlignment('middle').setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
    cab = cab.concat(faltam);
  }
  const m = {};
  cab.forEach(function (c, i) { if (c) m[c] = i + 1; });
  return m;
}

function acharUsuario_(ss, nick) {
  const sh = criaKey_(ss);
  const col = colunasKey_(sh);
  const n = sh.getLastRow();
  if (n < 2 || !nick) return null;
  const vals = sh.getRange(2, 1, n - 1, sh.getLastColumn()).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][col['Usuário'] - 1]) === nick) {
      const l = vals[i];
      const pega = function (c) { const v = l[col[c] - 1]; return v == null ? '' : String(v); };
      let perfil = pega('Perfil').toUpperCase();
      if (perfil === 'USER' || !perfil) perfil = 'ALUNO';
      return { linha: i + 2, sh: sh, col: col, nick: nick, codigo: pega('Senha/Código').trim(), email: pega('E-mail'), perfil: perfil, tel: tel_(pega('Celular')),
        ufCad: pega('UF') };
    }
  }
  return null;
}

/** Confere nick + senha. */
function autentica_(ss, d) {
  const u = acharUsuario_(ss, String(d.nick || '').trim());
  return u && senhaCerta_(u.codigo, String(d.codigo || '').trim()) ? u : null;
}

/** Troca a senha: só grava se a senha atual (d.codigo) estiver certa. */
function trocaSenha_(ss, d) {
  const u = autentica_(ss, d);
  if (!u) return { ok: false, erro: 'Senha atual errada. A senha não foi trocada.' };
  const nova = String(d.nova || '').trim();
  if (nova.length < 4 || nova.length > 20) return { ok: false, erro: 'Nova senha: de 4 a 20 caracteres.' };
  if (senhaCerta_(u.codigo, nova)) return { ok: false, erro: 'A nova senha precisa ser diferente da atual.' };
  u.sh.getRange(u.linha, u.col['Senha/Código']).setNumberFormat('@').setValue(fecha_(nova));
  log_(ss, 'Planilha', 'Usuário ' + u.nick + ' trocou a senha pelo site');
  return { ok: true };
}

/** A própria pessoa exclui a conta. Pede a senha e apaga tudo o que é dela. */
function excluir_(ss, d) {
  const u = autentica_(ss, d);
  if (!u) return { ok: false, erro: 'Senha errada. A conta não foi excluída.' };
  if (u.perfil === 'ADMIN' || u.perfil === 'SUPREME') return { ok: false, erro: 'Conta de administrador não pode ser excluída pelo site.' };
  apagaConta_(ss, u);
  log_(ss, 'Planilha', 'Uma pessoa excluiu a própria conta pelo site');
  return { ok: true, excluida: true };
}

/** Apaga cadastro, progresso e mensagens. */
function apagaConta_(ss, u) {
  const email = u.email.trim().toLowerCase();
  tiraLinhas_(ss.getSheetByName('PROGRESSO'), function (l) { return l[0] === u.nick; });
  tiraLinhas_(ss.getSheetByName('CONTATO'), function (l) { return l[4] === u.nick || (!!email && l[2].toLowerCase() === email); });
  if (u.linha < LINHA_USUARIOS_KEY) u.sh.getRange(u.linha, 1, 1, u.sh.getLastColumn()).clearContent(); // não desloca as linhas de cima
  else u.sh.deleteRow(u.linha);
  tiraDoLog_(ss, u.nick);
}

/** Apaga as linhas de uma aba em que o teste dá certo, de baixo para cima. */
function tiraLinhas_(sh, teste) {
  const n = sh ? sh.getLastRow() : 0;
  if (n < 2) return 0;
  const v = sh.getRange(2, 1, n - 1, sh.getLastColumn()).getDisplayValues();
  let q = 0;
  for (let i = v.length - 1; i >= 0; i--) {
    if (!teste(v[i].map(function (x) { return String(x).trim(); }))) continue;
    try { sh.deleteRow(i + 2); } catch (e) { sh.getRange(i + 2, 1, 1, sh.getLastColumn()).clearContent(); } // a última linha solta não pode ser apagada
    q++;
  }
  return q;
}

/** Tira o nome da conta das linhas antigas do LOG. */
function tiraDoLog_(ss, nick) {
  const sh = ss.getSheetByName('LOG'), n = sh ? sh.getLastRow() : 0;
  if (n < 2) return;
  const quem = nick.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('(^|[Uu]suário |[Pp]rofessor |para |mudou |LIBERADO de |perfil de |senha de |conta |excluiu |excluirConta |entrarComo |liberar |liberou |bloqueou |tornou ADMIN |tornou USER )' + quem + '(?= |$)', 'g');
  sh.getRange(2, 4, n - 1, 1).getDisplayValues().forEach(function (l, i) {
    const novo = l[0].replace(re, '$1(conta excluída)');
    if (novo !== l[0]) sh.getRange(i + 2, 4).setValue(novo);
  });
}

function login_(ss, d) {
  const nick = String(d.nick || '').trim(), codigo = String(d.codigo || '').trim();
  if (d.cadastro && !/^[A-Za-z0-9_]{3,20}$/.test(nick)) return { ok: false, erro: 'Nick: 3 a 20 letras, números ou _.' };
  if (!nick) return { ok: false, erro: 'Informe o nick.' };
  if (codigo.length < 4) return { ok: false, erro: 'Senha precisa de pelo menos 4 caracteres.' };
  const key = criaKey_(ss);
  fechaTodas_(key, colunasKey_(key)['Senha/Código']);
  let u = acharUsuario_(ss, nick);
  if (d.cadastro) {
    if (u) return { ok: false, erro: 'Este nick já existe. Escolha outro ou use Entrar.' };
    const nome = String(d.nome || '').trim(), tel = String(d.telefone || '').replace(/\D/g, ''),
      email = String(d.email || '').trim(), cidade = String(d.cidade || '').trim().slice(0, 60), uf = String(d.uf || '').trim().toUpperCase();
    if (nome.split(/\s+/).length < 2) return { ok: false, erro: 'Informe nome e sobrenome.' };
    if (!/^\(\d{2}\)\d{3}\.\d{3}\.\d{3}$/.test(String(d.telefone || '').trim())) return { ok: false, erro: 'Telefone no formato (xx)xxx.xxx.xxx.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, erro: 'E-mail precisa ter @ (ex.: nome@email.com).' };
    if (cidade.length < 2) return { ok: false, erro: 'Informe a sua cidade.' };
    if (UFS.indexOf(uf) < 0) return { ok: false, erro: 'Escolha o seu estado.' };
    if (!d.aceite) return { ok: false, erro: 'É preciso aceitar a Política de Privacidade.' };
    if (usuarioPorTel_(ss, tel)) return { ok: false, erro: 'Já existe uma conta com este telefone.' };
    const sh = criaKey_(ss);
    const col = colunasKey_(sh);
    if (sh.getMaxRows() < LINHA_USUARIOS_KEY) sh.insertRowsAfter(sh.getMaxRows(), LINHA_USUARIOS_KEY - sh.getMaxRows());
    sh.insertRowBefore(LINHA_USUARIOS_KEY); // novo usuário no topo da lista
    const linha = new Array(sh.getLastColumn()).fill('');
    const poe = function (c, v) { linha[col[c] - 1] = v; };
    poe('Usuário', nick); poe('Senha/Código', fecha_(codigo)); poe('Perfil', 'USER'); poe('Celular', fmtTel_(tel));
    poe('Criado em', agora_());
    poe('Nome', nome); poe('E-mail', email); poe('Cidade', cidade); poe('UF', uf);
    const rg = sh.getRange(LINHA_USUARIOS_KEY, 1, 1, linha.length).setNumberFormat('@').setValues([linha]);
    estilo_(rg, false);
    rg.setFontStyle('normal').setBackground(null);
    log_(ss, 'Planilha', 'Novo usuário ' + nick + ' cadastrado pelo site');
    u = acharUsuario_(ss, nick);
  } else if (!u || !senhaCerta_(u.codigo, codigo)) {
    return { ok: false, erro: 'Nick ou senha errada. Novo por aqui? Use Criar conta.' };
  }
  return { ok: true, progresso: progressoDe_(ss, nick), perfil: u.perfil };
}

// ================= SENHAS EMBARALHADAS =================
/* Na planilha a senha fica assim: ##sal.código##. Ninguém consegue ler, nem quem abre a planilha.
   Digitou uma senha nova na KEY? Ela é embaralhada no próximo login de qualquer pessoa ou ao rodar o menu Executar.
   A propriedade SEGREDO_SENHA (Configurações do projeto) faz parte do código: se for apagada, todas as senhas param de valer. */
function segredoSenha_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('SEGREDO_SENHA');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SEGREDO_SENHA', s); }
  return s;
}

function fechada_(v) { return /^##[0-9a-f]{12}\.[\w-]{43}(\.[\w-]{43})?##$/.test(String(v)); }

function base64_(b) { return Utilities.base64EncodeWebSafe(b).replace(/=+$/, ''); }

function codigoSenha_(sal, senha) { return base64_(Utilities.computeHmacSha256Signature(sal + '|' + senha, segredoSenha_(), Utilities.Charset.UTF_8)); }

function fecha_(senha) {
  const sal = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  return '##' + sal + '.' + codigoSenha_(sal, String(senha)) + '##';
}

/** Compara a senha digitada com a da planilha (embaralhada ou recém-digitada na KEY). */
function senhaCerta_(guardada, digitada) {
  guardada = String(guardada || ''); digitada = String(digitada || '');
  if (!guardada || !digitada) return false;
  if (!fechada_(guardada)) return guardada === digitada;
  const p = guardada.slice(2, -2).split('.');
  return codigoSenha_(p[0], digitada) === p[1];
}

/** Embaralha as senhas que ainda estão legíveis na coluna. Chame sempre com a trava ligada. */
function fechaTodas_(sh, col) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const rg = sh.getRange(2, col, n, 1), v = rg.getValues();
  let k = 0;
  v.forEach(function (l) { const s = String(l[0]).trim(); if (s && !fechada_(s)) { l[0] = fecha_(s); k++; } });
  if (k) rg.setNumberFormat('@').setValues(v);
  return k;
}

/** Senha nova sorteada, sem letras que confundem (l, i, o, 0, 1). */
function senhaSorteada_() {
  const c = 'abcdefghjkmnpqrstuvwxyz23456789', b = Utilities.computeHmacSha256Signature(Utilities.getUuid(), segredoSenha_(), Utilities.Charset.UTF_8);
  let s = '';
  for (let i = 0; i < 8; i++) s += c[(b[i] & 255) % c.length];
  return s;
}

/** Limite do "Esqueci a senha": 3 pedidos por conta a cada 6 horas e 30 por hora no site todo. Devolve o erro ou ''. */
function limiteEsqueci_(nome) {
  const c = CacheService.getScriptCache(), k = 'esq_' + String(nome).toLowerCase().slice(0, 40), g = 'esqg_' + Math.floor(Date.now() / 3600000);
  const n = Number(c.get(k) || 0), m = Number(c.get(g) || 0);
  if (n >= 3) return 'Muitos pedidos para esta conta. Tente de novo em 6 horas.';
  if (m >= 30 || (!chaveEmail_() && MailApp.getRemainingDailyQuota() < 5)) return 'Muitos pedidos agora. Tente mais tarde.';
  c.put(k, String(n + 1), 21600); c.put(g, String(m + 1), 3700);
  return '';
}

/** Manda uma senha nova para o e-mail do cadastro. A resposta é sempre a mesma, para ninguém descobrir quais contas existem. */
function esqueci_(ss, d) {
  const nick = String(d.nick || '').trim(), email = String(d.email || '').trim().toLowerCase();
  if (!nick || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, erro: 'Informe o nick e o e-mail do cadastro.' };
  const lim = limiteEsqueci_(nick);
  if (lim) return { ok: false, erro: lim };
  const u = acharUsuario_(ss, nick);
  if (u && u.perfil === 'ALUNO' && u.email.trim().toLowerCase() === email) {
    const nova = senhaSorteada_();
    mandaEmail_(email, SITE_NOME + ': sua senha nova', 'Olá, ' + nick + '!\n\nVocê pediu uma senha nova no site ' + SITE_NOME + '.\n\nNick: ' + nick + '\nSenha nova: ' + nova +
      '\n\nEntre em ' + SITE_URL + ' com ela. Depois, se quiser, clique em Trocar senha.\n\nNão foi você que pediu? Sua conta continua segura: a senha nova só chegou neste e-mail.');
    u.sh.getRange(u.linha, u.col['Senha/Código']).setNumberFormat('@').setValue(fecha_(nova));
    log_(ss, 'Planilha', 'Senha nova enviada por e-mail para ' + nick);
  }
  return { ok: true, enviado: true };
}

// ================= ENVIO DE E-MAIL =================
// Chave em Configurações do projeto > Propriedades do script, nome RESEND_KEY. Nunca escreva a chave aqui.
function chaveEmail_() { return String(PropertiesService.getScriptProperties().getProperty('RESEND_KEY') || '').trim(); }

function mandaEmail_(para, assunto, corpo, responder) {
  const chave = chaveEmail_();
  if (!chave) {
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Limite diário de e-mails atingido. Tente amanhã.');
    MailApp.sendEmail(para, assunto, corpo, { name: SITE_NOME });
    return;
  }
  const r = UrlFetchApp.fetch('https://api.resend.com/emails', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + chave }, muteHttpExceptions: true,
    payload: JSON.stringify({ from: SITE_NOME + ' <' + REMETENTE + '>', to: [String(para)], reply_to: responder || 'contato@estudaevai.com.br', subject: assunto, text: corpo }) });
  const c = r.getResponseCode();
  if (c >= 200 && c < 300) return;
  console.error('Resend ' + c + ': ' + r.getContentText().slice(0, 300)); // aparece em Execuções
  throw new Error(c === 429 ? 'Limite de e-mails atingido. Tente mais tarde.' : 'Não foi possível enviar o e-mail agora. Tente mais tarde.');
}

/** Aviso de mensagem do site: sai do endereço do site e chega em contato@. "Responder" vai direto para a pessoa.
    Até 15 por dia pelo Resend, para sobrar limite para as senhas; depois disso, ou sem a chave, vai pela conta Google. A mensagem já está na planilha. */
function avisaPorEmail_(assunto, email, corpo) {
  assunto = String(assunto).replace(/\s+/g, ' ').slice(0, 150);
  const resp = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '')) ? String(email) : '';
  if (!resp) corpo += '\n\nA pessoa não deixou e-mail. Não use Responder: chame pelo telefone.';
  const p = PropertiesService.getScriptProperties(), hoje = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
  const v = String(p.getProperty('AVISOS_DIA') || '').split('|'), n = v[0] === hoje ? Number(v[1]) : 0;
  if (chaveEmail_() && n < 15) {
    try { mandaEmail_('contato@estudaevai.com.br', assunto, corpo, resp); p.setProperty('AVISOS_DIA', hoje + '|' + (n + 1)); return; } catch (e) { console.warn('aviso: ' + e.message); }
  }
  try {
    const m = { to: Session.getEffectiveUser().getEmail(), subject: assunto, body: corpo, name: SITE_NOME };
    if (resp) m.replyTo = resp;
    MailApp.sendEmail(m);
  } catch (e) { console.warn('aviso: ' + e.message); }
}

/** No Executar: manda um e-mail de teste para o dono da planilha, só uma vez para cada chave. */
function testaEmail_() {
  const p = PropertiesService.getScriptProperties(), chave = chaveEmail_();
  if (!chave) return 'E-mail: falta a propriedade RESEND_KEY.';
  if (p.getProperty('RESEND_TESTE') === chave.slice(-4)) return 'E-mail: OK.';
  try {
    const eu = Session.getEffectiveUser().getEmail();
    mandaEmail_(eu, SITE_NOME + ': teste de e-mail', 'Funcionou! Os e-mails do site agora saem de ' + REMETENTE + '.');
    p.setProperty('RESEND_TESTE', chave.slice(-4));
    return 'E-mail: teste enviado para ' + eu + '.';
  } catch (e) { return 'E-mail: ERRO. ' + e.message + ' Confira a RESEND_KEY.'; }
}

// ================= PROGRESSO DOS EXERCÍCIOS =================
function criaProgresso_(ss) {
  let sh = ss.getSheetByName('PROGRESSO');
  if (sh) return sh;
  sh = ss.insertSheet('PROGRESSO');
  estilo_(sh.getRange(1, 1, 1, CAB_PROGRESSO.length).setValues([CAB_PROGRESSO]), true).setBackground('#13235b').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.getRange('A:A').setNumberFormat('@');
  return sh;
}

function linhaProgresso_(sh, nick) {
  const a = sh.getRange('A:A').createTextFinder(nick).matchEntireCell(true).matchCase(true).findNext();
  return a && a.getRow() > 1 ? a.getRow() : 0;
}

function salvar_(ss, d) {
  const u = autentica_(ss, d);
  if (!u) return { ok: false, erro: 'Faça login de novo.' };
  const p = String(d.progresso || '');
  if (p.length > 45000 || !/^\{("[0-9a-f]{8}":[12],?)*\}$/.test(p)) return { ok: false, erro: 'Progresso inválido.' };
  const v = p.match(/:[12]/g) || [], ac = v.filter(function (x) { return x === ':1'; }).length, n = v.length;
  const linha = [u.nick, ac, n - ac, n ? Math.round(ac / n * 100) : 0, n, p, agora_()];
  const sh = criaProgresso_(ss), l = linhaProgresso_(sh, u.nick);
  if (l) { sh.getRange(l, 1, 1, linha.length).setValues([linha]); return { ok: true }; }
  sh.insertRowBefore(2); // usuário novo no topo
  estilo_(sh.getRange(2, 1, 1, linha.length).setValues([linha]).setBackground(null), false);
  return { ok: true };
}

function progressoDe_(ss, nick) {
  const sh = criaProgresso_(ss), l = linhaProgresso_(sh, nick);
  return l ? String(sh.getRange(l, 6).getValue()) : '{}';
}

// ================= CONTATO =================
function criaContato_(ss) {
  let sh = ss.getSheetByName('CONTATO');
  if (sh) return sh;
  sh = ss.insertSheet('CONTATO', 3);
  sh.getRange(1, 1, 1, CAB_CONTATO.length).setValues([CAB_CONTATO])
    .setBackground('#13235b').setFontColor('#ffffff').setFontSize(TAM_CAB).setFontWeight('bold')
      .setHorizontalAlignment('center').setVerticalAlignment('middle').setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  sh.setFrozenRows(1); sh.setColumnWidth(6, 520);
  return sh;
}

function contato_(ss, d) {
  if (d.site) return { ok: true, enviado: true }; // campo escondido preenchido = robô
  const nome = String(d.nome || '').trim().slice(0, 80), email = String(d.email || '').trim().slice(0, 80);
  const tel = String(d.telefone || '').trim().slice(0, 20), msg = String(d.mensagem || '').trim().slice(0, 2000), nick = String(d.nick || '').trim().slice(0, 20);
  if (nome.length < 3) return { ok: false, erro: 'Informe seu nome.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, erro: 'E-mail inválido.' };
  if (tel && !/^\(\d{2}\)\d{3}\.\d{3}\.\d{3}$/.test(tel)) return { ok: false, erro: 'Telefone no formato (xx)xxx.xxx.xxx.' };
  if (msg.length < 5) return { ok: false, erro: 'Escreva sua mensagem.' };
  const c = CacheService.getScriptCache(), n = Number(c.get('contatos') || 0);
  if (n >= 20) return { ok: false, erro: 'Recebemos muitas mensagens agora. Tente de novo em uma hora.' };
  c.put('contatos', String(n + 1), 3600);
  const sh = criaContato_(ss);
  sh.insertRowsBefore(2, 1 + LINHAS_ENTRE_CONTATOS); // mensagem nova no topo + 3 linhas em branco
  const linha = [agora_(), nome, email, tel, nick, msg];
  // texto puro: impede que algo digitado vire fórmula
  estilo_(sh.getRange(2, 1, 1, linha.length).setNumberFormat('@').setValues([linha]).setBackground(null), false);
  sh.getRange(2, 6).setWrap(true);
  log_(ss, 'Planilha', 'Mensagem de contato recebida pelo site');
  avisaPorEmail_(SITE_NOME + ': mensagem de ' + nome, email, 'Nome: ' + nome + '\nE-mail: ' + email + '\nTelefone: ' + (tel || 'não informou') + '\nNick: ' + (nick || 'sem login') + '\n\n' + msg + '\n\nEstá na aba CONTATO: ' + ss.getUrl());
  return { ok: true, enviado: true };
}

/** Bordas pretas, tudo centralizado; cabeçalho 3 tamanhos maior. */
function estilo_(rg, cabecalho) {
  rg.setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID)
    .setHorizontalAlignment('center').setVerticalAlignment('middle')
    .setFontSize(cabecalho ? TAM_CAB : TAM_TEXTO).setFontWeight(cabecalho ? 'bold' : 'normal');
  if (!cabecalho) rg.setFontColor('#000000');
  return rg;
}

/** Aplica o padrão em todas as abas (rodado pelo executar). */
function formataTudo_(ss) {
  ss.getSheets().forEach(function (sh) {
    const lin = sh.getLastRow(), col = sh.getLastColumn();
    if (!lin || !col) return;
    estilo_(sh.getRange(1, 1, 1, col), true).setBackground('#13235b').setFontColor('#ffffff');
    if (lin > 1) {
      const rg = sh.getRange(2, 1, lin - 1, col);
      rg.setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID)
        .setHorizontalAlignment('center').setVerticalAlignment('middle').setFontSize(TAM_TEXTO);
    }
  });
}

/** (xx)xxx.xxx.xxx */
function fmtTel_(t) {
  const d = String(t || '').replace(/\D/g, '');
  return d.length === 11 ? '(' + d.slice(0, 2) + ')' + d.slice(2, 5) + '.' + d.slice(5, 8) + '.' + d.slice(8) : d;
}

function tel_(t) {
  const d = String(t || '').replace(/\D/g, '');
  return d.length > 11 ? d.slice(-11) : d;
}

function usuarioPorTel_(ss, tel) {
  tel = tel_(tel);
  if (!tel) return null;
  const sh = criaKey_(ss), col = colunasKey_(sh), n = sh.getLastRow();
  if (n < 2) return null;
  const vals = sh.getRange(2, 1, n - 1, sh.getLastColumn()).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (tel_(vals[i][col['Celular'] - 1]) === tel) {
      return { nick: String(vals[i][col['Usuário'] - 1]), perfil: String(vals[i][col['Perfil'] - 1]).toUpperCase() };
    }
  }
  return null;
}

function agora_() {
  return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm');
}

function criaLog_(ss) {
  let sh = ss.getSheetByName('LOG');
  if (!sh) {
    sh = ss.insertSheet('LOG', 0);
    sh.getRange(1, 1, 1, 4).setValues([['Data/hora', 'Versão', 'Tipo', 'Descrição']])
      .setBackground('#13235b').setFontColor('#ffffff').setFontSize(TAM_CAB).setFontWeight('bold')
      .setHorizontalAlignment('center').setVerticalAlignment('middle').setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
    sh.setFrozenRows(1); sh.setColumnWidth(4, 420);
  }
  return sh;
}

/** Grava no LOG (mais recente no topo). Descrição: até 10 palavras. */
function log_(ss, tipo, descricao) {
  const sh = criaLog_(ss);
  const curta = String(descricao).split(/\s+/).slice(0, 10).join(' ');
  sh.insertRowBefore(2);
  estilo_(sh.getRange(2, 1, 1, 4).setNumberFormat('@').setValues([[agora_(), VERSAO_SITE + '-' + VERSAO_PLANILHA, tipo, curta]])
    .setBackground(null), false);
}

function criaManual_(ss) {
  let sh = ss.getSheetByName('MANUAL');
  if (sh) return sh;
  sh = ss.insertSheet('MANUAL', 1);
  sh.getRange(1, 1, 1, 2).setValues([['Item', 'Como usar']])
    .setBackground('#13235b').setFontColor('#ffffff').setFontSize(TAM_CAB).setFontWeight('bold')
      .setHorizontalAlignment('center').setVerticalAlignment('middle').setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  sh.setColumnWidth(1, 140); sh.setColumnWidth(2, 560); sh.setFrozenRows(1);
  return sh;
}

function criaKey_(ss) {
  let sh = ss.getSheetByName('KEY');
  if (sh) return sh;
  sh = ss.insertSheet('KEY', 2);
  sh.getRange(1, 1, 1, CAB_KEY.length).setValues([CAB_KEY])
    .setBackground('#13235b').setFontColor('#ffffff').setFontSize(TAM_CAB).setFontWeight('bold')
      .setHorizontalAlignment('center').setVerticalAlignment('middle').setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(2, 1, 2, 3).setValues([['TÉCNICA', '', 'SUPREME'], ['shino', '', 'ADMIN']]);
  sh.getRange(LINHA_USUARIOS_KEY - 1, 1).setValue('— usuários do site abaixo —').setFontColor('#6b7280');
  sh.getRange('A:I').setNumberFormat('@');
  sh.setFrozenRows(1);
  return sh;
}

