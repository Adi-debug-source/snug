/* Pictures people add, and the whole shop as a file. Pictures are too big for the storage the list lives in, so they have their own. */
const OWN = Object.create(null);                                      /* id -> { src, s: colours for the case, thumb } */
const Pictures = (() => {
  const NAME = CONFIG.key, W = 128, H = 150; let base = null, works = true;
  const open = () => base ||= new Promise((ok, no) => { let r; try { r = indexedDB.open(NAME, 1); } catch (e) { return no(e); } r.onupgradeneeded = () => r.result.createObjectStore('pictures', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
  const work = async (mode, f) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('pictures', mode), q = f(t.objectStore('pictures')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
  const image = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  const canvas = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
  /* the colours a case takes from its picture: the left edge for the spine, the strongest colours, and lettering that can be read on them */
  const lin = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lum = q => .2126 * lin(q[0]) + .7152 * lin(q[1]) + .0722 * lin(q[2]), con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const sat = q => (Math.max(...q) - Math.min(...q)) / Math.max(60, Math.max(...q)), hx = q => '#' + q.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join(''), mean = a => [0, 1, 2].map(i => a.reduce((n, q) => n + q[i], 0) / a.length);
  function colours(img) {
    const w = 90, h = 130, k = canvas(w, h), g = k.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, px = []; for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
    let edge = Array.from({ length: 10 }, (_, b) => mean(px.filter((_, i) => i % w < 4 && Math.floor(i / w / 13) === b))); edge = edge.map((q, i) => mean([q, edge[(i + 9) % 10], edge[(i + 1) % 10]]));
    let boxes = [px]; while (boxes.length < 12) { let best = null; boxes.forEach((b, n) => { if (b.length < 2) return; for (const i of [0, 1, 2]) { let lo = 255, hi = 0; for (const q of b) { if (q[i] < lo) lo = q[i]; if (q[i] > hi) hi = q[i]; } const v = (hi - lo) * Math.sqrt(b.length); if (hi > lo && (!best || v > best.v)) best = { v, n, i }; } }); if (!best) break; const b = boxes[best.n].slice().sort((p, q) => p[best.i] - q[best.i]), m = b.length >> 1; boxes.splice(best.n, 1, b.slice(0, m), b.slice(m)); }
    const pal = boxes.map(b => ({ q: mean(b), n: b.length })), force = p => Math.max(...p.q) > 30 ? sat(p.q) ** 1.5 * p.n ** .35 : 0; pal.sort((a, b) => force(b) - force(a)); const main = pal[0].q, accent = (pal.slice(1).find(p => p.q.reduce((n, v, i) => n + Math.abs(v - main[i]), 0) > 110) || pal[1] || pal[0]).q;
    const worst = (q, e) => Math.min(...e.map(z => con(q, z))), mid = edge.slice(2, 9), white = [255, 255, 255], black = [18, 14, 13], ink = worst(white, mid) >= worst(black, mid) ? white : black, to = ink === white ? 0 : 255; let n = 0; const mixed = (e, n) => e.map(q => q.map(v => v * (1 - n) + to * n)); while (worst(ink, mixed(mid, n)) < 5.2 && n < .8) n += .05; edge = mixed(edge, n);
    const m2 = edge.slice(2, 9), col = worst(main, m2) >= worst(accent, m2) ? main : accent; return { e: edge.map(hx), g: hx(mean(m2)), m: hx(main), a: hx(accent), i: hx(ink), l: hx(worst(col, m2) >= 6.5 && sat(col) > .45 ? col : ink) };
  }
  function thumb(img) { const k = canvas(W, H), w = img.naturalWidth, h = img.naturalHeight, ch = Math.min(h, w * H / W); k.getContext('2d').drawImage(img, 0, (h - ch) * .22, w, ch, 0, 0, W, H); return k; }
  const good = src => typeof src === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src) && src.length < 6e6;
  async function hold(id, src) { const img = await image(src), k = thumb(img); OWN[id] = { src, s: colours(img), thumb: k }; return { id, src, s: OWN[id].s, small: k.toDataURL('image/jpeg', .84) }; }
  const left = id => CONFIG.key + '-picture-' + id;                     /* where a build script looks for it */
  return {
    good, hold, get works() { return works; },
    /* a chosen file, turned upright, cut down to what a case needs, and always a JPEG */
    async fromFile(file) { const url = URL.createObjectURL(file); try { const img = await image(url), w = Math.min(620, img.naturalWidth), h = Math.round(img.naturalHeight * w / img.naturalWidth), tall = Math.min(h, w * 3), k = canvas(w, tall), g = k.getContext('2d'); if (!w || !tall) throw new Error('empty'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, tall); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h); return k.toDataURL('image/jpeg', .85); } finally { URL.revokeObjectURL(url); } },
    async put(id, src) { const row = await hold(id, src); try { await work('readwrite', o => o.put(row)); } catch (e) { works = false; } if (CONFIG.handover) try { localStorage.setItem(left(id), src); } catch (e) { works = false; } store.pictured(id, true); return works; },
    async drop(id) { delete OWN[id]; try { await work('readwrite', o => o.delete(id)); } catch (e) { /* it was never kept */ } localStorage.removeItem(left(id)); store.pictured(id, false); },
    async load() { let rows = []; try { rows = await work('readonly', o => o.getAll()); } catch (e) { works = false; return; } const pics = store.pics(), before = rows.find(r => r.id === '~before'), keep = before ? new Set(Object.keys(before.shop.pics || {})) : new Set();
      await Promise.all(rows.map(async r => { if (r.id[0] === '~') return; if (r.id in pics && byId[r.id] && good(r.src)) { try { OWN[r.id] = { src: r.src, s: r.s, thumb: await image(r.small) }; } catch (e) { delete OWN[r.id]; } } else if (!keep.has(r.id)) { work('readwrite', o => o.delete(r.id)).catch(() => {}); localStorage.removeItem(left(r.id)); } })); },
    /* the shop as it was before a file was loaded over it, for Undo */
    before: { put: () => work('readwrite', o => o.put({ id: '~before', shop: store.snapshot() })), get: () => work('readonly', o => o.get('~before')).then(r => r && r.shop), drop: () => work('readwrite', o => o.delete('~before')) },
  };
})();
/* ---- the shop as one file ---- */
const ShopFile = {
  make() { const m = store.snapshot(), pictures = {}; for (const x of STOCK) { const src = x.bare ? null : OWN[x.id] ? OWN[x.id].src : POSTERS[x.art]; if (src) pictures[x.id] = src; } const titles = STOCK.map(x => { const t = tidy(x); delete t.at; return t; }), here = o => Object.fromEntries(Object.entries(o).filter(([id]) => byId[id])); return JSON.stringify({ app: 'Snug', version: 1, saved: new Date().toISOString(), titles, marks: { done: here(m.done), gone: m.gone.filter(id => byId[id]), tonight: m.tonight }, pictures }); },
  save() { const url = URL.createObjectURL(new Blob([ShopFile.make()], { type: 'application/json' })), d = new Date(), a = el('a', { href: url, download: `Snug_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); },
  /* { titles, marks, pictures } from a file, or an Error whose message can be shown */
  async read(file) { if (file.size > 3e8) throw new Error('That file is too big to be a Snug list.'); let d; try { d = JSON.parse(await file.text()); } catch (e) { throw new Error('That is not a Snug list. It should be a file this page saved, ending in .json.'); }
    if (!d || d.app !== 'Snug' || !Array.isArray(d.titles)) throw new Error('That is not a Snug list. It should be a file this page saved, ending in .json.'); if (d.version > 1) throw new Error('That list was saved by a newer Snug than this one.'); const titles = d.titles.map(tidy).filter(Boolean); if (!titles.length) throw new Error('There are no titles in that file.'); return { titles, marks: d.marks, pictures: d.pictures && typeof d.pictures === 'object' ? d.pictures : {} }; },
  /* swap: this list instead of what is here. Otherwise what is here stays, and only new titles come in. */
  async take(d, swap) { await Pictures.before.put().catch(() => {}); const went = store[swap ? 'swap' : 'take'](d.titles, d.marks); let lost = 0; for (const [was, id] of Object.entries(went)) { const src = Object.hasOwn(d.pictures, was) && d.pictures[was]; if (!src) continue; try { if (!Pictures.good(src)) throw 0; await Pictures.put(id, src); } catch (e) { lost++; } } return { n: Object.keys(went).length, lost }; },
};
