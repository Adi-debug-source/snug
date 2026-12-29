/* Everything that is printed: spines, covers, backs, plates, and the small tiling textures. Drawn once to canvas. */
export const CH = 2.2, CW = 1.38, CT = 0.44;                       /* a rental case, in units of 10 cm */
export const BACK = CW / (2 * CW + CT), SPINE = CT / (2 * CW + CT);
export const sleeve = x => x.bare ? undefined : OWN[x.id] ? OWN[x.id].s : SLEEVES[x.art];
export const look = x => { const s = sleeve(x), a = artOf(x); return s ? { ground: s.g, main: s.m, accent: s.a, ink: s.i, title: s.l } : { ground: a[1], main: a[2], accent: a[3], ink: a[5], title: a[5] }; };
/* posters are decoded when first needed; the least used are let go. null means it is on its way */
const shots = new Map(); export function poster(x, then) {
  const src = x.bare ? undefined : OWN[x.id] ? OWN[x.id].src : POSTERS[x.art], k9 = x.art + '/' + (x.rev || 0); if (!src) return undefined; let i = shots.get(k9); if (i) { shots.delete(k9); shots.set(k9, i); if (i.ok) return i; if (then) i.then9.push(then); return null; }
  i = new Image(); i.then9 = then ? [then] : []; i.src = src; i.decode().then(() => { i.ok = true; i.then9.splice(0).forEach(f => f()); }).catch(() => {}); shots.set(k9, i); if (shots.size > 30) { const k = shots.keys().next().value; shots.delete(k); } return null;
}
const tiles = new Image(); export const tilesReady = () => { tiles.src = TILE.src; return tiles.decode(); };
/* the small picture kept ready for every title that has a poster: where it is and which part of it */
const small = x => { const o = OWN[x.id]; if (o) return [o.thumb, 0, 0, o.thumb.naturalWidth || o.thumb.width, o.thumb.naturalHeight || o.thumb.height]; const s = sleeve(x); return [tiles, (s.t % TILE.cols) * TILE.w, Math.floor(s.t / TILE.cols) * TILE.h, TILE.w, TILE.h]; };
/* fill a box with the poster, keeping its shape; top sets which part shows when it must be cut */
function lay(g, x, bx, by, bw, bh, top = .3, zoom = 1) { const p = poster(x), [im, sx, sy, iw, ih] = p ? [p, 0, 0, p.naturalWidth, p.naturalHeight] : small(x), k = Math.min(iw / bw, ih / bh) / zoom, cw = bw * k, ch = bh * k; g.drawImage(im, sx + (iw - cw) / 2, sy + (ih - ch) * top, cw, ch, bx, by, bw, bh); }
const cv = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
const meas = cv(4, 4).getContext('2d');
const lum = z => { const [r, g, b] = [1, 3, 5].map(i => parseInt(z.slice(i, i + 2), 16) / 255); return .3 * r + .59 * g + .11 * b; };

function barcode(g, x, y, w, h, seed, upright) {
  const r = rng(seed); g.fillStyle = '#f4f1e8'; g.fillRect(x, y, w, h); g.fillStyle = '#17171a'; const L = upright ? h : w, S = upright ? w : h; let p = L * .07;
  while (p < L * .92) { const q = L * (.008 + Math.floor(r() * 3) * .009); if (upright) g.fillRect(x + S * .14, y + p, S * .56, q); else g.fillRect(x + p, y + S * .12, q, S * .56); p += q + L * (.009 + Math.floor(r() * 3) * .008); }
  for (let i = 0; i < 9; i++) { const k = L * (.12 + i * .087); if (upright) g.fillRect(x + S * .77, y + k, S * .11, L * .045); else g.fillRect(x + k, y + S * .77, L * .045, S * .11); }
}
export function sticker(g, x, y, r, n, tilt = -.16) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = r * .16; g.shadowOffsetY = r * .06; g.fillStyle = '#ffe11f'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.shadowColor = 'transparent';
  const s = g.createRadialGradient(-r * .4, -r * .5, 0, 0, 0, r * 1.1); s.addColorStop(0, 'rgba(255,255,255,.5)'); s.addColorStop(.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(160,110,0,.28)'); g.fillStyle = s; g.fill();
  g.strokeStyle = '#d8281c'; g.lineWidth = r * .07; g.beginPath(); g.arc(0, 0, r * .84, 0, 7); g.stroke(); g.fillStyle = '#1c0d05'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${r * (n > 9 ? 1.02 : 1.24)}px Bricolage,sans-serif`; g.fillText(n, 0, r * .07); if (n === 6 || n === 9) g.fillRect(-r * .3, r * .56, r * .6, r * .085); g.restore();
}
/* hairline and outlined faces get lost on a printed spine, so those titles take a solid one there */
const SOLID = { aveu: 'futm', eng: 'bod', bsh: 'bri' }, spineFont = (x, px) => { const k = artOf(x)[6]; return sleeve(x) && SOLID[k] ? F[SOLID[k]].replace('F', px + 'px') : fontOf(x, px); };
/* a title along the spine, in its own typeface, on one line or two, as large as it goes */
function spineTitle(g, x, cx, cy, len, wide, ink) {
  g.font = spineFont(x, 100); const seen = new Map(), m = z => { let q = seen.get(z); if (!q) { const v = g.measureText(z); seen.set(z, q = { w: v.width, h: (v.actualBoundingBoxAscent + v.actualBoundingBoxDescent) / 100 }); } return q; }, tall = Math.max(.7, m(x.title).h), GAP = .2, words = pieces(x.title), n = words.length;
  let best = { px: Math.min(len / m(x.title).w * 100, wide / tall), lines: [x.title] };
  const offer = L => { if (L.some(z => z[0] === '-')) return; const q = L.map(m), k = L.length, high = q.reduce((v, o) => v + o.h, 0), px = Math.min(len / Math.max(...q.map(o => o.w)) * 100, wide / (high + GAP * (k - 1))); if (px > best.px * 1.1) best = { px, lines: L, pitch: high / k + GAP }; };
  for (let i = 1; i < n; i++) offer([joined(words.slice(0, i)), joined(words.slice(i))]);
  if (x.title.length > 44) for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) offer([joined(words.slice(0, i)), joined(words.slice(i, j)), joined(words.slice(j))]);
  g.save(); g.translate(cx, cy); g.rotate(Math.PI / 2); g.font = spineFont(x, best.px); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; way(g, x.title);
  best.lines.forEach((z, i) => { const q = g.measureText(z), mid = (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2; g.fillText(z, 0, mid + (i - (best.lines.length - 1) / 2) * best.px * (best.pitch || 0)); }); g.restore();
}
/* sun, thumbs and time: print fades unevenly and picks up specks */
function age(g, x0, y0, w, h, seed, k = 1) {
  const r = rng('age' + seed); g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); const f = r() * .13 * k; g.fillStyle = `rgba(255,236,206,${f})`; g.fillRect(x0, y0, w, h);
  const s = g.createLinearGradient(x0, y0, x0, y0 + h); s.addColorStop(0, `rgba(255,244,220,${.02 + r() * .13 * k})`); s.addColorStop(.35, 'rgba(255,244,220,0)'); s.addColorStop(1, `rgba(20,8,0,${r() * .16 * k})`); g.fillStyle = s; g.fillRect(x0, y0, w, h);
  for (let i = 0; i < 26 * k; i++) { g.fillStyle = r() < .5 ? 'rgba(255,250,240,.22)' : 'rgba(10,5,0,.2)'; const q = h * .0011 * (1 + r() * 2.4); g.fillRect(x0 + r() * w, y0 + r() * h, q, q * (1 + r() * 3)); } g.restore();
}
/* card sleeves are printed to the edge; plastic cases show a black border round the sheet */
export const isCard = x => rng('card' + x.id)() < .4;
export function paintSpine(g, x, w, h, rating) {
  const l = look(x), r = rng('spine' + x.id), card = isCard(x), b = card ? 0 : w * .05, ty = card ? 0 : h * .01; g.save(); g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); g.beginPath(); g.rect(b, ty, w - b * 2, h - ty * 2); g.clip(); g.fillStyle = l.ground; g.fillRect(0, 0, w, h); const sl = sleeve(x), ah = w * 1.12; if (sl) { const e = g.createLinearGradient(0, 0, 0, h); sl.e.forEach((z, i) => e.addColorStop(i / (sl.e.length - 1), z)); g.fillStyle = e; g.fillRect(0, 0, w, h); g.drawImage(...small(x), 0, ty, w, ah); } else { g.save(); g.translate(0, ty); drawArt(g, w, ah, x, 1.4, .5, .5, 1.12); g.restore(); } g.fillStyle = l.main; g.fillRect(0, ty + ah, w, h * .011); g.fillStyle = l.accent; g.fillRect(0, h * .965, w, h * .04);
  const top = ty + ah + h * .03, bottom = rating ? h * .85 - w * .36 : r() < .3 ? h * .855 : h * .95; spineTitle(g, x, w / 2, (top + bottom) / 2, (bottom - top) * .97, w * .64, l.title);
  if (rating) { sticker(g, w / 2, h * .955 - w * .42, w * .41, rating, (r() - .5) * .5); } else if (bottom < h * .9) barcode(g, w * .16, h * .866, w * .68, h * .09, x.id, true);
  age(g, 0, 0, w, h, x.id); g.restore();
}
function wrapText(g, text, x, y, w, lh, dry) { let line = ''; const put = () => { if (!dry) g.fillText(line, x, y, w); y += lh; }; for (const [word, gap] of pieces(text)) { const n = line ? line + gap + word : word; if (g.measureText(n).width > w && line) { put(); line = word; } else line = n; } if (line) put(); return y; }
export function paintFront(g, x, w, h, rating, t = 1.4) {
  const l = look(x), b = isCard(x) ? 0 : w * .022; g.save(); g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); g.beginPath(); g.rect(0, b, w - b, h - b * 2); g.clip(); if (sleeve(x)) return posterFront(g, x, w, h, b, rating, l); paintCard(g, x, w, h, t, h * .075);
  g.fillStyle = l.main; g.fillRect(0, b, w, h * .036); g.fillStyle = lum(l.main) > .5 ? '#161008' : '#fff'; g.font = `800 ${h * .0215}px Bricolage,sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('Snug Video', w * .05, b + h * .019); g.textAlign = 'right'; g.fillText(x.type + (x.year ? '  ' + x.year : ''), w * .95, b + h * .019);
  if (rating) sticker(g, w * .81, h * .15, w * .125, rating, .14); age(g, 0, 0, w, h, x.id + 'f', .8); g.restore();
}
function posterFront(g, x, w, h, b, rating, l) {
  const f = x.facts || {}, th = h * .043, bh = h * .056, dark = lum(l.main) > .5, y1 = h - b - bh; lay(g, x, 0, b + th, w, y1 - b - th, .35); g.fillStyle = l.main; g.fillRect(0, b, w, th); g.fillStyle = dark ? '#161008' : '#fff'; g.font = `800 ${h * .0225}px Bricolage,sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('Snug Video', w * .05, b + th * .54); g.textAlign = 'right'; g.fillText(x.type + (x.year ? '  ' + x.year : ''), w * .95, b + th * .54);
  g.fillStyle = '#0c0a0b'; g.fillRect(0, y1, w, bh + b); g.fillStyle = l.main; g.fillRect(0, y1, w, h * .0035); g.fillStyle = '#f2ede4'; g.font = `600 ${h * .021}px Bricolage,sans-serif`; g.textAlign = 'left'; g.fillText(f.genre || '', w * .05, y1 + bh * .54, w * .6); g.textAlign = 'right'; g.fillText((f.length || '').split(',')[0], w * .95, y1 + bh * .54);
  if (rating) sticker(g, w * .81, h * .165, w * .125, rating, .14); age(g, 0, 0, w, h, x.id + 'f', .55); g.restore();
}
const day = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
export function paintBack(g, x, w, h) {
  const l = look(x), f = x.facts || {}, b = isCard(x) ? 0 : w * .022, m = w * .075, iw = w - m * 2, u = h / 1500, by = h - m * .8 - 118 * u; g.save(); g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); g.beginPath(); g.rect(b, b, w - b, h - b * 2); g.clip(); g.fillStyle = l.ground; g.fillRect(0, 0, w, h);
  if (sleeve(x)) { const hh = 420 * u; lay(g, x, 0, 0, w, hh, .42); const s = g.createLinearGradient(0, 0, 0, hh); s.addColorStop(0, l.ground + '40'); s.addColorStop(.55, l.ground + 'b0'); s.addColorStop(.97, l.ground); g.fillStyle = s; g.fillRect(0, 0, w, hh + 2); }
  let y = sleeve(x) ? 236 * u : m * .95; const ft = fitTitle(x, iw, 150 * u, 3, 120 * u); g.fillStyle = l.ink; g.font = fontOf(x, ft.px); g.textAlign = 'left'; g.textBaseline = 'top'; way(g, x.title);
  for (const z of ft.lines) { g.fillText(z, m, y); y += ft.px * ft.lh; } g.direction = 'ltr'; y += 26 * u;
  const sw = (iw - 24 * u) / 3, shh = sleeve(x) ? -10 * u : sw * .64; if (!sleeve(x)) for (let i = 0; i < 3; i++) { g.save(); g.translate(m + i * (sw + 12 * u), y); g.fillStyle = l.ink; g.fillRect(-3 * u, -3 * u, sw + 6 * u, shh + 6 * u); drawArt(g, sw, shh, x, 1 + i * 3.7, [.35, .5, .66][i], .5, [1.7, 1, 1.35][i]); g.restore(); } y += shh + 34 * u; g.fillStyle = l.ink; g.textBaseline = 'top';
  const rows = [[f.by && f.by[0], f.by && f.by[1]], ['Cast', f.cast], ['Genre', f.genre], ['Language', f.lang], ['IMDb', f.score && `${f.score} out of 10${f.votes ? `, ${f.votes} votes` : ''}`], [CONFIG.where, f.stream], ['Rent or buy', f.buy]].filter(q => q[1]), plot = f.plot || (rows.length ? '' : 'Nothing written on this one yet. Edit it to add the story, the cast, or who told you to watch it.');
  const body = (k, dry) => { let v = y; const para = (z, px) => { g.font = `600 ${px * u * k}px Bricolage,sans-serif`; v = wrapText(g, z, m, v, iw, px * 1.34 * u * k, dry); }; if (plot) { para(plot, 46); v += 24 * u * k; } const lw = 284 * u; if (!rows.length) return v; if (!dry) { g.fillStyle = l.ink; g.globalAlpha = .4; g.fillRect(m, v, iw, 2 * u); g.globalAlpha = 1; } v += 18 * u * k;
    for (const [n, z] of rows) { if (!dry) { g.globalAlpha = .82; g.font = `500 ${32 * u * k}px Bricolage,sans-serif`; g.fillText(n, m, v + 1 * u, lw - 12 * u); g.globalAlpha = 1; } g.font = `700 ${33 * u * k}px Bricolage,sans-serif`; v = wrapText(g, z, m + lw, v, iw - lw, 41 * u * k, dry) + 10 * u * k; } return v; };
  let k = rows.length < 3 ? 1.3 : 1; while (k > .5 && body(k, true) > by - 8 * u) k -= .05; body(k);
  barcode(g, w - m - 300 * u, by, 300 * u, 118 * u, x.id); g.fillStyle = l.ink; g.textBaseline = 'alphabetic'; g.font = `800 ${50 * u}px Bricolage,sans-serif`; g.fillText(f.length ? f.length.split(',')[0] : x.type, m, by + 50 * u, iw - 330 * u); g.font = `600 ${28 * u}px Bricolage,sans-serif`; g.fillText((x.year ? x.year + '. ' : '') + (x.added ? 'Added ' + day(x.added) : x.checked && f.genre ? 'Checked ' + day(x.checked) : ''), m, by + 104 * u, iw - 330 * u);
  age(g, 0, 0, w, h, x.id + 'b', .7); g.restore();
}
/* what the television shows: a slow move over the poster, or the drawn card */
export function paintScreen(g, x, w, h, now) { g.direction = 'ltr'; if (!sleeve(x)) return paintCard(g, x, w, h, now, h * .08); const t = now * .07, l = look(x); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); lay(g, x, 0, 0, w, h, .32 + .3 * Math.sin(t), 1.02 + .1 * Math.sin(t * 1.7)); const s = g.createLinearGradient(0, h * .55, 0, h); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = s; g.fillRect(0, 0, w, h); const f = fitTitle(x, w * .88, h * .3, 2, h * .2); g.fillStyle = '#fff'; g.font = fontOf(x, f.px); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; way(g, x.title); f.lines.forEach((z, i) => g.fillText(z, w * .06, h * .93 - (f.lines.length - 1 - i) * f.px * f.lh)); }
/* the whole printed sheet as it goes round the case: back, spine, front */
export function paintWrap(x, h, rating) {
  const w = Math.round(h * (2 * CW + CT) / CH), k = cv(w, h), g = k.getContext('2d'), bw = w * BACK, sw = w * SPINE; paintBack(g, x, bw, h); g.save(); g.translate(bw, 0); paintSpine(g, x, sw, h, rating); g.restore(); g.save(); g.translate(bw + sw, 0); paintFront(g, x, bw, h, rating); g.restore(); return k;
}
/* ---- tiling surfaces ---- */
export function woodCanvas(base, dark, w = 1024, h = 256) {
  const k = cv(w, h), g = k.getContext('2d'), r = rng('wood'); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const y = r() * h, a = .02 + r() * .1; g.strokeStyle = r() < .62 ? dark : '#fff0d0'; g.globalAlpha = r() < .62 ? a : a * .5; g.lineWidth = .5 + r() * 2.2; g.beginPath(); const p = r() * 7, q = 2 + r() * 6; for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * 6.283 + p) * q + Math.sin(x / w * 12.566 + p * 2) * q * .3); g.stroke(); }
  g.globalAlpha = 1; for (let i = 0; i < 700; i++) { g.fillStyle = dark; g.globalAlpha = .1 + r() * .2; g.fillRect(r() * w, r() * h, 3 + r() * 16, .8); } return k;
}
export function laminateCanvas() {
  const k = cv(512, 512), g = k.getContext('2d'), r = rng('lam'); g.fillStyle = '#10256f'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { g.fillStyle = ['#0a1a52', '#2747ab', '#90a8ea', '#071038'][i % 4]; g.globalAlpha = .2 + r() * .5; const q = .8 + r() * 2.6; g.fillRect(r() * 512, r() * 512, q, q); } return k;
}
/* smears, fine scratches and dust: used as roughness, so they only show where light catches */
export function scuffCanvas() {
  const k = cv(512, 512), g = k.getContext('2d'), r = rng('scuff'); g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46; i++) { const x = r() * 512, y = r() * 512, q = 24 + r() * 90, s = g.createRadialGradient(x, y, 0, x, y, q); s.addColorStop(0, `rgba(${r() < .7 ? '190,190,190' : '20,20,20'},${.1 + r() * .24})`); s.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = s; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.save(); g.translate(dx, dy); g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); } }
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(235,235,235,${.1 + r() * .42})`; g.lineWidth = .5 + r() * .9; const x = r() * 512, y = r() * 512, a = (r() < .7 ? 1.5 : 0) + r() * .7, L = 8 + r() * 80; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * .5 + r() * 6, y + Math.sin(a) * L * .5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(240,240,240,${r() * .5})`; g.fillRect(r() * 512, r() * 512, 1.2, 1.2); } return k;
}
export function plate(w, h, fn) { const k = cv(w, h); fn(k.getContext('2d'), w, h); return k; }
