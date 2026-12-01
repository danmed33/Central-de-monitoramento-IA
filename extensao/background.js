// Meu Consumo de IA — coleta em segundo plano.
// Claude e ChatGPT: consultados a cada 5 minutos com o login que já está no navegador.
// Lovable: capturado quando a própria página do Lovable carrega os créditos (ver lovable-main.js).

const INTERVAL_MIN = 5;
const HISTORY_DAYS = 8;

const LOVABLE_EVERY_MIN = 15;

function setupAlarms() {
  chrome.alarms.create('refresh', { periodInMinutes: INTERVAL_MIN });
  chrome.alarms.create('lovable', { periodInMinutes: LOVABLE_EVERY_MIN });
}
chrome.runtime.onInstalled.addListener(() => { setupAlarms(); refreshAll(); refreshLovable(); });
chrome.runtime.onStartup.addListener(() => { setupAlarms(); refreshAll(); refreshLovable(); });
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === 'refresh') refreshAll();
  if (a.name === 'lovable') refreshLovable();
});

// Lovable não tem como ser consultado direto: se o site não estiver aberto,
// abre o painel do Lovable numa janela minimizada, espera a página carregar
// os créditos (capturados por lovable-main.js) e fecha a janela.
let lovableWaiter = null;
async function refreshLovable(force = false) {
  try {
    const open = await chrome.tabs.query({ url: 'https://lovable.dev/*' });
    if (open.length && !force) {
      // já tem uma aba do Lovable: pede a ela para recarregar os créditos
      return;
    }
    const prev = (await chrome.storage.local.get('lovable')).lovable;
    if (!force && prev && prev.updatedAt && Date.now() - prev.updatedAt < (LOVABLE_EVERY_MIN - 1) * 60000) return;
    const win = await chrome.windows.create({ url: 'https://lovable.dev/dashboard', state: 'minimized', focused: false });
    await new Promise((resolve) => {
      const t = setTimeout(resolve, 30000);
      lovableWaiter = () => { clearTimeout(t); setTimeout(resolve, 1500); };
    });
    lovableWaiter = null;
    try { await chrome.windows.remove(win.id); } catch (_) {}
  } catch (e) {
    lovableWaiter = null;
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'refresh') {
    refreshAll().then(() => sendResponse({ ok: true }));
    if (msg.lovable) refreshLovable(true);
    return true;
  }
  if (msg && msg.type === 'lovable-capture') {
    saveLovable(msg.url, msg.body).then(() => {
      if (lovableWaiter && msg.url.includes('credit-balance')) lovableWaiter();
      sendResponse({ ok: true });
    });
    return true;
  }
});

async function refreshAll() {
  await Promise.allSettled([refreshClaude(), refreshChatGPT()]);
  await chrome.storage.local.set({ lastCheck: Date.now(), intervalMin: INTERVAL_MIN });
}

async function save(key, data) {
  const now = Date.now();
  const store = await chrome.storage.local.get([key, 'history']);
  const history = store.history || [];
  const prev = store[key];
  // Se a leitura falhar, mantém o último número bom e marca o erro.
  const entry = data.ok ? { ...data, updatedAt: now, checkedAt: now }
    : (prev && prev.ok ? { ...prev, error: data.error, checkedAt: now, stale: true } : { ...data, checkedAt: now });
  await chrome.storage.local.set({ [key]: entry });
  if (data.ok) {
    history.push({ k: key, t: now, s: data.sample || null });
    const cut = now - HISTORY_DAYS * 864e5;
    await chrome.storage.local.set({ history: history.filter((h) => h.t >= cut) });
  }
}

async function getJSON(url, opts = {}) {
  const r = await fetch(url, { credentials: 'include', ...opts });
  if (r.status === 401 || r.status === 403) throw new Error('login');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

// ---------- Claude ----------
async function refreshClaude() {
  try {
    const orgs = await getJSON('https://claude.ai/api/organizations');
    const list = Array.isArray(orgs) ? orgs : [];
    const org = list.find((o) => (o.capabilities || []).includes('chat')) || list[0];
    if (!org) throw new Error('sem organização');
    const u = await getJSON(`https://claude.ai/api/organizations/${org.uuid}/usage`);
    const win = (w, secs) => w ? {
      usedPct: pct(w.utilization),
      resetAt: w.resets_at ? Date.parse(w.resets_at) : null,
      windowSecs: secs,
    } : null;
    const data = {
      ok: true,
      plan: org.rate_limit_tier || org.billing_type || null,
      session: win(u.five_hour, 5 * 3600),
      weekly: win(u.seven_day, 7 * 86400),
    };
    data.sample = { s: data.session && data.session.usedPct, w: data.weekly && data.weekly.usedPct };
    await save('claude', data);
  } catch (e) {
    await save('claude', { ok: false, error: e.message === 'login' ? 'Entre no claude.ai neste navegador' : 'Não consegui ler (' + e.message + ')' });
  }
}

// ---------- ChatGPT / Codex ----------
async function refreshChatGPT() {
  try {
    const s = await getJSON('https://chatgpt.com/api/auth/session');
    if (!s || !s.accessToken) throw new Error('login');
    const u = await getJSON('https://chatgpt.com/backend-api/wham/usage', {
      headers: { Authorization: 'Bearer ' + s.accessToken },
    });
    const rl = u.rate_limit || {};
    const win = (w) => w ? {
      usedPct: pct(w.used_percent),
      resetAt: w.reset_at ? w.reset_at * 1000 : (w.reset_after_seconds != null ? Date.now() + w.reset_after_seconds * 1000 : null),
      windowSecs: w.limit_window_seconds || null,
    } : null;
    const data = {
      ok: true,
      plan: u.plan_type || null,
      session: win(rl.primary_window),
      weekly: win(rl.secondary_window),
      limitReached: !!rl.limit_reached,
      credits: u.credits ? Number(u.credits.balance) || 0 : null,
    };
    data.sample = { s: data.session && data.session.usedPct, w: data.weekly && data.weekly.usedPct };
    await save('chatgpt', data);
  } catch (e) {
    await save('chatgpt', { ok: false, error: e.message === 'login' ? 'Entre no chatgpt.com neste navegador' : 'Não consegui ler (' + e.message + ')' });
  }
}

// ---------- Lovable ----------
// Recebe a resposta que a própria página do Lovable buscou. O formato não é público,
// então procuramos os campos de saldo por nome e guardamos a resposta crua para ajuste.
async function saveLovable(url, body) {
  const prev = (await chrome.storage.local.get('lovable')).lovable || {};
  const raw = { ...(prev.raw || {}) };
  const kind = url.includes('credit-balance') ? 'balance' : url.includes('user-monthly-usage') ? 'monthly' : 'other';
  raw[kind] = body;
  const data = { ...prev, ok: true, raw };
  if (kind === 'balance') {
    // Campos são procurados pelo caminho completo (ex.: "daily.remaining").
    const nums = [], dates = [];
    walk(body, (k, v, path) => {
      if (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(+v) && !/^\d{4}-/.test(v))) nums.push({ path, n: +v });
      const t = /(_at|date|time|reset|renew|refill|end|expir)/i.test(k) ? toTime(v) : null;
      if (t && t > Date.now()) dates.push({ path, t });
    });
    const pick = (res, not) => { const h = nums.find((x) => res.every((r) => r.test(x.path)) && !(not && not.test(x.path))); return h ? h.n : null; };
    const LEFT = /(remaining|left|available|balance)/i;
    const daily = pick([/daily|day/i, LEFT]);
    const dailyLimit = pick([/daily|day/i, /(limit|total|grant|max|allowance|cap)/i], LEFT);
    const monthly = pick([/month|plan|subscription/i, LEFT], /daily|day/i);
    const total = pick([LEFT], /daily|day/i);
    // O "total" do Lovable inclui os diários: o saldo do mês é o total menos os diários.
    data.daily = daily;
    data.dailyLimit = dailyLimit && dailyLimit > 0 && dailyLimit <= 50 ? dailyLimit : 5;
    data.remaining = monthly != null ? monthly : (total != null ? +(total - (daily || 0)).toFixed(2) : null);
    const ml = pick([/month|plan|subscription/i, /(limit|total|grant|allowance|credits)$/i], new RegExp(LEFT.source + '|daily|day', 'i'));
    data.monthlyLimit = ml && ml > data.dailyLimit ? ml : null;
    // Datas: a próxima em até 26h é a renovação dos diários; depois disso, a do mês.
    dates.sort((a, b) => a.t - b.t);
    const dailyD = dates.find((d) => /daily|day/i.test(d.path)) || dates.find((d) => d.t - Date.now() <= 26 * 3600e3);
    const monthD = dates.find((d) => !/daily|day/i.test(d.path) && d.t - Date.now() > 26 * 3600e3);
    data.dailyResetAt = dailyD ? dailyD.t : nextUtcMidnight();
    data.renewAt = monthD ? monthD.t : (prev.renewAt && prev.renewAt - Date.now() > 26 * 3600e3 ? prev.renewAt : null);
    data.sample = { r: data.remaining };
  }
  data.capturedFrom = 'página do Lovable';
  await save('lovable', data);
}

function walk(obj, fn, path = '') {
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      fn(k, v, path ? path + '.' + k : k);
      walk(v, fn, path ? path + '.' + k : k);
    }
  }
}
function findNumber(obj, patterns) {
  for (const re of patterns) {
    let hit = null;
    walk(obj, (k, v) => {
      if (hit == null && re.test(k) && (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(+v)))) hit = +v;
    });
    if (hit != null) return hit;
  }
  return null;
}
function findValue(obj, patterns) {
  for (const re of patterns) {
    let hit = null;
    walk(obj, (k, v) => { if (hit == null && re.test(k) && (typeof v === 'string' || typeof v === 'number')) hit = v; });
    if (hit != null) return hit;
  }
  return null;
}
function nextUtcMidnight() {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}
function toTime(v) {
  if (typeof v === 'number') return v < 1e12 ? v * 1000 : v;
  const t = Date.parse(v);
  return isNaN(t) ? null : t;
}
function pct(v) {
  if (v == null || isNaN(+v)) return null;
  return Math.max(0, Math.min(100, +v));
}
