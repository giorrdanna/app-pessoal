// Módulos: Notas, Gastos, Treino e Estudos.
const GCATS = ['Alimentação', 'Transporte', 'Lazer', 'Saúde', 'Casa', 'Outros'];
const GCOR = { 'Alimentação': 'var(--ac)', 'Transporte': 'var(--gn)', 'Lazer': 'var(--blt)', 'Saúde': '#8A5A2B', 'Casa': '#6B3F7A', 'Outros': 'var(--mu)' };
const KW = [
  ['Alimentação', /almo[çc]o|jantar|caf[eé]|lanche|mercado|restaurante|padaria|pizza|ifood|comida|churrasc|feira/],
  ['Transporte', /uber|\b99\b|[oô]nibus|gasolina|combust|estacionamento|metr[oô]|passagem|t[aá]xi/],
  ['Lazer', /cinema|\bbar\b|show|viagem|festa|jogo|netflix|spotify|streaming/],
  ['Saúde', /farm[aá]cia|rem[eé]dio|consulta|dentista|academia|exame|m[eé]dico/],
  ['Casa', /\bluz\b|[aá]gua|aluguel|internet|condom[ií]nio|\bg[aá]s\b|limpeza/],
];
const STAT = [['a_fazer', 'A fazer'], ['estudando', 'Estudando'], ['revisar', 'Revisar'], ['concluido', 'Concluído']];
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const SEMANA = [1, 2, 3, 4, 5, 6, 0];

export function interpretarGasto(txt) {
  const l = txt.toLowerCase();
  const m = l.match(/(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);
  let valor = '';
  if (m) { let n = m[1]; n = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(n) ? n.replace(/\./g, '').replace(',', '.') : n.replace(',', '.'); valor = String(parseFloat(n)); }
  const tipo = /recebi|receita|sal[áa]rio|entrada|ganhei|recebimento/.test(l) ? 'receita' : 'gasto';
  let d = m ? txt.replace(m[1], ' ') : txt;
  d = d.replace(/r\$/ig, ' ').replace(/\b(reais|real)\b/ig, ' ').replace(/^\s*(gastei|paguei|comprei|recebi|ganhei)\s*/i, '');
  for (let i = 0; i < 2; i++) d = d.replace(/^\s*(no|na|em|de|do|da|com|para|pra|num|numa|um|uma)\s+/i, '');
  d = d.replace(/\s+/g, ' ').trim();
  d = d ? d[0].toUpperCase() + d.slice(1) : (tipo === 'receita' ? 'Receita' : 'Gasto');
  let categoria = 'Outros';
  for (const [c, re] of KW) if (re.test(d.toLowerCase())) { categoria = c; break; }
  return { tipo, valor, descricao: d, categoria };
}

export function criarModulos({ sb, S, esc, render, erro, ymd }) {
  const M = S.m = { listas: [], itens: [], lanc: [], treinos: [], exs: [], trilhas: [], tops: [], erro: '', g: null, treinoSel: null, novo: false, ntDias: [], trilhaSel: null };
  const brl = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const ok = (r) => { if (r.error) throw r.error; return r; };
  const val = (id) => document.getElementById(id)?.value ?? '';
  const tentar = async (fn) => { try { await fn(); await carregar(); render(); } catch (e) { erro(e); } };

  async function carregar() {
    const o = (t, c) => sb.from(t).select('*').order(c);
    const r = await Promise.all([o('notas_listas', 'criado_em'), o('notas_itens', 'criado_em'), sb.from('lancamentos').select('*').order('data', { ascending: false }).order('criado_em', { ascending: false }), o('treinos', 'criado_em'), o('exercicios', 'criado_em'), o('trilhas', 'criado_em'), o('topicos', 'criado_em')]);
    M.erro = (r.find((x) => x.error) || {}).error?.message || '';
    [M.listas, M.itens, M.lanc, M.treinos, M.exs, M.trilhas, M.tops] = r.map((x) => x.data || []);
    if (!M.erro && !M.listas.length && !localStorage.getItem('seedNotas')) {
      localStorage.setItem('seedNotas', '1');
      await sb.from('notas_listas').insert([{ nome: 'Lista de mercado', tipo: 'mercado' }, { nome: 'Wishlist', tipo: 'wishlist' }]);
      M.listas = (await sb.from('notas_listas').select('*').order('criado_em')).data || [];
    }
  }
  const falta = () => `<div class="card"><div class="sc">Falta preparar o banco</div><p>Rode o script <b>3-modulos.sql</b> no SQL Editor do Supabase e abra o app de novo.</p><p class="mu">${esc(M.erro)}</p></div>`;
  const chip = (on, a, extra, t) => `<button type="button" class="chip ${on ? 'on' : ''}" data-a="${a}" ${extra}>${t}</button>`;
  const vazio = (t) => `<p class="mu">${t}</p>`;

  /* ---------- Notas ---------- */
  const notas = () => {
    if (M.erro) return falta();
    const form = '<form class="qa" data-f="nlista"><input name="n" placeholder="Nova lista (ex.: Farmácia)" aria-label="Nova lista" autocomplete="off"><button class="enviar" aria-label="Criar lista">+</button></form>';
    return form + (M.listas.map((l) => {
      const its = M.itens.filter((i) => i.lista_id === l.id);
      return `<div class="card ${l.tipo === 'mercado' ? 'verde' : ''}"><div class="sp"><div class="sc">${esc(l.nome)}</div><button class="chk" data-a="nexcl" data-id="${l.id}" aria-label="Excluir lista ${esc(l.nome)}">×</button></div>
      ${its.map((i) => `<div class="sp ${i.feito ? 'feito' : ''}"><button class="chk" data-a="nchk" data-id="${i.id}" aria-label="${i.feito ? 'Desmarcar' : 'Marcar'} ${esc(i.texto)}"><span></span></button><span class="${i.feito ? 'riscado' : ''}" style="flex:1">${esc(i.texto)}</span><button class="chk" data-a="nitdel" data-id="${i.id}" aria-label="Remover ${esc(i.texto)}">×</button></div>`).join('')}
      <form class="qa" data-f="nitem" data-id="${l.id}"><input name="n" placeholder="Adicionar item" aria-label="Adicionar item a ${esc(l.nome)}" autocomplete="off"><button class="enviar" aria-label="Adicionar">+</button></form></div>`;
    }).join('') || vazio('Nenhuma lista ainda.'));
  };

  /* ---------- Gastos ---------- */
  const formG = () => {
    const g = M.g;
    return `<div class="card verde"><div class="chips">${chip(g.tipo === 'gasto', 'gtipo', 'data-v="gasto"', 'Gasto')}${chip(g.tipo === 'receita', 'gtipo', 'data-v="receita"', 'Recebimento')}</div>
    <div class="linha" style="margin-top:10px"><label class="campo"><span>Valor (R$)</span><input id="g-valor" inputmode="decimal" value="${esc(g.valor)}"></label><label class="campo"><span>Data</span><input id="g-data" type="date" value="${esc(g.data)}"></label></div>
    <label class="campo" style="margin-top:10px"><span>Descrição</span><input id="g-desc" value="${esc(g.descricao)}"></label>
    <div class="chips" style="margin:10px 0">${GCATS.map((c) => chip(g.categoria === c, 'gcat', `data-v="${c}"`, c)).join('')}</div>
    <p class="msg" role="status">${esc(S.msg)}</p>
    <div class="linha"><button class="btn vazio" data-a="gcancel">Cancelar</button><button class="btn verde" data-a="gsalvar">Salvar</button></div></div>`;
  };
  const gastos = () => {
    if (M.erro) return falta();
    const mes = ymd(new Date()).slice(0, 7), doMes = M.lanc.filter((x) => x.data.startsWith(mes));
    const soma = (t) => doMes.filter((x) => x.tipo === t).reduce((a, x) => a + Number(x.valor), 0);
    const rec = soma('receita'), gas = soma('gasto');
    const porCat = GCATS.map((c) => [c, doMes.filter((x) => x.tipo === 'gasto' && x.categoria === c).reduce((a, x) => a + Number(x.valor), 0)]).filter((x) => x[1] > 0);
    const barras = porCat.map(([c, v]) => { const p = Math.round(v / gas * 100); return `<div style="font-size:13px;display:flex;justify-content:space-between"><span>${c}</span><span class="mu">${brl(v)} · ${p}%</span></div><div style="height:9px;border-radius:5px;background:var(--bg);margin:3px 0 8px"><div style="width:${p}%;height:9px;border-radius:5px;background:${GCOR[c]}"></div></div>`; }).join('');
    return `<div class="card"><div class="rot">✦ Lançar gasto ou recebimento</div><form class="qa" data-f="gasto"><input name="t" placeholder="Ex.: gastei 40 no almoço" aria-label="Lançar gasto" autocomplete="off"><button class="enviar" aria-label="Interpretar">➤</button></form></div>
    ${M.g ? formG() : '<button class="btn vazio" data-a="gnovo">Novo lançamento</button>'}
    <div class="card"><div class="sp"><span>Recebido <b style="color:var(--gn)">${brl(rec)}</b></span><span>Gasto <b style="color:var(--ac)">${brl(gas)}</b></span></div>${barras || '<p class="mu">Sem gastos neste mês.</p>'}</div>
    <div class="group">✦ Últimos lançamentos</div>
    ${M.lanc.slice(0, 8).map((x) => `<div class="item" style="cursor:default"><div class="tx" style="padding-left:8px"><b>${esc(x.descricao)}</b><small>${esc(x.categoria)} · ${x.data.split('-').reverse().join('/')}</small></div><b style="color:${x.tipo === 'receita' ? 'var(--gn)' : 'var(--ac)'}">${x.tipo === 'receita' ? '+' : '−'} ${brl(x.valor)}</b><button class="chk" data-a="gdel" data-id="${x.id}" aria-label="Excluir ${esc(x.descricao)}">×</button></div>`).join('') || vazio('Nenhum lançamento ainda.')}`;
  };
  const lerG = () => { if (!M.g) return; M.g.valor = val('g-valor'); M.g.descricao = val('g-desc'); M.g.data = val('g-data'); };

  /* ---------- Treino ---------- */
  const treino = () => {
    if (M.erro) return falta();
    const hoje = new Date().getDay(), doDia = M.treinos.find((t) => t.dias.includes(hoje));
    const sel = M.treinos.find((t) => t.id === M.treinoSel) || doDia || M.treinos[0];
    const ab = (n) => { n = n.replace(/^Treino\s*/i, ''); return n.length > 4 ? n.slice(0, 4) + '.' : n; };
    const semana = '<div class="semana">' + SEMANA.map((d) => `<div class="dia ${d === hoje ? 'on' : ''}">${DIAS[d]}<b style="font-size:14px">${esc(M.treinos.filter((t) => t.dias.includes(d)).map((t) => ab(t.nome)).join('/') || '—')}</b></div>`).join('') + '</div>';
    const exs = sel ? M.exs.filter((e) => e.treino_id === sel.id) : [];
    const card = sel ? `<div class="chips">${M.treinos.map((t) => chip(t.id === sel.id, 'tsel', `data-id="${t.id}"`, esc(t.nome))).join('')}</div>
    <div class="card"><div class="rot">✦ ${doDia && doDia.id === sel.id ? 'Treino de hoje' : 'Treino'}</div><div class="sc">${esc(sel.nome)}</div>${sel.descricao ? `<p class="mu" style="margin:2px 0 8px">${esc(sel.descricao)}</p>` : ''}
    ${exs.map((e) => `<div class="sp" style="border-bottom:1px dashed var(--mu)"><span>${esc(e.nome)}</span><span style="display:flex;align-items:center;gap:4px"><b style="color:var(--gn)">${esc(e.series || '')}</b><button class="chk" data-a="texdel" data-id="${e.id}" aria-label="Remover ${esc(e.nome)}">×</button></span></div>`).join('') || vazio('Sem exercícios ainda.')}
    <form class="linha" data-f="nexerc" data-id="${sel.id}" style="margin-top:8px;align-items:center"><label class="campo"><span>Exercício</span><input name="n" autocomplete="off"></label><label class="campo" style="flex:.6"><span>Séries</span><input name="s" placeholder="4×10" autocomplete="off"></label><button class="enviar" aria-label="Adicionar exercício">+</button></form>
    <div style="height:10px"></div><button class="btn vazio" style="width:100%" data-a="tdel" data-id="${sel.id}">Excluir este treino</button></div>` : vazio('Nenhum treino cadastrado ainda.');
    const novo = M.novo ? `<div class="card verde"><label class="campo"><span>Nome</span><input id="t-nome" placeholder="Treino A"></label><label class="campo" style="margin-top:10px"><span>Descrição</span><input id="t-desc" placeholder="Peito e tríceps"></label><div class="rot" style="margin:10px 0 6px">✦ Dias da semana</div><div class="chips">${SEMANA.map((d) => chip(M.ntDias.includes(d), 'tdia', `data-d="${d}"`, DIAS[d])).join('')}</div><p class="msg" role="status">${esc(S.msg)}</p><div class="linha" style="margin-top:10px"><button class="btn vazio" data-a="tnovo">Cancelar</button><button class="btn verde" data-a="tsalvar">Salvar</button></div></div>` : '<button class="btn" data-a="tnovo">Novo treino</button>';
    return semana + card + novo;
  };

  /* ---------- Estudos ---------- */
  const estudos = () => {
    if (M.erro) return falta();
    const sel = M.trilhas.find((t) => t.id === M.trilhaSel) || M.trilhas[0];
    const banner = `<div class="banner"><img src="mar.jpg" alt="" aria-hidden="true"><div class="veu"></div><div style="position:absolute;left:16px;top:14px;font-size:12px;letter-spacing:1.5px">✦ TRILHA ATUAL</div><div class="sc" style="position:absolute;left:16px;top:32px;font-size:30px">${esc(sel ? sel.nome : 'Nenhuma trilha')}</div></div>`;
    const novaTr = '<form class="qa" data-f="ntrilha"><input name="n" placeholder="Nova trilha (ex.: Machine Learning)" aria-label="Nova trilha" autocomplete="off"><button class="enviar" aria-label="Criar trilha">+</button></form>';
    if (!sel) return banner + novaTr + vazio('Crie sua primeira trilha de estudos.');
    const tops = M.tops.filter((t) => t.trilha_id === sel.id), n = tops.length, c = tops.filter((t) => t.status === 'concluido').length, pct = n ? Math.round(c / n * 100) : 0;
    const cont = (s) => tops.filter((t) => t.status === s).length;
    return banner + `<div class="chips">${M.trilhas.map((t) => chip(t.id === sel.id, 'esel', `data-id="${t.id}"`, esc(t.nome))).join('')}</div>${novaTr}
    <div class="card verde"><div class="sp"><span>Progresso</span><b>${pct}%</b></div><div style="height:12px;border-radius:6px;background:var(--bg);margin:4px 0 10px"><div style="width:${pct}%;height:12px;border-radius:6px;background:var(--gn)"></div></div>
    ${tops.map((t) => `<div class="sp"><span style="flex:1;min-width:0;overflow-wrap:anywhere" class="${t.status === 'concluido' ? 'riscado' : ''}">${esc(t.nome)}</span><button class="chip ${t.status === 'concluido' ? 'on' : ''}" data-a="etop" data-id="${t.id}" aria-label="Mudar status de ${esc(t.nome)}">${STAT.find((s) => s[0] === t.status)[1]}</button><button class="chk" data-a="etopdel" data-id="${t.id}" aria-label="Remover ${esc(t.nome)}">×</button></div>`).join('') || vazio('Sem tópicos ainda.')}
    <form class="qa" data-f="ntopico" data-id="${sel.id}"><input name="n" placeholder="Novo tópico" aria-label="Novo tópico" autocomplete="off"><button class="enviar" aria-label="Adicionar tópico">+</button></form></div>
    <div class="linha"><div class="campo"><span>A fazer · Estudando</span><b>${cont('a_fazer')} · ${cont('estudando')}</b></div><div class="campo"><span>Revisar · Concluídos</span><b>${cont('revisar')} · ${cont('concluido')}</b></div></div>
    <button class="btn vazio" data-a="edel" data-id="${sel.id}">Excluir esta trilha</button>`;
  };

  /* ---------- ações ---------- */
  const acoes = {
    nchk(b) { const i = M.itens.find((x) => x.id === b.dataset.id); tentar(async () => ok(await sb.from('notas_itens').update({ feito: !i.feito }).eq('id', i.id))); },
    nitdel(b) { tentar(async () => ok(await sb.from('notas_itens').delete().eq('id', b.dataset.id))); },
    nexcl(b) { if (confirm('Excluir esta lista e seus itens?')) tentar(async () => ok(await sb.from('notas_listas').delete().eq('id', b.dataset.id))); },
    gnovo() { M.g = { tipo: 'gasto', valor: '', descricao: '', categoria: 'Outros', data: ymd(new Date()) }; S.msg = ''; render(); },
    gtipo(b) { lerG(); M.g.tipo = b.dataset.v; render(); },
    gcat(b) { lerG(); M.g.categoria = b.dataset.v; render(); },
    gcancel() { M.g = null; S.msg = ''; render(); },
    gsalvar() {
      lerG(); const g = M.g, v = parseFloat(String(g.valor).replace(',', '.'));
      if (!(v > 0) || !g.descricao.trim()) { S.msg = 'Informe um valor e uma descrição.'; return render(); }
      tentar(async () => { ok(await sb.from('lancamentos').insert({ tipo: g.tipo, valor: v, descricao: g.descricao.trim(), categoria: g.categoria, data: g.data || ymd(new Date()) })); M.g = null; S.msg = ''; });
    },
    gdel(b) { if (confirm('Excluir este lançamento?')) tentar(async () => ok(await sb.from('lancamentos').delete().eq('id', b.dataset.id))); },
    tsel(b) { M.treinoSel = b.dataset.id; render(); },
    tnovo() { M.novo = !M.novo; M.ntDias = []; S.msg = ''; render(); },
    tdia(b) { M.ntNome = val('t-nome'); M.ntDesc = val('t-desc'); const d = +b.dataset.d; M.ntDias = M.ntDias.includes(d) ? M.ntDias.filter((x) => x !== d) : [...M.ntDias, d]; render(); document.getElementById('t-nome').value = M.ntNome; document.getElementById('t-desc').value = M.ntDesc; },
    tsalvar() {
      const nome = val('t-nome').trim(); if (!nome) { S.msg = 'Dê um nome ao treino.'; return render(); }
      tentar(async () => { const r = ok(await sb.from('treinos').insert({ nome, descricao: val('t-desc').trim() || null, dias: M.ntDias }).select('id').single()); M.treinoSel = r.data.id; M.novo = false; S.msg = ''; });
    },
    tdel(b) { if (confirm('Excluir este treino?')) tentar(async () => { ok(await sb.from('treinos').delete().eq('id', b.dataset.id)); M.treinoSel = null; }); },
    texdel(b) { tentar(async () => ok(await sb.from('exercicios').delete().eq('id', b.dataset.id))); },
    esel(b) { M.trilhaSel = b.dataset.id; render(); },
    etop(b) { const t = M.tops.find((x) => x.id === b.dataset.id), k = STAT.map((s) => s[0]); tentar(async () => ok(await sb.from('topicos').update({ status: k[(k.indexOf(t.status) + 1) % 4] }).eq('id', t.id))); },
    etopdel(b) { tentar(async () => ok(await sb.from('topicos').delete().eq('id', b.dataset.id))); },
    edel(b) { if (confirm('Excluir esta trilha e seus tópicos?')) tentar(async () => { ok(await sb.from('trilhas').delete().eq('id', b.dataset.id)); M.trilhaSel = null; }); },
  };

  function submit(f, form) {
    const q = (n) => (form.elements[n]?.value || '').trim(), id = form.dataset.id;
    const map = {
      nlista: () => q('n') && sb.from('notas_listas').insert({ nome: q('n'), tipo: 'lista' }),
      nitem: () => q('n') && sb.from('notas_itens').insert({ lista_id: id, texto: q('n') }),
      nexerc: () => q('n') && sb.from('exercicios').insert({ treino_id: id, nome: q('n'), series: q('s') || null }),
      ntrilha: () => q('n') && sb.from('trilhas').insert({ nome: q('n') }).select('id').single().then((r) => { if (r.data) M.trilhaSel = r.data.id; return r; }),
      ntopico: () => q('n') && sb.from('topicos').insert({ trilha_id: id, nome: q('n') }),
    };
    if (f === 'gasto') { const t = q('t'); if (!t) return true; M.g = { ...interpretarGasto(t), data: ymd(new Date()) }; S.msg = ''; render(); return true; }
    if (!map[f]) return false;
    const p = map[f](); if (p) tentar(async () => ok(await p));
    return true;
  }
  return { telas: { notas, gastos, treino, estudos }, acoes, carregar, submit };
}
