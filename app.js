import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm';
import { SUPABASE_URL, SUPABASE_KEY, VAPID_PUBLIC_KEY } from './config.js';
import { interpretar } from './parser.js';
import { criarModulos } from './modulos.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
const R = document.getElementById('app');
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hhmm = (d) => pad(d.getHours()) + ':' + pad(d.getMinutes());
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const SEMF = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const longo = (d) => SEMF[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()];
const LEMB = [[1440, '1 dia antes'], [60, '1 h antes'], [15, '15 min antes'], [5, '5 min antes']];
const CORES = ['#7A2E45', '#4F5E2E', '#2F4A5E', '#8A5A2B', '#6B3F7A'];

const S = { user: null, cats: [], comps: [], view: 'hoje', sub: 'hoje', dia: ymd(new Date()), filtro: null, onb: null, splash: true, form: null, msg: '', modoCadastro: false };
const avisosPadrao = () => { try { return JSON.parse(localStorage.getItem('avisos')) || [1440, 60]; } catch { return [1440, 60]; } };
const tema = () => localStorage.getItem('tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const aplicarTema = () => { document.documentElement.dataset.tema = tema(); };
const instalado = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const cat = (id) => S.cats.find((c) => c.id === id);

const estrela = (x, y, s, c, r) => {
  const p = []; for (let i = 0; i < 10; i++) { const k = i % 2 ? 22 : 44, a = Math.PI / 5 * i - Math.PI / 2; p.push((50 + k * Math.cos(a)).toFixed(1) + ',' + (50 + k * Math.sin(a)).toFixed(1)); }
  return `<svg class="${c}" viewBox="0 0 100 100" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;transform:rotate(${r}deg)"><polygon points="${p.join(' ')}" stroke-width="9" stroke-linejoin="round" stroke="currentColor"/></svg>`;
};
const ESTRELAS = `<div class="estrelas" aria-hidden="true">${estrela(-10, 130, 54, 'e1', -14)}${estrela(330, 300, 38, 'e2', 12)}${estrela(-6, 520, 34, 'e2', 14)}${estrela(320, 620, 46, 'e1', -10)}${estrela(190, 118, 24, 'e2', 8)}</div>`;

/* ---------- dados ---------- */
async function carregar() {
  const c = await sb.from('categorias').select('*').order('criado_em');
  S.cats = c.data || [];
  if (!S.cats.length) {
    await sb.from('categorias').insert([{ nome: 'Pessoal', cor: CORES[0] }, { nome: 'Estudo', cor: CORES[1] }, { nome: 'Saúde', cor: CORES[2] }]);
    S.cats = (await sb.from('categorias').select('*').order('criado_em')).data || [];
  }
  const k = await sb.from('compromissos').select('*').order('inicio');
  if (k.error) S.msg = 'Não consegui carregar os dados: ' + k.error.message;
  S.comps = k.data || [];
  await mod.carregar();
}
const erro = (e) => { S.msg = 'Não deu certo: ' + (e.message || e); render(); };

/* ---------- telas ---------- */
function telaLogin() {
  const cad = S.modoCadastro;
  return `<div class="tex" aria-hidden="true"></div>` + ESTRELAS + `<div class="login"><div class="card"><div class="titulo">${cad ? 'Criar conta' : 'Bem-vinda'}</div>
  <p>${cad ? 'Crie sua conta para guardar seus lembretes.' : 'Entre para ver seus lembretes em todos os aparelhos.'}</p>
  <form data-f="login" style="display:flex;flex-direction:column;gap:12px">
  ${cad ? '<label class="campo"><span>Nome</span><input id="l-nome" autocomplete="given-name"></label>' : ''}
  <label class="campo"><span>E-mail</span><input id="l-email" type="email" autocomplete="email" required></label>
  <label class="campo"><span>Senha</span><input id="l-senha" type="password" autocomplete="${cad ? 'new-password' : 'current-password'}" minlength="6" required></label>
  <p class="msg" role="status">${esc(S.msg)}</p>
  <button class="btn" type="submit">${cad ? 'Criar conta' : 'Entrar'}</button></form>
  <div style="height:10px"></div><button class="btn vazio" style="width:100%" data-a="modo">${cad ? 'Já tenho conta' : 'Criar conta'}</button></div></div>`;
}

function telaCarta() {
  return `<div class="tex" aria-hidden="true"></div>` + ESTRELAS + `<div class="cartatela"><div class="env"><div class="flap"></div>
  <div class="carta"><div class="t1">Querida Gigi,</div><div class="t2">Aqui ficam seus compromissos, lembretes e tudo o que importa. Vamos organizar o seu dia?</div></div><div class="corpo"></div></div>
  <div class="pill" style="background:var(--bg);padding:2px 10px">passo 1 de 5</div>
  <button class="btn btanim" style="flex:none;width:min(320px,100%)" data-a="comecar">Começar</button><button class="btn vazio" style="flex:none;width:min(320px,100%);height:44px;background:var(--bg)" data-a="comecar">Pular</button></div>`;
}

function telaOnb() {
  const passo = { inst: 3, avisos: 4, primeiro: 5 }[S.onb];
  let t, txt, corpo;
  if (S.onb === 'inst') {
    t = 'Tela de início'; txt = 'Adicione o app à tela de início para abrir rápido e receber os avisos.';
    corpo = `<div class="card"><p>1. Toque em Compartilhar no navegador.</p><p>2. Escolha “Adicionar à Tela de Início”.</p><p>3. Abra o app pelo novo ícone.</p></div><button class="btn" data-a="onbprox">Já adicionei</button><button class="btn vazio" data-a="onbprox">Pular</button>`;
  } else if (S.onb === 'avisos') {
    t = 'Avisos'; txt = 'Escolha como quer ser lembrada dos compromissos.';
    const av = avisosPadrao();
    corpo = `<div class="card"><div class="rot">✦ Aviso padrão</div><div class="chips" style="margin:8px 0">${LEMB.map(([m, x]) => `<button class="chip ${av.includes(m) ? 'on' : ''}" data-a="avpad" data-m="${m}">${x}</button>`).join('')}</div></div><div class="card"><p class="mu">Para receber avisos, o app precisa estar aberto pelo ícone da tela de início.</p><button class="btn" style="width:100%" data-a="ativar">Permitir notificações</button></div><p class="msg" role="status">${esc(S.msg)}</p><button class="btn verde" data-a="onbprox">Continuar</button>`;
  } else {
    t = 'Primeiro lembrete'; txt = 'Escreva do seu jeito. O app entende data, hora e local.';
    corpo = `<div class="card"><div class="rot">✦ Experimente</div><form class="qa" data-f="rapido"><input id="qa" placeholder="dentista sexta 15h" aria-label="Primeiro lembrete" autocomplete="off"><button class="enviar" aria-label="Interpretar">➤</button></form><p class="mu">Ex.: “almoço amanhã na churrascaria X 12h”</p></div><button class="btn vazio" data-a="onbfim">Pular</button>`;
  }
  return `<div class="tex" aria-hidden="true"></div>` + ESTRELAS + `<div class="login"><div class="pill" style="background:var(--bg);align-self:flex-start;padding:2px 10px">passo ${passo} de 5</div><div class="titulo" style="background:var(--bg);align-self:flex-start;padding:0 14px;border-radius:14px">${t}</div><div class="card"><p style="margin:0">${txt}</p></div>${corpo}</div>`;
}

function cabecalho() {
  const nome = S.user.user_metadata?.nome || '';
  const t = { hoje: nome ? 'Olá, ' + esc(nome) : 'Olá', form: 'Lembrete', ajustes: 'Ajustes', notas: 'Notas', gastos: 'Gastos', treino: 'Treino', estudos: 'Estudos' }[S.view];
  const sub = { hoje: longo(new Date()), form: 'confira antes de salvar', ajustes: 'conta e preferências', notas: 'listas e wishlists', gastos: MESES[new Date().getMonth()], treino: 'divisão da semana', estudos: 'trilhas e progresso' }[S.view] || '';
  const escuro = tema() === 'dark';
  const olho = escuro
    ? '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.7C3.7 8.5 2 12 2 12s3.6 6 10 6a9.8 9.8 0 0 0 4.1-.9"/></svg>';
  const ini = esc((nome || S.user.email || '?')[0].toUpperCase());
  const foto = localStorage.getItem('foto');
  return `${ESTRELAS}<div class="flor" aria-hidden="true"><img src="flor.jpg" alt=""></div><header><div><div class="titulo">${t}</div><div class="sub">${esc(sub)}</div></div><div class="acoes"><button class="redondo" data-a="ajustes" aria-label="Ajustes">${foto ? `<img class="foto" src="${foto}" alt="">` : ini}</button><button class="redondo" data-a="tema" aria-label="Mudar para modo ${escuro ? 'claro' : 'escuro'}">${olho}</button></div></header>`;
}

const nav = () => '<nav class="nav" aria-label="Seções">' + [['hoje', 'Hoje'], ['notas', 'Notas'], ['gastos', 'Gastos'], ['treino', 'Treino'], ['estudos', 'Estudos']].map(([v, t]) => `<button data-a="ir" data-v="${v}" class="${S.view === v ? 'on' : ''}">${t}</button>`).join('') + '</nav>';

function itemHtml(c) {
  const d = new Date(c.inicio), ct = cat(c.categoria_id);
  return `<div class="item ${c.concluido ? 'feito' : ''}" data-a="editar" data-id="${c.id}"><button class="chk" data-a="concluir" data-id="${c.id}" aria-label="${c.concluido ? 'Marcar como pendente' : 'Concluir'}"><span></span></button><div class="hora">${hhmm(d)}</div><div class="tx"><b>${esc(c.titulo)}</b><small>${esc(c.local || '')}</small></div>${ct ? `<span class="pill" style="border-left:4px solid ${esc(ct.cor)}">${esc(ct.nome)}</span>` : ''}</div>`;
}

function telaHoje() {
  const agora = new Date(), ab = S.comps.filter((c) => !c.concluido);
  const prox = ab.find((c) => new Date(c.inicio) >= agora);
  const atr = ab.filter((c) => new Date(c.inicio) < agora).length;
  const hojeN = ab.filter((c) => ymd(new Date(c.inicio)) === ymd(agora)).length;
  const seg = `<div class="seg" role="tablist"><button class="${S.sub === 'hoje' ? 'on' : ''}" data-a="sub" data-v="hoje">Hoje</button><button class="${S.sub === 'prox' ? 'on' : ''}" data-a="sub" data-v="prox">Próximos</button></div>`;
  const proxTxt = prox ? `<div class="sc">${esc(prox.titulo)}</div><div>${esc(prox.local ? prox.local + ' · ' : '')}${ymd(new Date(prox.inicio)) === ymd(agora) ? 'hoje' : SEM[new Date(prox.inicio).getDay()] + ' ' + new Date(prox.inicio).getDate()}, ${hhmm(new Date(prox.inicio))}</div>` : '<div class="mu">Nenhum lembrete pela frente. Escreva um acima.</div>';
  const card = `<div class="card"><div class="rot">✦ Lembretes</div><form class="qa" data-f="rapido"><input id="qa" placeholder="Ex.: almoço amanhã na churrascaria X 12h" aria-label="Digitar compromisso" autocomplete="off"><button class="enviar" aria-label="Interpretar">➤</button></form>${proxTxt}<div class="mu" style="margin-top:6px">${atr} atrasado${atr === 1 ? '' : 's'} · ${hojeN} hoje</div></div>`;
  let corpo;
  if (S.sub === 'hoje') {
    const dias = [...Array(5)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
    const semana = '<div class="semana">' + dias.map((d) => `<button class="dia ${ymd(d) === S.dia ? 'on' : ''}" data-a="dia" data-d="${ymd(d)}">${SEM[d.getDay()]}<b>${d.getDate()}</b><i>${ab.some((c) => ymd(new Date(c.inicio)) === ymd(d)) ? '●' : ''}</i></button>`).join('') + '</div>';
    const lista = S.comps.filter((c) => ymd(new Date(c.inicio)) === S.dia);
    corpo = semana + (lista.length ? lista.map(itemHtml).join('') : '<p class="mu">Nada marcado para este dia.</p>');
    return card + seg + corpo;
  }
  const chips = '<div class="chips"><button class="chip ' + (!S.filtro ? 'on' : '') + '" data-a="filtro" data-id="">Todas</button>' + S.cats.map((c) => `<button class="chip ${S.filtro === c.id ? 'on' : ''}" data-a="filtro" data-id="${c.id}">${esc(c.nome)}</button>`).join('') + '</div>';
  const lista = ab.filter((c) => !S.filtro || c.categoria_id === S.filtro);
  const grupos = {};
  lista.forEach((c) => { const d = new Date(c.inicio); const k = d < agora && ymd(d) !== ymd(agora) ? 'atrasados' : ymd(d); (grupos[k] = grupos[k] || []).push(c); });
  const ordem = Object.keys(grupos).sort((a, b) => a === 'atrasados' ? -1 : b === 'atrasados' ? 1 : a.localeCompare(b));
  const html = ordem.map((k) => `<div class="group">✦ ${k === 'atrasados' ? 'Atrasados' : longo(new Date(k + 'T12:00'))}</div>` + grupos[k].map(itemHtml).join('')).join('');
  return seg + chips + (html || '<p class="mu">Nenhum lembrete.</p>') + '<button class="btn" data-a="novo">Novo lembrete</button>';
}

function telaForm() {
  const f = S.form;
  const cats = S.cats.map((c) => `<button type="button" class="chip ${f.categoria_id === c.id ? 'on' : ''}" data-a="fcat" data-id="${c.id}">${esc(c.nome)}</button>`).join('');
  const lem = LEMB.map(([m, t]) => `<button type="button" class="chip ${f.lembretes.includes(m) ? 'on' : ''}" data-a="flem" data-m="${m}">${t}</button>`).join('');
  return `${f.origem ? `<div class="card verde"><div class="rot">✦ Sua mensagem</div><div style="font-style:italic;margin-top:6px">“${esc(f.origem)}”</div></div>` : ''}
  <label class="campo"><span>Título</span><input id="f-titulo" value="${esc(f.titulo)}"></label>
  <label class="campo"><span>Local</span><input id="f-local" value="${esc(f.local)}"></label>
  <div class="linha"><label class="campo"><span>Data</span><input id="f-data" type="date" value="${esc(f.data)}"></label><label class="campo"><span>Hora</span><input id="f-hora" type="time" value="${esc(f.hora)}"></label></div>
  <div class="rot">✦ Categoria</div><div class="chips">${cats}</div>
  <div class="rot">✦ Lembretes</div><div class="chips">${lem}</div>
  <p class="msg" role="status">${esc(S.msg)}</p>
  <div class="linha"><button class="btn vazio" data-a="cancelar">Cancelar</button><button class="btn verde" data-a="salvar">Salvar</button></div>
  ${f.id ? '<button class="btn vazio" data-a="excluir">Excluir lembrete</button>' : ''}`;
}

function telaBreve(t, d) { return `<div class="card verde"><div class="sc">${t}</div><p>${d}</p><p class="mu">Em breve neste app.</p></div>`; }

function telaAjustes() {
  const av = avisosPadrao(), t = localStorage.getItem('tema');
  const foto = localStorage.getItem('foto');
  return `<div class="card"><div class="sp"><div style="display:flex;gap:12px;align-items:center;min-width:0"><span class="redondo" style="width:56px;height:56px;flex:none">${foto ? `<img class="foto" src="${foto}" alt="Foto de perfil">` : esc((S.user.user_metadata?.nome || S.user.email || '?')[0].toUpperCase())}</span><div style="min-width:0"><div style="font-weight:600">${esc(S.user.user_metadata?.nome || 'Você')}</div><div class="mu" style="overflow-wrap:anywhere">${esc(S.user.email)}</div></div></div><button class="btn vazio" style="flex:none;height:44px" data-a="trocarfoto">Trocar foto</button></div><input id="foto" type="file" accept="image/*" hidden></div>
  <div class="card"><div class="rot">✦ Categorias</div>${S.cats.map((c) => `<div class="sp"><span><span style="color:${esc(c.cor)}">●</span> ${esc(c.nome)}</span></div>`).join('')}
  <form class="linha" data-f="cat" style="margin-top:8px"><label class="campo"><span>Nova categoria</span><input id="nc" autocomplete="off"></label><button class="btn" style="flex:none;height:auto">Adicionar</button></form></div>
  <div class="card"><div class="rot">✦ Aviso padrão</div><div class="chips" style="margin-top:8px">${LEMB.map(([m, x]) => `<button class="chip ${av.includes(m) ? 'on' : ''}" data-a="avpad" data-m="${m}">${x}</button>`).join('')}</div></div>
  <div class="card"><div class="rot">✦ Notificações</div><p class="mu">Para receber avisos no iPhone, abra o app pelo ícone na tela de início.</p>
  <div class="linha"><button class="btn" data-a="ativar">Ativar avisos</button><button class="btn vazio" data-a="testeaviso">Testar</button></div></div>
  <div class="card"><div class="rot">✦ Aparência</div><div class="chips" style="margin-top:8px">${[['light', 'Claro'], ['dark', 'Escuro'], ['', 'Automático']].map(([v, x]) => `<button class="chip ${(t || '') === v ? 'on' : ''}" data-a="aparencia" data-v="${v}">${x}</button>`).join('')}</div></div>
  <p class="msg" role="status">${esc(S.msg)}</p>
  <button class="btn vazio" data-a="sair">Sair</button><button class="btn vazio" data-a="voltar">Voltar</button>`;
}

function render() {
  aplicarTema();
  if (S.splash) { R.innerHTML = telaCarta(); return; }
  if (!S.user) { R.innerHTML = telaLogin(); return; }
  if (S.onb) { R.innerHTML = telaOnb(); return; }
  const corpo = { hoje: telaHoje, form: telaForm, ajustes: telaAjustes,
    notas: () => mod.telas.notas(), gastos: () => mod.telas.gastos(), treino: () => mod.telas.treino(), estudos: () => mod.telas.estudos() }[S.view]();
  R.innerHTML = cabecalho() + `<main>${S.view === 'hoje' && S.msg ? `<p class="msg" role="status">${esc(S.msg)}</p>` : ''}${corpo}</main>` + (S.view === 'form' || S.view === 'ajustes' ? '' : nav());
}

/* ---------- ações ---------- */
const val = (id) => document.getElementById(id)?.value ?? '';
function lerForm() { const f = S.form; if (!f) return; f.titulo = val('f-titulo'); f.local = val('f-local'); f.data = val('f-data'); f.hora = val('f-hora'); }
function abrirForm(dados) { S.form = { id: null, titulo: '', local: '', data: ymd(new Date()), hora: '', categoria_id: S.cats[0]?.id || null, lembretes: avisosPadrao(), origem: '', ...dados }; S.msg = ''; S.view = 'form'; render(); scrollTo(0, 0); }

async function salvar() {
  lerForm(); const f = S.form;
  if (!f.titulo.trim() || !f.data || !f.hora) { S.msg = 'Preencha título, data e hora.'; render(); return; }
  const row = { titulo: f.titulo.trim(), local: f.local.trim() || null, inicio: new Date(f.data + 'T' + f.hora).toISOString(), categoria_id: f.categoria_id || null };
  let id = f.id;
  if (id) { const r = await sb.from('compromissos').update(row).eq('id', id); if (r.error) return erro(r.error); await sb.from('lembretes').delete().eq('compromisso_id', id); }
  else { const r = await sb.from('compromissos').insert(row).select('id').single(); if (r.error) return erro(r.error); id = r.data.id; }
  const futuros = f.lembretes.filter((m) => new Date(row.inicio).getTime() - m * 60000 > Date.now());
  if (futuros.length) { const r = await sb.from('lembretes').insert(futuros.map((m) => ({ compromisso_id: id, antecedencia_min: m }))); if (r.error) return erro(r.error); }
  await carregar(); S.view = 'hoje'; S.sub = 'hoje'; S.dia = f.data; S.form = null; S.msg = ''; render();
}

function chaveBytes(s) { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }
async function ativar() {
  if (!('serviceWorker' in navigator && 'PushManager' in window)) { S.msg = 'Este aparelho não aceita avisos.'; return render(); }
  if (!instalado()) { S.msg = 'Abra o app pelo ícone da tela de início para ativar os avisos.'; return render(); }
  if (VAPID_PUBLIC_KEY.startsWith('COLE')) { S.msg = 'Falta colar a chave pública no arquivo config.js.'; return render(); }
  try {
    if (await Notification.requestPermission() !== 'granted') { S.msg = 'Permissão negada. Ative em Ajustes do iPhone, Notificações.'; return render(); }
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(VAPID_PUBLIC_KEY) });
    const j = sub.toJSON();
    const r = await sb.from('inscricoes_push').upsert({ endpoint: j.endpoint, dados: j }, { onConflict: 'endpoint' });
    if (r.error) throw r.error;
    S.msg = 'Avisos ativados neste aparelho.';
  } catch (e) { S.msg = 'Não deu certo: ' + e.message; }
  render();
}

const acoes = {
  comecar() { S.splash = false; render(); },
  onbprox() { S.msg = ''; S.onb = S.onb === 'inst' ? 'avisos' : 'primeiro'; render(); },
  onbfim() { localStorage.setItem('onbFim', '1'); S.onb = null; S.msg = ''; render(); },
  trocarfoto() { document.getElementById('foto').click(); },
  modo() { S.modoCadastro = !S.modoCadastro; S.msg = ''; render(); },
  tema() { localStorage.setItem('tema', tema() === 'dark' ? 'light' : 'dark'); render(); },
  ajustes() { S.msg = ''; S.view = 'ajustes'; render(); },
  voltar() { S.msg = ''; S.view = 'hoje'; render(); },
  ir(b) { S.msg = ''; S.view = b.dataset.v; render(); },
  sub(b) { S.sub = b.dataset.v; render(); },
  dia(b) { S.dia = b.dataset.d; render(); },
  filtro(b) { S.filtro = b.dataset.id || null; render(); },
  novo() { abrirForm({}); },
  cancelar() { S.form = null; S.view = 'hoje'; S.msg = ''; render(); },
  fcat(b) { lerForm(); S.form.categoria_id = b.dataset.id; render(); },
  flem(b) { lerForm(); const m = +b.dataset.m, l = S.form.lembretes; S.form.lembretes = l.includes(m) ? l.filter((x) => x !== m) : [...l, m]; render(); },
  salvar,
  async editar(b, e) {
    if (e.target.closest('[data-a=concluir]')) return;
    const c = S.comps.find((x) => x.id === b.dataset.id), d = new Date(c.inicio);
    const l = await sb.from('lembretes').select('antecedencia_min').eq('compromisso_id', c.id);
    abrirForm({ id: c.id, titulo: c.titulo, local: c.local || '', data: ymd(d), hora: hhmm(d), categoria_id: c.categoria_id, lembretes: (l.data || []).map((x) => x.antecedencia_min) });
  },
  async concluir(b) { const c = S.comps.find((x) => x.id === b.dataset.id); const r = await sb.from('compromissos').update({ concluido: !c.concluido }).eq('id', c.id); if (r.error) return erro(r.error); c.concluido = !c.concluido; render(); },
  async excluir() { if (!confirm('Excluir este lembrete?')) return; const r = await sb.from('compromissos').delete().eq('id', S.form.id); if (r.error) return erro(r.error); await carregar(); S.form = null; S.view = 'hoje'; render(); },
  avpad(b) { const m = +b.dataset.m, a = avisosPadrao(); localStorage.setItem('avisos', JSON.stringify(a.includes(m) ? a.filter((x) => x !== m) : [...a, m])); render(); },
  aparencia(b) { b.dataset.v ? localStorage.setItem('tema', b.dataset.v) : localStorage.removeItem('tema'); render(); },
  ativar,
  async testeaviso() {
    S.msg = 'Enviando aviso de teste...'; render();
    try {
      const r = await sb.functions.invoke('enviar-avisos', { body: { teste: true } });
      if (r.error) throw r.error;
      S.msg = r.data?.enviados ? 'Aviso enviado. Se não aparecer, saia do app ou bloqueie a tela e espere alguns segundos.' : 'O servidor não achou aparelho ativado. Toque em Ativar avisos e tente de novo.';
    } catch (e) {
      S.msg = 'Não consegui pelo servidor (' + (e.message || e) + '). Tentando aviso local.';
      try { if (Notification.permission !== 'granted') throw new Error('permissão de notificações não concedida'); (await navigator.serviceWorker.ready).showNotification('Lembrete de teste', { body: 'Aviso local funcionando.', icon: './icon-192.png' }); }
      catch (e2) { S.msg += ' Local também falhou: ' + e2.message + '.'; }
    }
    render();
  },
  async sair() { await sb.auth.signOut(); },
};

const mod = criarModulos({ sb, S, esc, render, erro, ymd });
Object.assign(acoes, mod.acoes);

R.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && acoes[b.dataset.a]) acoes[b.dataset.a](b, e); });
R.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target.dataset.f;
  if (mod.submit(f, e.target)) return;
  if (f === 'login') {
    const email = val('l-email').trim(), senha = val('l-senha');
    if (S.modoCadastro) {
      const r = await sb.auth.signUp({ email, password: senha, options: { data: { nome: val('l-nome').trim() } } });
      S.msg = r.error ? 'Não deu certo: ' + r.error.message : (r.data.session ? '' : 'Conta criada. Confirme pelo link enviado ao seu e-mail e depois entre.');
      if (!r.error && !r.data.session) S.modoCadastro = false;
    } else { const r = await sb.auth.signInWithPassword({ email, password: senha }); S.msg = r.error ? 'E-mail ou senha incorretos.' : ''; }
    if (!S.user) render();
  } else if (f === 'rapido') {
    const t = val('qa').trim(); if (!t) return;
    if (S.onb) { localStorage.setItem('onbFim', '1'); S.onb = null; }
    const r = interpretar(t); abrirForm({ ...r, origem: t });
  } else if (f === 'cat') {
    const n = val('nc').trim(); if (!n) return;
    const r = await sb.from('categorias').insert({ nome: n, cor: CORES[S.cats.length % CORES.length] }); if (r.error) return erro(r.error);
    await carregar(); render();
  }
});

async function processarFoto(arq) {
  if (!arq) return;
  try {
    const img = await createImageBitmap(arq), t = 200, c = document.createElement('canvas'), m = Math.min(img.width, img.height);
    c.width = c.height = t; c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, t, t);
    localStorage.setItem('foto', c.toDataURL('image/jpeg', 0.85)); S.msg = 'Foto atualizada neste aparelho.';
  } catch (e) { S.msg = 'Não consegui usar essa foto: ' + e.message; }
  render();
}
R.addEventListener('change', (e) => { if (e.target.id === 'foto') processarFoto(e.target.files[0]); });

/* ---------- início ---------- */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
document.addEventListener('visibilitychange', async () => { if (!document.hidden && S.user && S.view !== 'form') { await carregar(); render(); } });
sb.auth.onAuthStateChange(async (_ev, sessao) => {
  const novo = sessao?.user || null;
  if (novo && novo.id !== S.user?.id) { S.user = novo; S.msg = ''; S.onb = localStorage.getItem('onbFim') ? null : (instalado() ? 'avisos' : 'inst'); await carregar(); render(); }
  else if (!novo && S.user) { Object.assign(S, { user: null, comps: [], cats: [], view: 'hoje', msg: '' }); render(); }
});
sb.auth.getSession().then(({ data }) => { if (!data.session) render(); });
render();
