const $ = (s) => document.querySelector(s);
if (new URLSearchParams(location.search).get('tab')) document.body.classList.add('tab');

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function dur(ms) {
  if (ms == null) return '—';
  if (ms <= 0) return 'agora';
  const m = Math.round(ms / 60000);
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${mm}m`;
  return `${mm}m`;
}
function ago(t) {
  if (!t) return 'nunca';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  return h < 48 ? `há ${h} h` : `há ${Math.round(h / 24)} dias`;
}
function barColor(used) {
  if (used >= 85) return 'var(--bad)';
  if (used >= 60) return 'var(--warn)';
  return 'var(--blue)';
}
const hhmm = (t) => t ? new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—';
function segs(fillPct, markPct, hot, n = 20) {
  const wrap = el('div', 'segs');
  wrap.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  const on = Math.round((fillPct / 100) * n);
  if (hot == null) hot = fillPct >= 85;
  for (let i = 0; i < n; i++) wrap.append(el('i', i < on ? 'on' + (hot ? ' hot' : '') : ''));
  if (markPct != null) { const m = el('span', 'mark'); m.style.left = `calc(${markPct}% - 1px)`; m.title = 'Onde você estaria num ritmo constante'; wrap.append(m); }
  return wrap;
}
const pad2 = (n) => String(n).padStart(2, '0');
function durCode(ms) {
  if (ms == null) return '--';
  if (ms <= 0) return 'agora';
  const m = Math.round(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  return d ? `${pad2(d)}d ${pad2(h)}h` : `${pad2(h)}h ${pad2(mm)}m`;
}
const fmtNum = (n) => n == null ? '—' : (Math.round(n * 10) / 10).toLocaleString('pt-BR');

// One usage window (5h or weekly), in the style of the GeekMagic monitor
function windowBox(label, w) {
  const box = el('div', 'win');
  if (!w || w.usedPct == null) { box.append(el('div', 'msg', `${label}: sem dados`)); return box; }
  const now = Date.now();
  const used = w.usedPct;
  const remainingMs = w.resetAt ? w.resetAt - now : null;
  const winMs = w.windowSecs ? w.windowSecs * 1000 : null;
  const elapsedPct = winMs && remainingMs != null ? Math.max(0, Math.min(100, (1 - remainingMs / winMs) * 100)) : null;

  const r1 = el('div', 'row1');
  r1.append(el('span', 'label', label), el('span', 'big', Math.round(used) + '%'));
  const bar = segs(used, elapsedPct);

  const r2 = el('div', 'row2');
  r2.append(el('span', 'left', `${Math.max(0, Math.round(100 - used))}% livre`), el('span', 'reset', `renova em ${durCode(remainingMs)}`));

  const r3 = el('div', 'row3');
  if (elapsedPct != null) {
    const diff = used - elapsedPct;
    r3.append(el('span', 'chip ' + (diff > 0 ? 'alert' : 'ok'), diff > 0 ? `${Math.round(diff)}% acima do ritmo` : `${Math.round(-diff)}% de folga`));
    const elapsedMs = winMs - remainingMs;
    let lasts = true, msTo100 = null;
    if (used > 0 && elapsedMs > 0) { msTo100 = ((100 - used) / used) * elapsedMs; lasts = msTo100 >= remainingMs; }
    r3.append(el('span', 'out' + (lasts ? '' : ' alert'), lasts ? 'dura até renovar' : `esgota em ${durCode(msTo100)}`));
  }
  box.append(r1, bar, r2, r3);
  return box;
}

function card(name, color, letter, plan, d) {
  const c = el('section', 'card');
  const h = el('div', 'card-h');
  const lg = el('span', 'logo', letter);
  h.append(lg, el('b', null, name));
  if (plan) h.append(el('span', 'plan', plan));
  if (d && d.updatedAt) {
    const w = el('span', 'when' + (d.stale ? ' stale' : ''), (d.stale ? '⚠ ' : '') + 'lido ' + hhmm(d.updatedAt));
    if (!plan) w.style.marginLeft = 'auto';
    if (d.stale) w.title = d.error || 'A última verificação falhou; mostrando a leitura anterior';
    h.append(w);
  }
  c.append(h);
  return c;
}

function errorMsg(c, d, site) {
  const m = el('div', 'msg');
  m.append(document.createTextNode((d && d.error) || 'Ainda sem leitura. '));
  if (site) { m.append(' '); const a = el('a', null, 'Abrir ' + site); a.href = 'https://' + site; a.target = '_blank'; m.append(a); }
  c.append(m);
}

function lovableCard(d, history) {
  const c = card('Lovable', null, 'L', 'Pro', d);
  if (!d || !d.ok) {
    const m = el('div', 'msg', 'Os créditos são lidos quando você abre o Lovable. ');
    const a = el('a', null, 'Abrir lovable.dev'); a.href = 'https://lovable.dev/'; a.target = '_blank'; m.append(a);
    c.append(m); return c;
  }
  // ---- linha 1: créditos do mês ----
  const box = el('div', 'win credits');
  const r1 = el('div', 'row1');
  r1.append(el('span', 'label', 'Mês // créditos'), el('span', 'big', fmtNum(d.remaining)));
  box.append(r1);
  const monthLimit = d.monthlyLimit || 100;
  const left = d.remaining != null ? Math.max(0, Math.min(100, (d.remaining / monthLimit) * 100)) : 0;
  box.append(segs(left, null, left <= 15));
  const r2 = el('div', 'row2');
  r2.append(el('span', 'left', d.monthlyLimit ? `${fmtNum(d.remaining)} de ${fmtNum(monthLimit)} livres` : `${fmtNum(d.remaining)} livres no mês`),
    el('span', 'reset', d.renewAt ? `renova em ${durCode(d.renewAt - Date.now())}` : 'renova todo mês'));
  box.append(r2);
  // ritmo: créditos gastos por dia nas últimas capturas (até 3 dias)
  const pts = history.filter((h) => h.k === 'lovable' && h.s && h.s.r != null && h.t > Date.now() - 3 * 864e5);
  const r3 = el('div', 'row3');
  if (pts.length >= 2 && d.remaining != null) {
    const a = pts[0], b = pts[pts.length - 1];
    const perDay = (a.s.r - b.s.r) / ((b.t - a.t) / 864e5);
    if (perDay > 0.1) {
      const days = d.remaining / perDay;
      const lasts = d.renewAt ? Date.now() + days * 864e5 >= d.renewAt : true;
      r3.append(el('span', 'chip ' + (lasts ? 'ok' : 'alert'), `~${fmtNum(perDay)} por dia`), el('span', 'out' + (lasts ? '' : ' alert'), lasts ? 'dura até renovar' : `esgota em ${durCode(days * 864e5)}`));
    }
  }
  box.append(r3);
  c.append(box);

  // ---- linha 2: créditos diários ----
  const dayLimit = d.dailyLimit || 5;
  const dayBox = el('div', 'win');
  const d1 = el('div', 'row1');
  const big = el('span', 'big', d.daily != null ? fmtNum(d.daily) : '—');
  const of = el('span', 'of', ` /${fmtNum(dayLimit)}`);
  big.append(of);
  d1.append(el('span', 'label', `Diários // ${fmtNum(dayLimit)}`), big);
  dayBox.append(d1);
  const dayLeft = d.daily != null ? Math.max(0, Math.min(100, (d.daily / dayLimit) * 100)) : 0;
  dayBox.append(segs(dayLeft, null, d.daily != null && d.daily <= 1, Math.max(1, Math.min(20, Math.round(dayLimit)))));
  const d2 = el('div', 'row2');
  d2.append(el('span', 'left', d.daily != null ? `${fmtNum(d.daily)} livres hoje` : 'sem leitura'),
    el('span', 'reset', d.dailyResetAt ? `renova em ${durCode(d.dailyResetAt - Date.now())}` : 'renova todo dia'));
  dayBox.append(d2);
  const d3 = el('div', 'row3');
  if (d.daily != null) {
    const usedToday = Math.max(0, dayLimit - d.daily);
    d3.append(el('span', 'chip ' + (d.daily <= 0 ? 'alert' : 'ok'), d.daily <= 0 ? 'diários esgotados' : `usou ${fmtNum(usedToday)} hoje`),
      el('span', 'out', d.daily <= 0 ? 'agora gasta do mês' : 'gastos antes do mês'));
  }
  dayBox.append(d3);
  c.append(dayBox);
  c.append(el('div', 'msg', 'Lido a cada 15 min, ou na hora quando o lovable.dev está aberto.'));
  if (d.raw) {
    const det = el('details', 'raw'); det.append(el('summary', null, 'Dados brutos do Lovable (para ajuste)'), el('pre', null, JSON.stringify(d.raw, null, 1).slice(0, 4000)));
    c.append(det);
  }
  return c;
}

async function render() {
  const st = await chrome.storage.local.get(['claude', 'chatgpt', 'lovable', 'history', 'lastCheck', 'intervalMin']);
  const history = st.history || [];
  const cards = $('#cards');
  cards.replaceChildren();

  const tier = st.claude && st.claude.ok && st.claude.plan ? String(st.claude.plan) : '';
  const cl = card('Claude', null, 'C', /max/i.test(tier) ? 'Max' : /pro/i.test(tier) ? 'Pro' : null, st.claude);
  if (st.claude && st.claude.ok) cl.append(windowBox('Sessão // 5h', st.claude.session), windowBox('Semana // 7d', st.claude.weekly));
  else errorMsg(cl, st.claude, 'claude.ai');
  cards.append(cl);

  const gp = card('ChatGPT // Codex', null, 'G', st.chatgpt && st.chatgpt.ok ? st.chatgpt.plan : null, st.chatgpt);
  if (st.chatgpt && st.chatgpt.ok) gp.append(windowBox('Janela // 5h', st.chatgpt.session), windowBox('Semana // 7d', st.chatgpt.weekly));
  else errorMsg(gp, st.chatgpt, 'chatgpt.com');
  cards.append(gp);

  cards.append(lovableCard(st.lovable, history));

  // Header: last check time and health
  const iv = st.intervalMin || 5;
  const problems = [st.claude, st.chatgpt].filter((x) => !x || !x.ok || x.stale).length;
  const dot = $('#dot');
  dot.className = 'dot ' + (!st.lastCheck ? '' : problems ? 'warn' : 'ok');
  if (st.lastCheck) {
    const next = st.lastCheck + iv * 60000 - Date.now();
    $('#last').replaceChildren(
      document.createTextNode(`Última verificação ${hhmm(st.lastCheck)}`),
      el('span', 'rel', ` (${ago(st.lastCheck)})`),
      el('span', 'rel', next > 0 ? ` · próxima em ${dur(next)}` : ''));
  } else {
    $('#last').textContent = 'Aguardando primeira verificação';
  }
  $('#foot-l').textContent = `Claude + ChatGPT // a cada ${pad2(iv)} min`;
  $('#foot-r').textContent = `Lovable // a cada 15 min`;
}

$('#refresh').addEventListener('click', async () => {
  $('#refresh').textContent = '…';
  await chrome.runtime.sendMessage({ type: 'refresh', lovable: true });
  $('#refresh').textContent = '↻';
  render();
});
function tick() {
  const n = new Date();
  const c = document.getElementById('clock');
  if (c) c.textContent = `${pad2(n.getDate())}.${pad2(n.getMonth() + 1)}.${n.getFullYear()} // ${pad2(n.getHours())}:${pad2(n.getMinutes())}:${pad2(n.getSeconds())}`;
}
tick(); setInterval(tick, 1000);
chrome.storage.onChanged.addListener(render);
setInterval(render, 30000);
render();
