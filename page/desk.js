/* The paperwork: the card a title is written on, the list as a file, and what a new or empty shop says. */
const Desk = (() => {
  const $ = id => document.getElementById(id), MOST = 600, FACTS = ['genre', 'length', 'cast', 'lang', 'score', 'stream', 'plot'], card = $('card'), f = $('cardform'), field = n => f.elements[n];
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  let now = null, cover = 0, bare = false, fresh = null, rev = 1;                 /* now: the title being edited; fresh: a picture chosen but not yet saved */
  $('cardkinds').append(...KINDS.map(k => el('label', {}, el('input', { type: 'radio', name: 'kind', value: k.id }), el('span', {}, k.one))));
  const deal = () => 1 + Math.floor(Math.random() * 1e9);
  const written = () => { const who = field('by').value, old = now ? now.facts : {}, facts = { by: who.trim() ? [old.by ? old.by[0] : 'Made by', who] : null, votes: old.votes && old.score === field('score').value.trim() ? old.votes : '', buy: old.buy || '' }; for (const k of FACTS) facts[k] = field(k).value; const kind = field('kind').value || 'film'; return { title: field('title').value, year: field('year').value, kind, type: now && now.kind === kind ? now.type : kindOf(kind).one, facts, cover, bare }; };
  const pictured = () => !!fresh || !bare && !!now && !!(OWN[now.id] || POSTERS[now.art]);
  function draw() {
    const k = $('cardcover'), raw = written(), x = { ...tidy({ ...raw, title: raw.title.trim() || 'Your title' }), id: fresh ? '~new' : now ? now.id : 'new', art: fresh ? '~new' : now ? now.art : 'new', rev: fresh ? 'n' + rev : now ? now.rev : 0 }; if (fresh) delete x.bare; const paint = () => Shop.preview(k.getContext('2d'), x, k.width, k.height); if (Shop.whenPoster(x, () => { if (card.open) paint(); }) !== null || !x.bare) paint();
    $('cardshuffle').hidden = pictured(); $('carddrop').hidden = !pictured(); $('cardpic').textContent = pictured() ? 'Change the picture' : 'Use a picture';
    const z = plain(raw.title.trim()), twin = z && STOCK.find(o => o !== now && plain(o.title) === z && (!+raw.year || !o.year || +raw.year === o.year)); $('cardnote').textContent = twin ? store.isGone(twin.id) ? 'You have this one already. It is in the bin, where you can put it back.' : `You have this one already, on the ${store.status(twin.id) === 'done' ? 'Watched shelf' : 'shelf'}.` : '';
  }
  function open(x) {
    document.getElementById('toast')?.remove();
    if (!x && !now && f.dataset.draft) { card.showModal(); draw(); return; }                                    /* what was typed before it was closed */
    now = x || null; fresh = null; delete OWN['~new']; f.reset(); $('cardbad').textContent = ''; cover = x ? x.cover || 0 : deal(); bare = !!(x && x.bare); $('cardhead').textContent = x ? 'Edit this title' : 'Add a title'; $('cardsave').textContent = x ? 'Save' : 'Put it on the shelf'; $('cardagain').hidden = !!x; f.dataset.draft = '';
    const q = x ? x.facts || {} : {}; field('title').value = x ? x.title : ''; field('year').value = x && x.year || ''; field('kind').value = x ? x.kind : 'film'; field('by').value = q.by ? q.by[1] : ''; $('bylabel').textContent = q.by ? q.by[0] : 'Made by'; for (const k of FACTS) field(k).value = q[k] || ''; $('cardmore').open = !!x;
    card.showModal(); draw(); if (matchMedia('(pointer:fine)').matches || !x) field('title').focus();
  }
  async function save(again) {
    const bad = $('cardbad'); bad.textContent = ''; if (!field('title').value.trim()) { bad.textContent = 'It needs a title.'; field('title').focus(); return; } const y = field('year').value.trim(); if (y && !(/^\d{4}$/.test(y) && +y > 1880 && +y < 2100)) { bad.textContent = 'The year should be four figures, like 1994.'; field('year').focus(); return; }
    if (!now && STOCK.length >= MOST) { bad.textContent = `The shop holds ${MOST} titles and it is full.`; return; }
    const raw = written(), was = now; if (fresh) raw.bare = false; let x = was ? store.edit(was.id, raw) : store.add(raw), stuck = true; if (!x) return;
    if (fresh) { stuck = await Pictures.put(x.id, fresh).catch(() => false); x.rev++; } else if (was && bare && OWN[x.id]) { await Pictures.drop(x.id); x.rev++; }
    fresh = null; delete OWN['~new']; f.dataset.draft = ''; now = null; if (was) { card.close(); Shop.changed(x); }
    else if (again) { Shop.added(x, false); open(null); $('cardnote').textContent = x.title + ' is on the shelf.'; } else { card.close(); Shop.added(x, true); }
    if (!stuck) toast('The picture shows for now, but this browser would not keep it.', null, '', 9000); if (!store.kept) toast('This browser is not saving your list. Save it to a file before you close the page.', () => ShopFile.save(), 'Save it', 0);
  }
  async function picture(file) { if (!file) return; $('cardbad').textContent = ''; try { const src = await Pictures.fromFile(file); await Pictures.hold('~new', src); fresh = src; rev++; bare = false; touched(); draw(); } catch (e) { $('cardbad').textContent = 'That picture would not open. A JPEG or a PNG will.'; } }
  const touched = () => { if (!now) f.dataset.draft = field('title').value.trim() || fresh ? '1' : ''; };
  f.addEventListener('input', () => { touched(); draw(); }); f.addEventListener('submit', e => { e.preventDefault(); save(false); }); $('cardagain').onclick = () => save(true); $('cardclose').onclick = () => card.close(); card.addEventListener('close', () => { if (now) { now = null; fresh = null; delete OWN['~new']; } if (Shop.stale) location.reload(); });
  $('cardshuffle').onclick = () => { cover = -deal(); draw(); }; $('cardpic').onclick = () => { $('picfile').value = ''; $('picfile').click(); }; $('picfile').onchange = e => picture(e.target.files[0]); $('carddrop').onclick = () => { fresh = null; delete OWN['~new']; bare = !!now; if (!cover) cover = deal(); draw(); };
  card.addEventListener('dragover', e => e.preventDefault()); card.addEventListener('drop', e => { e.preventDefault(); picture([...e.dataTransfer.files].find(q => q.type.startsWith('image/'))); }); card.addEventListener('paste', e => { const q = [...e.clipboardData.files].find(o => o.type.startsWith('image/')); if (q) { e.preventDefault(); picture(q); } });
  /* ---- the list ---- */
  const list = $('listbox'), later = (words, undo) => sessionStorage.setItem('snug-said', JSON.stringify([words, undo])), again = () => location.reload();
  const line = (label, words, fn, cls = '') => el('li', {}, el('button', { class: cls, onclick: fn }, label), el('p', {}, words));
  function menu() {
    const n = STOCK.length, w = TITLES.filter(x => store.status(x.id) === 'done').length, g = store.removed.length, mine = store.samples;
    $('listhead').textContent = 'Your list'; $('listsum').textContent = n ? `${plural(n - g, 'title')}, ${w} watched${g ? `, ${g} in the bin` : ''}.` : 'Nothing on it yet.';
    $('listdo').replaceChildren(...[n && line('Save it to a file', 'Titles, ratings and pictures, all in one file. The shop lives in this browser only, so clearing its data clears the shop. Keep a copy.', () => { ShopFile.save(); list.close(); toast('Saved. Look in your downloads.', null, '', 5000); }), line('Load a list from a file', 'One this page saved, here or on another computer.', () => { $('listfile').value = ''; $('listfile').click(); }), g && line(`Look in the bin (${g})`, 'Tapes you removed. Put one back, or delete it for good.', () => { list.close(); Shop.show('gone'); }), mine.length && line('Clear out the made-up ones', `${plural(mine.length, 'tape')} the shop opened with. Yours stay.`, clear)].filter(Boolean)); list.showModal();
  }
  function clear() { if (list.open) list.close(); Shop.erase(store.samples, 'The made-up tapes are gone'); }
  function borrow() { store.take(CONFIG.starters.map(t => ({ ...t, sample: true }))); again(); }
  async function load(file) {
    if (!file) return; let d; const say = (head, words, ...lines) => { $('listhead').textContent = head; $('listsum').textContent = words; $('listdo').replaceChildren(...lines); if (!list.open) list.showModal(); };
    try { d = await ShopFile.read(file); } catch (e) { say('That did not work', e.message, line('Try another file', 'Nothing here has changed.', () => { $('listfile').value = ''; $('listfile').click(); })); return; }
    const n = plural(d.titles.length, 'title'), only = STOCK.every(x => x.sample), go = async swap => { if ((swap ? 0 : STOCK.length) + d.titles.length > MOST) { say('That is too many', `The shop holds ${MOST} titles. That file has ${d.titles.length}${swap ? '' : `, and there are ${STOCK.length} here`}.`); return; } say('One moment', 'Putting them on the shelves.'); const r = await ShopFile.take(d, swap); if (!store.kept) { say('That did not fit', 'This browser would not keep a list that size. Nothing has been saved.'); return; } later((swap ? `Loaded ${plural(r.n, 'title')}` : r.n ? `Added ${plural(r.n, 'title')}` : 'Every one of those was here already') + (r.lost ? `. ${plural(r.lost, 'picture')} would not open` : ''), true); again(); };
    if (only && !CONFIG.handover) return go(true);
    say(`That file holds ${n}`, 'What should happen to them?', line('Add them to this shop', 'What is here stays as it is. Any it already has are skipped.', () => go(false), 'y'), !CONFIG.handover ? line('Swap this shop for that one', 'What is here now goes, and the file takes its place. You get one chance to undo it.', () => go(true)) : '');
  }
  $('listfile').onchange = e => load(e.target.files[0]); $('listclose').onclick = () => list.close(); list.addEventListener('close', () => { if (Shop.stale) location.reload(); });
  for (const d of [card, list]) d.addEventListener('pointerdown', e => { if (e.target === d && !(d === card && now)) d.close(); });
  $('add').onclick = $('emptyadd').onclick = () => open(null); $('more').onclick = menu; $('emptyload').onclick = () => { $('listfile').value = ''; $('listfile').click(); }; $('emptyborrow').onclick = borrow; $('emptyborrow').hidden = !CONFIG.starters.length;
  return {
    add: () => open(null), edit: x => open(x), menu,
    /* what the shop has to say when it opens */
    opened() { const said = sessionStorage.getItem('snug-said'); sessionStorage.removeItem('snug-said'); if (said) { const [words, undo] = JSON.parse(said); toast(words, undo ? async () => { const b = await Pictures.before.get().catch(() => null); if (b) { store.revert(b); await Pictures.before.drop().catch(() => {}); } again(); } : null, 'Undo', 15000); return; } Pictures.before.drop().catch(() => {}); if (CONFIG.starters.length && store.samples.length === STOCK.length && STOCK.length && !localStorage.getItem(CONFIG.key)) toast('These tapes are made up, so you can try the place.', clear, 'Clear them out', 20000); },
  };
})();
