// Interpreta frases como "almoço amanhã na churrascaria x 12h".
const W = (s) => new RegExp('(?<![\\p{L}\\d])' + s + '(?![\\p{L}\\d])', 'iu');
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const DIAS = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 };
const sem = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cap = (s) => s.replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

export function interpretar(texto, agora = new Date()) {
  let rest = ' ' + texto.trim() + ' ';
  let hora = null, data = null;
  const pegar = (re) => { const m = rest.match(re); if (m) rest = rest.replace(m[0], ' '); return m; };

  let m = pegar(/\s(?:às|as)?\s*(\d{1,2})\s*(?::|h)\s*(\d{2})?(?![\d/])/i)
       || pegar(/\s(?:às|as)\s+(\d{1,2})(?![\d/:h])/i)
       || pegar(/\s(\d{1,2})\s*horas?(?![\p{L}])/iu);
  if (m) hora = [parseInt(m[1], 10), m[2] ? parseInt(m[2], 10) : 0];
  else if (pegar(W('meio[- ]dia'))) hora = [12, 0];
  const tarde = pegar(W('(?:da|de|à|a) (?:tarde|noite)'));
  pegar(W('da manhã'));
  if (hora && tarde && hora[0] < 12) hora[0] += 12;
  if (hora && (hora[0] > 23 || hora[1] > 59)) hora = null;

  const base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const soma = (n) => { const d = new Date(base); d.setDate(d.getDate() + n); return d; };
  const MES = 'janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez';
  const NM = { jan: 0, fev: 1, mar: 2, abr: 3, mai: 4, jun: 5, jul: 6, ago: 7, set: 8, out: 9, nov: 10, dez: 11 };
  const SEMRE = '(?:(?:pr[óo]xim[oa]|est[ae]|nest[ae])\\s+)?(domingo|segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado)(?:-feira)?(?:\\s+que vem)?';
  if (pegar(W('depois de amanh[ãa]'))) data = soma(2);
  else if (pegar(W('amanh[ãa]'))) data = soma(1);
  else if (pegar(W('hoje'))) data = soma(0);
  else if ((m = pegar(W('(?:dia\\s+)?(\\d{1,2})\\s*(?:de\\s+)?(' + MES + ')\\.?(?:\\s*(?:de\\s+)?(\\d{4}))?')))) {
    const a = m[3] ? parseInt(m[3], 10) : base.getFullYear();
    data = new Date(a, NM[sem(m[2]).slice(0, 3)], parseInt(m[1], 10));
    if (!m[3] && data < base) data.setFullYear(a + 1);
  } else if ((m = pegar(W('(?:daqui a|daqui|em)\\s+(\\d{1,3})\\s+(dias?|semanas?|m[eê]s|meses)')))) {
    const n = parseInt(m[1], 10), u = sem(m[2]);
    if (u.startsWith('dia')) data = soma(n);
    else if (u.startsWith('sem')) data = soma(7 * n);
    else { data = new Date(base); data.setMonth(data.getMonth() + n); }
  } else if (pegar(W('(?:pr[óo]xima semana|semana que vem)'))) data = soma(7);
  else if ((m = pegar(W(SEMRE)))) {
    const alvo = DIAS[sem(m[1])]; let d = (alvo - base.getDay() + 7) % 7; if (d === 0) d = 7; data = soma(d);
  } else if ((m = pegar(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d/])/))) {
    let a = m[3] ? parseInt(m[3], 10) : base.getFullYear(); if (a < 100) a += 2000;
    data = new Date(a, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
    if (!m[3] && data < base) data.setFullYear(a + 1);
  } else if ((m = pegar(W('dia (\\d{1,2})')))) {
    const dd = parseInt(m[1], 10); let mes = base.getMonth();
    if (dd < base.getDate()) mes += 1;
    data = new Date(base.getFullYear(), mes, dd);
  }
  if (data) pegar(W(SEMRE)); // tira o dia da semana que sobrou (ex.: "sexta 6 de janeiro")

  let limpo = rest.replace(/\s+/g, ' ').trim();
  limpo = limpo.replace(/\s+(de|do|da|para|às|as|a|dia|em|na|no)$/i, '').replace(/^(de|do|da|para|às|as|a)\s+/i, '');
  const p = limpo.match(/^(.*?)\s+(?:na|no|nas|nos|em|numa|num)\s+(.+)$/i);
  let titulo = p ? p[1] : limpo, local = p ? p[2] : '';
  titulo = titulo.replace(/\s+(de|do|da|para|às|as|a|dia)$/i, '');
  titulo = titulo ? titulo[0].toUpperCase() + titulo.slice(1) : '';
  local = cap(local).replace(/\b(De|Da|Do|Dos|Das|E)\b/g, (x) => x.toLowerCase());
  return {
    titulo, local,
    data: ymd(data || base),
    hora: hora ? pad(hora[0]) + ':' + pad(hora[1]) : '',
  };
}
