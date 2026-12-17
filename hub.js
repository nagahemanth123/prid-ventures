/* PRID ventures hub · customer view (every venture with a live mini site plan) and a staff dashboard across ventures.
   Layout files are read from the venture sites on the same origin; plot status and staff data from the PRID plot API. */
(function () {
  'use strict';
  const API = 'https://prid-plots.pages.dev/api/';
  const VENTURES = [
    { id: 'mythri', name: 'Mythri Enclave', layout: '/prid-ventures/mythri/data/layout.json', map: 'https://twothree.agency/mythri-3d/', tag: '3D view',
      staffMap: '/prid-ventures/mythri/admin/', buyers: '/prid-ventures/mythri/admin/staff.html' },
    { id: 'ekam', name: 'Ekam Residences', layout: '/ekam-residences/data/layout.json', map: 'https://twothree.agency/ekam-residences/',
      staffMap: '/ekam-residences/admin/', buyers: '/ekam-residences/admin/staff.html' },
    { id: 'pranava', name: 'Pranava Enclave', layout: '/pranava-enclave/data/layout.json', map: 'https://twothree.agency/pranava-enclave/',
      staffMap: '/pranava-enclave/admin/', buyers: '/pranava-enclave/admin/staff.html' },
  ];
  const waLink = () => 'https://wa.me/916363626204?text=' + encodeURIComponent(t('wa.msg'));
  const KEYS = ['prid.staff', 'prid.staff.mythri', 'prid.staff.ekam', 'prid.staff.pranava'];
  const REFRESH = 30000;
  // Staff tools exist only on the admin page (/prid-ventures/admin/); the public page never shows or reads a staff login.
  const ADMIN = document.documentElement.dataset.mode === 'admin';

  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = n => String(n ?? '').toUpperCase().trim();
  const num = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /* ---------- language (customer page only; the admin page stays English) ----------
     One choice for every PRID page on work.busyfox.in: localStorage "prid.lang", ?lang=te|en overrides it. */
  const DICT = {
    en: {
      'skip': 'Skip to content', 'lang.group': 'Language', 'brand.home': 'PRID ventures, home',
      'wa.btn': 'Enquire on WhatsApp', 'wa.msg': "Hi, I'm interested in plots at PRID ventures. Please share availability and price.",
      'title': 'PRID ventures · Prudhvi Raj Infra Developers',
      'h1': 'Our ventures', 'lede': 'Open a venture to see every plot with its size, facing and live status.',
      'k.available': 'Available', 'k.hold': 'On hold', 'k.sold': 'Sold',
      'sum.now': ({ n, v }) => `<b>${n}</b> plots available now across ${v}`, 'sum.all': ({ n }) => `all ${n} ventures`, 'sum.some': ({ n }) => `${n} ${n === 1 ? 'venture' : 'ventures'}`,
      'updated': ({ t }) => `Updated ${t}`, 'loading': 'Loading live availability…', 'live.off': 'Live availability is not loading right now.',
      'tag.3d': '3D view', 'plan.loading': 'Site plan loading', 'north': 'North',
      'plots': ({ n }) => plural(n, 'plot'), 'cents': ({ c }) => `${c} cents`,
      'avail.of': ({ n }) => `available of ${n}`,
      's.available': ({ n }) => `${n} available`, 's.hold': ({ n }) => `${n} on hold`, 's.sold': ({ n }) => `${n} sold`,
      'bar': ({ a, h, s }) => `${a} available, ${h} on hold, ${s} sold`,
      'card.off': 'Live availability is not loading right now. Open the map or ask us on WhatsApp.',
      'see': 'See plots', 'see.aria': ({ v }) => `See plots at ${v}`,
      'am.h': 'Every PRID venture comes with',
      'am.road': 'CC roads (30 ft)', 'am.drain': 'Underground drainage', 'am.bolt': 'Electricity', 'am.drop': 'Water supply',
      'am.arch': 'Grand entrance arch', 'am.wall': 'Compound wall', 'am.solar': 'Solar fencing', 'am.tree': 'Avenue plantation',
      'talk': 'Talk to us', 'call': 'Call', 'call.aria': ({ who, ph }) => `Call ${who}, ${ph}`,
      'vinod': 'Vinod Reddy', 'vishal': 'Vishal Reddy',
    },
    te: {
      'skip': 'కంటెంట్‌కి వెళ్ళండి', 'lang.group': 'భాష', 'brand.home': 'PRID ventures, హోమ్',
      'wa.btn': 'వాట్సాప్‌లో అడగండి', 'wa.msg': 'నమస్తే, PRID వెంచర్లలో ప్లాట్ల గురించి తెలుసుకోవాలి. ఏ ప్లాట్లు ఉన్నాయి, రేటు ఎంత, చెప్పండి.',
      'title': 'మా వెంచర్లు · PRID ventures',
      'h1': 'మా వెంచర్లు', 'lede': 'వెంచర్ ఓపెన్ చేస్తే ప్రతి ప్లాట్ సైజు, ఫేసింగ్, లైవ్ స్టేటస్ కనిపిస్తాయి.',
      'k.available': 'అందుబాటులో', 'k.hold': 'హోల్డ్‌లో', 'k.sold': 'అమ్ముడైనవి',
      'sum.now': ({ n, v }) => `${v} ఇప్పుడు <b>${n}</b> ప్లాట్లు అందుబాటులో ఉన్నాయి`, 'sum.all': ({ n }) => `మొత్తం ${n} వెంచర్లలో`, 'sum.some': ({ n }) => `${n} ${n === 1 ? 'వెంచర్‌లో' : 'వెంచర్లలో'}`,
      'updated': ({ t }) => `${t} కి అప్‌డేట్ అయింది`, 'loading': 'లైవ్ స్టేటస్ లోడ్ అవుతోంది…', 'live.off': 'లైవ్ స్టేటస్ ఇప్పుడు లోడ్ అవ్వట్లేదు.',
      'tag.3d': '3D వ్యూ', 'plan.loading': 'సైట్ ప్లాన్ లోడ్ అవుతోంది', 'north': 'ఉత్తరం',
      'plots': ({ n }) => `${n} ${n === 1 ? 'ప్లాట్' : 'ప్లాట్లు'}`, 'cents': ({ c }) => `${c} సెంట్లు`,
      'avail.of': ({ n }) => `అందుబాటులో · మొత్తం ${n}`,
      's.available': ({ n }) => `${n} అందుబాటులో`, 's.hold': ({ n }) => `${n} హోల్డ్‌లో`, 's.sold': ({ n }) => `${n} అమ్ముడైనవి`,
      'bar': ({ a, h, s }) => `${a} అందుబాటులో, ${h} హోల్డ్‌లో, ${s} అమ్ముడైనవి`,
      'card.off': 'లైవ్ స్టేటస్ ఇప్పుడు లోడ్ అవ్వట్లేదు. మ్యాప్ ఓపెన్ చేయండి, లేదా వాట్సాప్‌లో అడగండి.',
      'see': 'ప్లాట్లు చూడండి', 'see.aria': ({ v }) => `${v} లో ప్లాట్లు చూడండి`,
      'am.h': 'ప్రతి PRID వెంచర్‌లో ఉండేవి',
      'am.road': 'సీసీ రోడ్లు (30 అడుగులు)', 'am.drain': 'అండర్‌గ్రౌండ్ డ్రైనేజ్', 'am.bolt': 'కరెంట్', 'am.drop': 'వాటర్ సప్లై',
      'am.arch': 'గ్రాండ్ ఎంట్రన్స్ ఆర్చ్', 'am.wall': 'కాంపౌండ్ వాల్', 'am.solar': 'సోలార్ ఫెన్సింగ్', 'am.tree': 'అవెన్యూ ప్లాంటేషన్',
      'talk': 'మాతో మాట్లాడండి', 'call': 'కాల్ చేయండి', 'call.aria': ({ who, ph }) => `${who} గారికి కాల్ చేయండి, ${ph}`,
      'vinod': 'వినోద్ రెడ్డి', 'vishal': 'విశాల్ రెడ్డి',
    },
  };
  const TE_NAME = { mythri: 'మైత్రి ఎన్‌క్లేవ్', ekam: 'ఏకం రెసిడెన్సెస్', pranava: 'ప్రణవ ఎన్‌క్లేవ్' };
  const LANGS = ['en', 'te'];
  let LANG = 'en';
  if (!ADMIN) {
    const q = new URLSearchParams(location.search).get('lang');
    let saved = null; try { saved = localStorage.getItem('prid.lang'); } catch (e) { }
    if (LANGS.includes(q)) { LANG = q; try { localStorage.setItem('prid.lang', q); } catch (e) { } }
    else if (LANGS.includes(saved)) LANG = saved;
  }
  function t(k, vars) { const v = (DICT[LANG][k] ?? DICT.en[k]); return typeof v === 'function' ? v(vars || {}) : (v ?? k); }
  function applyStatic() {
    document.documentElement.lang = LANG;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      const k = el.dataset.i18nAria, who = el.dataset.who;
      el.setAttribute('aria-label', who ? t(k, { who: t(who), ph: el.dataset.ph }) : t(k));
    });
    document.querySelectorAll('#lang [data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    $('#enquire').href = waLink(); $('#hdrWa').href = waLink();
  }
  function setLang(l) {
    if (!LANGS.includes(l) || l === LANG) return;
    LANG = l; try { localStorage.setItem('prid.lang', l); } catch (e) { }
    const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); }
    // keep what the reader is looking at in place: Telugu lines are taller, so pin the block at the top of the screen
    const hdr = ($('.top') || {}).offsetHeight || 0, probe = document.elementFromPoint(innerWidth / 2, hdr + 24);
    const anchor = probe && probe.closest('.amen-grid li, .people li, .amen h2, .talk h2, .card, .intro, .key, .foot, .amen, .talk, .cards');
    const sig = el => el.tagName.toLowerCase() + [...el.classList].map(c => '.' + CSS.escape(c)).join('');
    const idx = anchor ? [...document.querySelectorAll(sig(anchor))].indexOf(anchor) : -1, key = anchor ? sig(anchor) : '';
    const top0 = anchor ? anchor.getBoundingClientRect().top : 0;
    applyStatic(); render();
    if (anchor) {
      const again = anchor.isConnected ? anchor : document.querySelectorAll(key)[idx];
      if (again) window.scrollBy(0, again.getBoundingClientRect().top - top0);
    }
  }
  // carry the choice into the venture pages even where localStorage is blocked
  const withLang = href => LANG === 'te' ? href + (href.includes('?') ? '&' : '?') + 'lang=te' : href;

  /* ---------- storage ---------- */
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } },
  };
  function staff() {
    if (!ADMIN) return null;
    for (const k of KEYS) { try { const s = JSON.parse(store.get(k) || 'null'); if (s && s.name && s.code) return { name: s.name, code: s.code }; } catch (e) { } }
    return null;
  }
  function setStaff(s) { for (const k of KEYS) store.set(k, s ? JSON.stringify({ name: s.name, code: s.code }) : null); }
  const cleanName = v => String(v || '').trim().replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').slice(0, 40);

  /* ---------- India time ---------- */
  const IST = 'Asia/Kolkata';
  const partsOf = (d, o) => Object.fromEntries(new Intl.DateTimeFormat('en-IN', { timeZone: IST, ...o }).formatToParts(d).map(p => [p.type, p.value]));
  function clock(d) { const p = partsOf(d, { hour: 'numeric', minute: '2-digit', hour12: true }); return `${p.hour}:${p.minute} ${String(p.dayPeriod || '').toLowerCase()}`; }
  function stamp(iso) {
    const d = new Date(iso); if (isNaN(d)) return '';
    const p = partsOf(d, { day: 'numeric', month: 'short' });
    return `${p.day} ${p.month}, ${clock(d)}`;
  }
  const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const daysTo = iso => /^\d{4}-\d{2}-\d{2}/.test(String(iso || '')) ? Math.round((Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z') - Date.parse(todayIST() + 'T00:00:00Z')) / 864e5) : null;
  function dayMonth(iso) { const d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z'); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }); }

  /* ---------- money ---------- */
  const inr = n => '₹' + Math.round(num(n)).toLocaleString('en-IN');
  function inrShort(n) {
    n = Math.round(num(n));
    if (n >= 1e7) return '₹' + (n / 1e7).toFixed(n >= 1e9 ? 0 : 2).replace(/\.?0+$/, '') + ' Cr';
    if (n >= 1e5) return '₹' + (n / 1e5).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + ' L';
    return inr(n);
  }
  const moneyEl = (n, cls) => `<span class="v${cls ? ' ' + cls : ''}" title="${inr(n)}" aria-label="${inr(n)}">${inrShort(n)}</span>`;

  /* ---------- network ---------- */
  async function getJSON(url, opts = {}, ms = 9000) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
    try {
      const r = await fetch(url, { cache: 'no-store', ...opts, signal: ac.signal });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Error(j.error || 'HTTP ' + r.status); e.status = r.status; throw e; }
      return j;
    } finally { clearTimeout(t); }
  }
  const staffHeaders = s => ({ 'x-staff-code': s.code, 'x-staff-name': s.name });

  /* ---------- state ---------- */
  const S = {};            // per venture: { L, status:{no:status}, liveOk, staff:{buyers,payments,sheet}, log, staffErr }
  for (const v of VENTURES) S[v.id] = { L: null, status: null, liveOk: false };
  let lastLive = null, timer = null, busy = false;

  /* ---------- geometry: layout → north-up SVG ---------- */
  function geom(L) {
    if (L._g) return L._g;
    const rad = (num(L.rotateDeg) || 0) * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
    const R = q => [q[0] * c - q[1] * s, q[0] * s + q[1] * c];
    const poly = pts => (pts || []).map(R);
    const B = poly(L.boundary), O = (L.outRoads || []).map(o => poly(o.pts)).filter(p => p.length >= 3);
    const K = (L.blocks || []).map(poly).filter(p => p.length >= 3);
    const P = (L.plots || []).map(p => ({ no: norm(p.no), cents: num(p.cents), poly: poly(p.pts) })).filter(p => p.poly.length >= 3);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const pg of [B, ...O.map(o => o), ...P.map(p => p.poly)]) for (const [x, y] of pg) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
    const cents = P.map(p => p.cents).filter(x => x > 0);
    L._g = { B, O, K, P, box: [x0, y0, x1 - x0, y1 - y0], cmin: Math.min(...cents), cmax: Math.max(...cents) };
    return L._g;
  }
  const d = pg => 'M' + pg.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
  let patN = 0;
  function planSVG(v, px) {
    const g = geom(S[v.id].L), st = S[v.id].status, [x, y, w, h] = g.box;
    const id = 'hs' + (++patN), u = Math.max(w, h) / px * 3.2;   // ~3 px stripes on screen
    const out = [`<svg class="mp" viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">`,
      `<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="${u.toFixed(2)}" height="${u.toFixed(2)}" patternTransform="rotate(45)"><rect width="${u.toFixed(2)}" height="${u.toFixed(2)}" fill="#F0B7AF"/><rect width="${(u * .42).toFixed(2)}" height="${u.toFixed(2)}" fill="#C8463A"/></pattern></defs>`];
    for (const o of g.O) out.push(`<path class="oroad" d="${d(o)}"/>`);
    if (g.B.length >= 3) out.push(`<path class="site" d="${d(g.B)}"/>`);
    for (const k of g.K) out.push(`<path class="blk" d="${d(k)}"/>`);
    for (const p of g.P) {
      const s = st ? (st[p.no] || 'available') : '';
      out.push(`<path class="pl ${s}" d="${d(p.poly)}"${s === 'sold' ? ` style="fill:url(#${id})"` : ''}/>`);
    }
    out.push('</svg>');
    return out.join('');
  }
  const NORTH = '<svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true"><path d="M8 1 11.5 10H4.5Z" fill="#D9402F"/><path d="M8 19 11.5 10H4.5Z" fill="#B9B9BF"/></svg>';

  function counts(v) {
    const st = S[v.id].status, L = S[v.id].L;
    const total = st ? Object.keys(st).length : (L ? geom(L).P.length : 0);
    const c = { total, available: 0, hold: 0, sold: 0, known: !!st };
    if (st) for (const k in st) c[st[k]] = (c[st[k]] || 0) + 1;
    return c;
  }
  const barHTML = c => c.total ? `<div class="bar" role="img" aria-label="${t('bar', { a: c.available, h: c.hold, s: c.sold })}">${c.available ? `<i class="a" style="flex:${c.available}"></i>` : ''}${c.hold ? `<i class="h" style="flex:${c.hold}"></i>` : ''}${c.sold ? `<i class="s" style="flex:${c.sold}"></i>` : ''}</div>` : '';

  /* ================= customer view ================= */
  function renderCards() {
    const host = $('#cards'), html = [];
    for (const v of VENTURES) {
      const s = S[v.id], c = counts(v), g = s.L ? geom(s.L) : null;
      const range = g && isFinite(g.cmin) ? t('cents', { c: g.cmin.toFixed(1) === g.cmax.toFixed(1) ? g.cmin.toFixed(1) : `${g.cmin.toFixed(1)}–${g.cmax.toFixed(1)}` }) : '';
      const href = withLang(v.map);
      html.push(`<article class="card" aria-labelledby="vn-${v.id}">
        <a class="plan" href="${href}" tabindex="-1" aria-hidden="true"${g ? ` style="aspect-ratio:${Math.max(1.15, Math.min(1.9, (g.box[2] + 60) / (g.box[3] + 60))).toFixed(3)}"` : ''}>
          ${g ? planSVG(v, 420) : `<span class="plan-empty">${t('plan.loading')}</span>`}
          ${v.tag ? `<span class="tag">${t('tag.3d')}</span>` : ''}
          <span class="nchip" title="${t('north')}">${NORTH}</span>
        </a>
        <div class="cbody">
          <div><h2 class="vn" id="vn-${v.id}">${v.name}</h2>${LANG === 'te' ? `<p class="vn-te" lang="te">${TE_NAME[v.id]}</p>` : ''}
          <p class="meta">${c.total ? t('plots', { n: c.total }) : ''}${range ? ' · ' + range : ''}</p></div>
          ${c.known ? `<p class="avail${c.available ? '' : ' none'}"><span class="n">${c.available}</span><span class="of">${t('avail.of', { n: c.total })}</span></p>
          ${barHTML(c)}
          <p class="split"><span><i class="sw a"></i>${t('s.available', { n: c.available })}</span><span><i class="sw h"></i>${t('s.hold', { n: c.hold })}</span><span><i class="sw s"></i>${t('s.sold', { n: c.sold })}</span></p>`
          : `<p class="quiet">${t('card.off')}</p>`}
          <a class="btn primary wide" href="${href}" aria-label="${t('see.aria', { v: v.name })}">${t('see')}<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
        </div>
      </article>`);
    }
    host.innerHTML = html.join('');
    const all = VENTURES.map(counts), known = all.filter(c => c.known);
    const avail = known.reduce((a, c) => a + c.available, 0);
    $('#sum').innerHTML = known.length
      ? `<span><span class="live-dot" aria-hidden="true"></span>${t('sum.now', { n: avail, v: known.length === VENTURES.length ? t('sum.all', { n: VENTURES.length }) : t('sum.some', { n: known.length }) })}</span>${lastLive ? `<span class="stamp">${t('updated', { t: clock(lastLive) })}</span>` : ''}`
      : (busy ? `<span class="stamp">${t('loading')}</span>` : `<span><span class="live-dot off" aria-hidden="true"></span>${t('live.off')}</span>`);
  }

  /* ================= staff dashboard ================= */
  function ventureMoney(v) {
    const sd = S[v.id].staff; if (!sd) return null;
    const paidBy = {}; let collected = 0;
    for (const p of sd.payments || []) { const n = norm(p.no); paidBy[n] = (paidBy[n] || 0) + num(p.amount); collected += num(p.amount); }
    let value = 0, balance = 0; const dues = [];
    for (const b of sd.buyers || []) {
      const total = Math.round(num(b.rate) * num(b.cents)), paid = paidBy[norm(b.no)] || 0, bal = Math.max(0, total - paid);
      value += total; balance += bal;
      const dd = daysTo(b.due_date);
      if (bal > 0 && dd !== null) dues.push({ no: b.no, buyer: b.buyer, bal, d: dd, date: b.due_date });
    }
    dues.sort((a, b) => a.d - b.d);
    return { forms: (sd.buyers || []).length, value, collected, balance, dues, sheet: sd.sheet || {} };
  }
  function dueText(x) {
    if (x.d < 0) return { cls: 'over', t: `Overdue by ${plural(-x.d, 'day')} · ${dayMonth(x.date)}` };
    if (x.d === 0) return { cls: 'over', t: 'Due today' };
    if (x.d <= 7) return { cls: 'soon', t: `Due in ${plural(x.d, 'day')} · ${dayMonth(x.date)}` };
    return { cls: '', t: `Due ${dayMonth(x.date)}` };
  }
  function ring(pct) {
    const r = 40, C = 2 * Math.PI * r, f = Math.max(0, Math.min(1, pct));
    return `<div class="ring" role="img" aria-label="${Math.round(f * 100)} percent collected"><svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
      <circle cx="46" cy="46" r="${r}" fill="none" stroke="#ECE9EF" stroke-width="8"/>
      <circle cx="46" cy="46" r="${r}" fill="none" stroke="#3B1E4E" stroke-width="8" stroke-linecap="${f > 0 ? 'round' : 'butt'}" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 46 46)"/></svg>
      <span class="rt" aria-hidden="true"><b>${Math.round(f * 100)}%</b><span>collected</span></span></div>`;
  }
  function renderDash() {
    const st = staff(); if (!st) return;
    $('#who').textContent = `Signed in as ${st.name}`;
    const C = VENTURES.map(counts), M = VENTURES.map(ventureMoney);
    const T = { available: 0, hold: 0, sold: 0, total: 0 }; C.forEach(c => { if (c.known) for (const k in T) T[k] += c[k]; });
    const MT = { forms: 0, value: 0, collected: 0, balance: 0 }; M.forEach(m => { if (m) for (const k in MT) MT[k] += m[k]; });
    const liveMiss = VENTURES.filter((v, i) => !C[i].known).map(v => v.name), staffMiss = VENTURES.filter((v, i) => !M[i] && S[v.id].staffErr).map(v => v.name);
    T.known = true;
    $('#totals').innerHTML = `
      <div class="tile"><h3>Plots across ${VENTURES.length - liveMiss.length === VENTURES.length ? 'all ventures' : 'ventures online'}</h3>
        <div class="trio">
          <div class="stat av"><div class="n">${T.available}</div><div class="l"><i class="sw a"></i>Available</div></div>
          <div class="stat ho"><div class="n">${T.hold}</div><div class="l"><i class="sw h"></i>On hold</div></div>
          <div class="stat so"><div class="n">${T.sold}</div><div class="l"><i class="sw s"></i>Sold</div></div>
        </div>${barHTML(T)}
        <p class="foot-n">${T.total} plots in ${VENTURES.length - liveMiss.length} ventures${liveMiss.length ? ` · ${liveMiss.join(', ')} not loading` : ''}</p></div>
      <div class="tile"><h3>Token forms and payments</h3>
        <div class="money">${ring(MT.value ? MT.collected / MT.value : 0)}
          <div class="mlist">
            <div class="mrow"><span class="l">Token forms</span><span class="v">${MT.forms}</span></div>
            <div class="mrow"><span class="l">Total value</span>${moneyEl(MT.value)}</div>
            <div class="mrow"><span class="l">Collected</span>${moneyEl(MT.collected, 'col')}</div>
            <div class="mrow"><span class="l">Balance due</span>${moneyEl(MT.balance, 'due')}</div>
          </div></div>
        ${staffMiss.length ? `<p class="foot-n">${staffMiss.join(', ')} not included right now</p>` : ''}</div>`;

    $('#vgrid').innerHTML = VENTURES.map((v, i) => {
      const s = S[v.id], c = C[i], m = M[i], g = s.L ? geom(s.L) : null;
      let dues = '';
      if (m) {
        const soon = m.dues.filter(x => x.d <= 30), later = m.dues.length - soon.length;
        dues = `<div class="dues"><h4>Dues coming up and overdue</h4>${soon.length ? `<ul>${soon.slice(0, 6).map(x => { const t = dueText(x); return `<li class="dli"><span class="dn" aria-label="Plot ${esc(x.no)}">${esc(x.no)}</span><span class="dw"><span class="db">${esc(x.buyer || 'Buyer')}</span><span class="dt ${t.cls}">${t.t}</span></span><span class="da" title="${inr(x.bal)}">${inrShort(x.bal)}</span></li>`; }).join('')}</ul>${soon.length > 6 ? `<p class="none-line">+ ${soon.length - 6} more in Buyers &amp; payments</p>` : ''}` : `<p class="none-line">No dues in the next 30 days.</p>`}${later ? `<p class="none-line" style="margin-top:6px">${plural(later, 'more due date')} after that.</p>` : ''}</div>`;
      }
      const sheet = m && m.sheet && m.sheet.link;
      return `<article class="vc" aria-labelledby="dv-${v.id}">
        <div class="vc-h"><a class="thumb" href="${v.staffMap}" tabindex="-1" aria-hidden="true">${g ? planSVG(v, 64) : ''}</a>
          <div><h3 class="vn" id="dv-${v.id}">${v.name}</h3><p class="meta">${c.total ? plural(c.total, 'plot') : ''}</p></div></div>
        ${c.known ? `<div class="trio">
          <div class="stat av"><div class="n">${c.available}</div><div class="l"><i class="sw a"></i>Available</div></div>
          <div class="stat ho"><div class="n">${c.hold}</div><div class="l"><i class="sw h"></i>On hold</div></div>
          <div class="stat so"><div class="n">${c.sold}</div><div class="l"><i class="sw s"></i>Sold</div></div></div>${barHTML(c)}`
          : `<p class="offline">Live plot status is not loading for ${v.name} right now.</p>`}
        ${m ? `<div class="kv">
          <div><span class="l">Token forms</span><span class="v">${m.forms}</span></div>
          <div><span class="l">Total value</span>${moneyEl(m.value)}</div>
          <div><span class="l">Collected</span>${moneyEl(m.collected, 'col')}</div>
          <div><span class="l">Balance due</span>${moneyEl(m.balance, 'due')}</div></div>${dues}`
          : `<p class="offline">${esc(s.staffErr || 'Loading buyer records…')}</p>`}
        <div class="acts">
          <a class="btn primary" href="${v.staffMap}">Open staff map</a>
          <a class="btn ghost" href="${v.buyers}">Buyers &amp; payments</a>
          ${sheet ? `<a class="btn ghost" href="${esc(sheet)}" target="_blank" rel="noopener">Google Sheet</a>` : `<span class="btn ghost" aria-disabled="true" title="The Google Sheet is not connected">Google Sheet</span>`}
        </div></article>`;
    }).join('');

    const feed = [];
    for (const v of VENTURES) for (const e of (S[v.id].log || [])) feed.push({ ...e, v });
    feed.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    const LBL = { available: 'Available', hold: 'On hold', sold: 'Sold' };
    $('#feed').innerHTML = feed.length ? feed.slice(0, 20).map(e => {
      const by = String(e.by || ''), m = by.match(/^(.*?)\s*\((.*)\)\s*$/);
      return `<li><span class="fd ${esc(e.status)}" aria-hidden="true"></span><div class="ft">
        <p class="f1"><b>Plot ${esc(e.no)}</b> · <span class="st-${esc(e.status)}">${LBL[e.status] || esc(e.status)}</span> · ${esc(m ? m[1] : by) || 'Staff'}${m ? ` <span style="color:var(--fg2)">(${esc(m[2])})</span>` : ''}</p>
        <p class="f2">${e.v.name} · ${stamp(e.at)}</p></div></li>`;
    }).join('') : `<li><p class="empty">${VENTURES.some(v => S[v.id].log) ? 'No changes yet.' : 'Recent changes are not loading right now.'}</p></li>`;

    $('#dsum').innerHTML = lastLive ? `<span class="stamp"><span class="live-dot${liveMiss.length || staffMiss.length ? ' off' : ''}" aria-hidden="true"></span>Updated ${clock(lastLive)} · refreshes every 30 seconds</span>` : '<span class="stamp">Loading…</span>';
  }

  /* ================= data loading ================= */
  async function loadLayouts() {
    await Promise.all(VENTURES.map(async v => {
      if (S[v.id].L) return;
      try { S[v.id].L = await getJSON(v.layout, { cache: 'default' }); } catch (e) { S[v.id].L = null; }
    }));
  }
  async function loadLive() {
    await Promise.all(VENTURES.map(async v => {
      try {
        const j = await getJSON(API + v.id + '/plots');
        const st = {}; for (const p of j.plots || []) st[norm(p.no)] = ['available', 'hold', 'sold'].includes(p.status) ? p.status : 'available';
        S[v.id].status = st; S[v.id].liveOk = true;
      } catch (e) { S[v.id].liveOk = false; /* keep the last good status, if any */ }
    }));
    if (VENTURES.some(v => S[v.id].liveOk)) lastLive = new Date();
  }
  async function loadStaff() {
    const st = staff(); if (!st) return;
    let expired = false;
    const h = { headers: staffHeaders(st) };
    const one = async v => {
      const b = await getJSON(API + v.id + '/staff/buyers', h).then(x => ({ ok: true, x }), e => ({ ok: false, e }));
      if (b.ok) { S[v.id].staff = b.x; S[v.id].staffErr = ''; }
      else {
        if (b.e && b.e.status === 401) { expired = true; return false; }
        S[v.id].staffErr = b.e && b.e.status === 429 ? 'Too many wrong tries. Try again in 15 minutes.' : 'Buyer records are not loading right now.';
      }
      try { S[v.id].log = (await getJSON(API + v.id + '/staff/log', h)).log || []; } catch (e) { if (e.status === 401) expired = true; }
      return b.ok || (b.e && b.e.status !== 401);
    };
    // check the saved password on one venture first, so an old saved password never counts as several wrong tries
    let i = 0;
    for (; i < VENTURES.length; i++) { const r = await one(VENTURES[i]); if (expired) break; if (S[VENTURES[i].id].staff) { i++; break; } }
    if (!expired) await Promise.all(VENTURES.slice(i).map(one));
    if (expired) { logout(); openLogin('Your saved login no longer works. Please log in again.'); }
  }
  let again = false;
  async function refresh() {
    if (busy) { again = true; return; }   // a login during a refresh runs one more right after
    busy = true;
    try {
      await Promise.all([loadLayouts(), loadLive(), loadStaff()]);
    } finally { busy = false; }
    render();
    if (again) { again = false; refresh(); }
  }
  function schedule() { clearInterval(timer); timer = setInterval(() => { if (!document.hidden) refresh(); }, REFRESH); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && lastLive && Date.now() - lastLive > REFRESH) refresh(); });

  /* ================= views ================= */
  function view() { return staff() && location.hash !== '#ventures' ? 'dashboard' : 'ventures'; }
  function render() {
    const isStaff = !!staff(), v = view();
    $('#seg').hidden = !isStaff; document.body.classList.toggle('is-staff', isStaff);
    document.body.classList.toggle('v-dash', v === 'dashboard');
    $('#ventView').hidden = v !== 'ventures';
    $('#dashView').hidden = v !== 'dashboard';
    $('#segV').toggleAttribute('aria-current', false); $('#segD').toggleAttribute('aria-current', false);
    (v === 'dashboard' ? $('#segD') : $('#segV')).setAttribute('aria-current', 'page');
    renderCards();
    if (v === 'dashboard') renderDash();
    document.title = v === 'dashboard' ? 'Admin · PRID ventures' : t('title');
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

  /* ================= login ================= */
  const dlg = $('#login');
  let pin = '', sending = false;
  function paintPin() {
    document.querySelectorAll('#dots i').forEach((el, i) => el.classList.toggle('on', i < pin.length));
    $('#pinState').textContent = `${pin.length} of 4 digits entered`;
  }
  function openLogin(msg) {
    pin = ''; paintPin(); $('#dots').classList.remove('bad');
    $('#lgErr').textContent = msg || '';
    if (!dlg.open) dlg.showModal();
    const n = $('#lgName'); if (!n.value) n.focus(); else $('#pad button[data-k="1"]').focus();
  }
  function closeLogin() { if (dlg.open && (!ADMIN || staff())) dlg.close(); }
  function key(k) {
    if (sending) return;
    $('#dots').classList.remove('bad');
    if (k === 'del') pin = pin.slice(0, -1);
    else if (k === 'clr') pin = '';
    else if (/^\d$/.test(k) && pin.length < 4) pin += k;
    paintPin();
    if (pin.length === 4 && cleanName($('#lgName').value).length >= 3) submit();
  }
  async function submit() {
    if (sending) return;
    const name = cleanName($('#lgName').value);
    if (name.length < 3) { $('#lgErr').textContent = 'Type your full name first.'; $('#lgName').focus(); return; }
    if (pin.length !== 4) { $('#lgErr').textContent = 'Enter the 4-digit password.'; return; }
    sending = true; $('#lgGo').disabled = true; $('#lgGo').textContent = 'Checking…'; $('#lgErr').textContent = '';
    let res = null, netFail = 0;
    // one venture is enough to check the password; try the next only if one is unreachable
    for (const v of VENTURES) {
      try {
        const r = await fetch(API + v.id + '/login', { method: 'POST', cache: 'no-store', headers: { 'x-staff-code': pin, 'x-staff-name': name } });
        const j = await r.json().catch(() => ({}));
        res = { ok: r.ok && j.ok, status: r.status, error: j.error }; break;
      } catch (e) { netFail++; }
    }
    sending = false; $('#lgGo').disabled = false; $('#lgGo').textContent = 'Log in';
    if (!res) { $('#lgErr').textContent = 'No connection. Check the internet and try again.'; return; }
    if (!res.ok) {
      $('#lgErr').textContent = res.error || (res.status === 429 ? 'Too many wrong tries. Try again in 15 minutes.' : 'Login failed. Try again.');
      pin = ''; paintPin(); $('#dots').classList.add('bad'); return;
    }
    setStaff({ name, code: pin }); pin = '';
    closeLogin();
    if (location.hash !== '#dashboard') location.hash = '#dashboard'; else render();
    refresh();
  }
  function logout() {
    setStaff(null);
    for (const v of VENTURES) { S[v.id].staff = null; S[v.id].log = null; S[v.id].staffErr = ''; }
    if (location.hash === '#dashboard') history.replaceState(null, '', location.pathname + location.search);
    render(); window.scrollTo(0, 0);
    if (ADMIN) openLogin();
  }

  $('#pad').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) key(b.dataset.k); });
  dlg.addEventListener('keydown', e => {
    if (e.target === $('#lgName')) { if (e.key === 'Enter') { e.preventDefault(); $('#pad button[data-k="1"]').focus(); } return; }
    if (/^\d$/.test(e.key)) { e.preventDefault(); key(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); key('del'); }
  });
  dlg.addEventListener('cancel', e => { if (ADMIN && !staff()) e.preventDefault(); });
  $('#lgForm').addEventListener('submit', e => { e.preventDefault(); submit(); });
  $('#lgClose').addEventListener('click', closeLogin);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeLogin(); });
  $('#logout').addEventListener('click', logout);

  /* ================= start ================= */
  applyStatic();
  const langSeg = $('#lang');
  if (langSeg) langSeg.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
  busy = true; render(); busy = false;
  refresh(); schedule();
  if (ADMIN && !staff()) openLogin();
})();
