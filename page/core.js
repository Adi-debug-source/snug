/* What the page is built from: the titles, the kinds, and what has been marked. LIST, MARKS and CONFIG are printed in by the build. */
const LIST = /*LIST*/[]/*END*/;
const MARKS = /*MARKS*/null/*END*/;
/* key: the browser storage this shop keeps itself in. handover: a build script reads that storage, so new posters are left there for it too.
   starters: the tapes a new shop opens with. where: what the streaming line is called on the back of a case. */
const CONFIG = /*CONFIG*/{ key: 'snug', handover: false, where: 'Where to watch', starters: [] }/*END*/;
const KINDS = /*KINDS*/[
  { id: 'film', one: 'Film', many: 'Films' },
  { id: 'series', one: 'Series', many: 'Series' },
  { id: 'toon', one: 'Anime or cartoon', many: 'Anime and cartoons' },
  { id: 'doc', one: 'Documentary', many: 'Documentaries' },
  { id: 'short', one: 'Short or special', many: 'Shorts and specials' },
  { id: 'other', one: 'Other', many: 'Other' },
]/*END*/;
const QUERY = new URLSearchParams(location.search);
const kindOf = id => KINDS.find(k => k.id === id) || KINDS[KINDS.length - 1];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const plain = z => z.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/* A title from a form, a file or storage, made safe to print: known fields only, text only, nothing overlong. null if it has no name. */
const text = (v, n) => typeof v === 'string' || typeof v === 'number' ? [...String(v).replace(/[\s\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim()].slice(0, n).join('') : '';
const LIMIT = { title: 120, genre: 80, length: 40, cast: 240, lang: 60, score: 6, votes: 16, stream: 120, buy: 120, plot: 600 };
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
function tidy(t) {
  if (!t || typeof t !== 'object') return null; const title = text(t.title, LIMIT.title); if (!title) return null;
  const f = t.facts && typeof t.facts === 'object' ? t.facts : {}, year = Math.round(+t.year), kind = KINDS.some(k => k.id === t.kind) ? t.kind : 'other', who = Array.isArray(f.by) ? text(f.by[1], 160) : '', facts = { by: who ? [text(f.by[0], 30) || 'Made by', who] : null };
  for (const k of ['genre', 'length', 'cast', 'lang', 'score', 'votes', 'stream', 'buy', 'plot']) facts[k] = text(f[k], LIMIT[k]);
  const out = { id: typeof t.id === 'string' && t.id.length < 90 && ID.test(t.id) && !(t.id in {}) ? t.id : '', title, year: year > 1880 && year < 2100 ? year : null, kind, type: text(t.type, 40) || kindOf(kind).one, facts, added: /^\d{4}-\d\d-\d\d$/.test(t.added) ? t.added : '', at: +t.at > 0 ? +t.at : 0 };
  if (Number.isInteger(t.cover) && t.cover) out.cover = t.cover; if (t.bare === true) out.bare = true; if (t.sample === true) out.sample = true; return out;
}
/* STOCK is every title in the shop, removed ones too; TITLES is what is not removed. Both keep the same objects for as long as the page is open. */
const STOCK = [], TITLES = [], byId = Object.create(null);
/* Watched with a rating out of 10 (0 is not rated), removed, tonight's tape, and titles added or changed here. Kept in the browser
   under one key. Where a build script copies that to disk and prints it back in as MARKS, the newer of the two wins, so a rebuild
   changes nothing and a cleared browser gets everything back. */
let store;
function makeStore(changed) {
  const KEY = CONFIG.key, test = QUERY.has('n'), has = (o, k) => Object.hasOwn(o, k), obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const sound = m => { if (!m || typeof m !== 'object' || !m.done || typeof m.done !== 'object' || !Array.isArray(m.gone)) return null; const titles = {}; for (const t of Object.values(obj(m.titles))) { const k = tidy(t); if (k && k.id) titles[k.id] = k; } return { done: m.done, gone: m.gone.filter(g => typeof g === 'string'), tonight: m.tonight || null, at: +m.at || 0, titles, erased: { ...obj(m.erased) }, pics: { ...obj(m.pics) } }; };
  const read = () => { try { return sound(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };
  const fresh = () => { const s = sound({ done: {}, gone: [], titles: {} }); for (const t of CONFIG.starters) { const k = tidy({ ...t, sample: true }); k.id ||= newId(k.title, s.titles); s.titles[k.id] = k; } return s; };
  const newest = () => { const here = read(), disk = sound(MARKS); return structuredClone(!here ? disk || fresh() : disk && disk.at > here.at ? disk : here); };
  function newId(title, taken) { const base = plain(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '') || 'title-' + Math.floor(rng(title)() * 1e8).toString(36); let id = base, k = 2; while (id in {} || has(taken, id) || id in byId) id = base + '-' + k++; return id; }
  let s = newest(), kept = true;
  const put = () => { if (test) return true; try { localStorage.setItem(KEY, JSON.stringify(s)); kept = true; } catch (e) { kept = false; } return kept; };
  const save = () => { s.at = Math.max(Date.now(), s.at + 1); return put(); };
  /* the printed list with what was added, changed or deleted here laid over it; what the list has since taken in is dropped */
  function compose() {
    const rows = [], seen = new Set(); for (const row of LIST) { seen.add(row.id); let own = s.titles[row.id]; const at = row.edited || 0; if (own && own.at <= at) { delete s.titles[row.id]; own = null; } if (row.pic && s.pics[row.id] && s.pics[row.id] <= row.pic) delete s.pics[row.id]; if ((s.erased[row.id] || 0) > Math.max(at, own ? own.at : 0)) continue; rows.push(own ? { ...row, ...own } : { ...row }); }
    for (const t of Object.values(s.titles)) if (!seen.has(t.id)) rows.push({ ...t }); for (const id of Object.keys(s.erased)) if (!seen.has(id)) delete s.erased[id];
    const n = Math.min(600, +QUERY.get('n') || 0), base = rows.length; for (let i = base; base && i < n; i++) { const b = rows[i % base], k = Math.floor(i / base) + 1; rows.push({ ...b, id: b.id + '-' + k, title: b.title + ' ' + k, like: b.id }); }   /* ?n=300 pads the list with numbered copies, to test growth. It never saves. */
    for (const x of rows) { x.art = x.like || x.id; x.rev = 0; STOCK.push(x); byId[x.id] = x; }
  }
  const sweep = () => { const g = new Set(s.gone); TITLES.splice(0, TITLES.length, ...STOCK.filter(x => !g.has(x.id))); if (!TITLES.includes(byId[s.tonight])) s.tonight = null; };
  const loose = JSON.stringify([s.titles, s.erased, s.pics]); compose(); if ((!read() && s.at) || (read() && loose !== JSON.stringify([s.titles, s.erased, s.pics]))) put();                                      /* the browser had lost it: put it back at once */
  sweep(); const shape = m => JSON.stringify([m.titles, m.erased, m.pics]);
  addEventListener('storage', e => { if (e.key !== KEY && e.key !== null) return; const was = shape(s); s = newest(); sweep(); changed && changed(was !== shape(s)); });   /* the same page open twice */
  const without = (o, id) => { delete o[id]; };
  return store = {
    status: id => has(s.done, id) ? 'done' : 'to',
    rating: id => has(s.done, id) ? s.done[id] || 0 : 0,
    watched(id, n = 0) { s.done[id] = n; if (s.tonight === id) s.tonight = null; save(); },
    unwatch(id) { if (has(s.done, id)) { delete s.done[id]; save(); } },
    remove(id) { if (!s.gone.includes(id)) s.gone.push(id); if (s.tonight === id) s.tonight = null; sweep(); save(); },
    restore(id) { s.gone = s.gone.filter(g => g !== id); sweep(); save(); },
    isGone: id => s.gone.includes(id),
    get removed() { return s.gone.map(id => byId[id]).filter(Boolean).reverse(); },   /* the last one removed comes first */
    get tonight() { return s.tonight; },
    set tonight(id) { s.tonight = id; save(); },
    get kept() { return kept; },
    /* titles */
    add(raw) { const t = tidy({ ...raw, id: '', sample: false }); if (!t) return null; t.id = newId(t.title, s.titles); t.added = today(); t.at = Date.now(); s.titles[t.id] = t; without(s.erased, t.id); s.gone = s.gone.filter(g => g !== t.id); without(s.done, t.id); const x = { ...t, art: t.id, rev: 0 }; STOCK.push(x); byId[x.id] = x; sweep(); save(); return x; },
    edit(id, raw) { const x = byId[id], t = tidy({ ...x, ...raw, id, sample: false }); if (!x || !t) return null; t.at = Math.max(Date.now(), (x.at || 0) + 1, (x.edited || 0) + 1); s.titles[id] = t; for (const k of ['cover', 'bare', 'sample']) if (!(k in t)) delete x[k]; Object.assign(x, t); x.rev++; x.hay = null; save(); return x; },
    erase(ids) { ids = new Set([].concat(ids)); for (const id of ids) { const x = byId[id]; if (!x) continue; s.erased[id] = Math.max(Date.now(), (x.at || 0) + 1, (x.edited || 0) + 1); without(s.titles, id); without(s.done, id); without(s.pics, id); delete byId[id]; } s.gone = s.gone.filter(g => !ids.has(g)); STOCK.splice(0, STOCK.length, ...STOCK.filter(x => !ids.has(x.id))); sweep(); save(); },
    get samples() { return STOCK.filter(x => x.sample).map(x => x.id); },
    pictured(id, on) { if (on) s.pics[id] = Math.max(Date.now(), ((byId[id] || {}).pic || 0) + 1); else delete s.pics[id]; save(); },
    pics: () => ({ ...s.pics }),
    /* whole-shop changes: the page opens again afterwards, so these only have to leave storage right */
    snapshot: () => structuredClone(s),
    revert(snap) { s = sound(snap) || s; return save(); },
    swap(titles, marks) { const old = STOCK.slice(); s = sound({ done: {}, gone: [], titles: {} }); for (const x of old) s.erased[x.id] = Math.max(Date.now(), (x.at || 0) + 1, (x.edited || 0) + 1); return this.take(titles, marks); },
    /* titles from a file. One already here is left as it is, marks and all. Gives back which id each went in under. */
    take(titles, marks) { const m = sound(marks) || sound({ done: {}, gone: [] }), went = {}, same = (a, b) => plain(a.title) === plain(b.title) && (!a.year || !b.year || a.year === b.year), here = Object.values(byId).filter(x => !has(s.erased, x.id) || s.erased[x.id] < (x.at || 0)); for (const raw of titles) { const t = tidy(raw); if (!t || here.some(x => same(x, t)) || Object.values(s.titles).some(x => same(x, t))) continue; const was = t.id, id = was && !has(s.titles, was) && !here.some(x => x.id === was) ? was : newId(t.title, s.titles); t.id = id; t.at = Math.max(Date.now(), (s.erased[id] || 0) + 1); s.titles[id] = t; went[was || id] = id; const n = has(m.done, was) ? m.done[was] : null; if (Number.isInteger(n) && n >= 0 && n <= 10) s.done[id] = n; if (m.gone.includes(was)) s.gone.push(id); if (m.tonight === was && !s.tonight) s.tonight = id; } save(); return went; },
  };
}
/* the best rated first; not yet rated at the end */
const byRating = (a, b) => store.rating(b.id) - store.rating(a.id) || a.title.localeCompare(b.title);
/* every word typed must be found somewhere: title, year, kind, genre, people, language, where it streams */
const found = (x, q) => { const f = x.facts || {}, hay = x.hay ||= plain([x.title, x.year, x.type, kindOf(x.kind).many, f.genre, f.by && f.by[1], f.cast, f.lang, f.stream].join(' ')); return plain(q).split(/\s+/).every(z => hay.includes(z)); };
function rng(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let z = Math.imul(h ^ h >>> 15, 1 | h);
    z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z; return ((z ^ z >>> 14) >>> 0) / 4294967296; };
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.filter(k => k != null)); return e;
}

let toastT; function toast(text, undo, label = 'Undo', ms = 9000) {
  clearTimeout(toastT); document.getElementById('toast')?.remove(); const n = el('div', { id: 'toast', role: 'status' }, el('span', {}, text), undo && el('button', { onclick: () => { n.remove(); undo(); } }, label)); document.body.append(n); if (ms) toastT = setTimeout(() => n.remove(), ms); return n;
}
/* the same details as the back of the case, as text for a screen reader */
function factSheet(x) {
  const f = x.facts || {}, row = (k, v) => v ? [el('dt', {}, k), el('dd', {}, String(v))] : [];
  return el('div', {}, el('p', {}, f.plot || ''), el('dl', {}, ...row('Type', x.type), ...row('Year', x.year), ...row('Genre', f.genre), ...row('Length', f.length), ...(f.by ? row(...f.by) : []), ...row('Cast', f.cast), ...row('Language', f.lang), ...row('IMDb', f.score && `${f.score} out of 10${f.votes ? `, from ${f.votes} votes` : ''}`), ...row(CONFIG.where, f.stream), ...row('Rent or buy', f.buy), ...row('Your rating', store.rating(x.id) && store.rating(x.id) + ' out of 10')));
}
