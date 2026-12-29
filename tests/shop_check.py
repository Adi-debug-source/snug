#!/usr/bin/env python3
"""Snug, worked by hand in a hidden Chrome with a throwaway profile: adding, editing, the bin, the list as a file, an empty shop.
    uv run --with playwright python tests/shop_check.py add|many|edit|bin|file|bad|empty [the page to test]"""
import base64, json, pathlib, sys, tempfile
from playwright.sync_api import sync_playwright
# every pair of cases on the shelves, as real boxes, tested on their separating axes; .02 is about two pixels
THROUGH=r"""(()=>{const T=__test,ids=T.names,inst=T.inst,A=inst.instanceMatrix.array,CW=1.38,CH=2.2,CT=.44,B=[];
const col=(m,o,k)=>[m[o+k*4],m[o+k*4+1],m[o+k*4+2]],len=v=>Math.hypot(...v);
const add=(m,o,name)=>{const a=[0,1,2].map(k=>col(m,o,k)),l=a.map(len);if(l[0]<.5)return;const h=[CW/2*l[0],CH/2*l[1],CT/2*l[2]];B.push({name,c:[m[o+12],m[o+13],m[o+14]],u:a.map((v,k)=>v.map(z=>z/l[k])),h});};
for(let i=0;i<inst.count;i++)add(A,i*16,ids[i]);
T.scene.children.forEach(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.visible&&o.material.userData&&o.material.userData.uniforms&&o.material.userData.uniforms.uWrap){o.updateMatrixWorld();add(o.matrixWorld.elements,0,'face@'+o.position.x.toFixed(2)+','+o.position.y.toFixed(2))}});
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],hits=[];
for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j],d=b.c.map((z,k)=>z-a.c[k]);if(len(d)>3.5)continue;let min=9;const ax=[...a.u,...b.u];for(const p of a.u)for(const q of b.u){const c=cr(p,q),l=len(c);if(l>1e-3)ax.push(c.map(z=>z/l))}
for(const x of ax){const r=(o)=>o.h[0]*Math.abs(dot(o.u[0],x))+o.h[1]*Math.abs(dot(o.u[1],x))+o.h[2]*Math.abs(dot(o.u[2],x));min=Math.min(min,r(a)+r(b)-Math.abs(dot(d,x)));if(min<=0)break}if(min>.0)hits.push([+min.toFixed(3),a.name,b.name])}
return {n:B.length,hits:hits.sort((x,y)=>y[0]-x[0])}})()"""

ROOT = pathlib.Path(__file__).resolve().parent.parent; TMP = pathlib.Path(tempfile.mkdtemp(prefix="snug_"))
def ready(pg): pg.wait_for_function("window.__test && __test.lit", timeout=25000)
def again(pg): pg.reload(); ready(pg)
def idle(pg): pg.wait_for_function("!__test.busy", timeout=9000)
def same(got, want, what):
    assert got == want, f"{what}: got {got!r}, wanted {want!r}"
    print("  ok", what)
def act(pg, words): pg.wait_for_timeout(500); pg.click(f"#acts >> text={words}"); pg.wait_for_timeout(500); idle(pg)
def has(pg, title): return pg.evaluate("t => TITLES.some(x => x.title === t)", title)
def ident(pg, title): return pg.evaluate("t => STOCK.find(x => x.title === t)?.id", title)
def kept(pg): return pg.evaluate("JSON.parse(localStorage.getItem(CONFIG.key))")
def write(pg, title, button="#cardsave", **more):
    pg.click("#add"); pg.fill("[name=title]", title)
    if more: pg.evaluate("document.getElementById('cardmore').open = true")
    for k, v in more.items(): pg.click(f"#cardkinds >> text={v}") if k == "kind" else pg.fill(f"[name={k}]", v)
    pg.click(button)
def put(pg, title, **more): write(pg, title, **more); pg.wait_for_timeout(900); act(pg, "Put it back"); pg.wait_for_function("!__test.held", timeout=5000)
def clear(pg): r = pg.evaluate(THROUGH); assert r["n"] > 0, "nothing measured"; hits = [h for h in r["hits"] if h[0] > .02]; assert not hits, hits; print("  ok no case passes through another")
def picture(pg, name="p.png", colour="#c02040"):
    f = TMP / name; f.write_bytes(base64.b64decode(pg.evaluate("c => { const k = document.createElement('canvas'); k.width = 900; k.height = 1350; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 900, 1350); g.fillStyle = '#ffd040'; g.fillRect(300, 400, 300, 300); return k.toDataURL('image/png').split(',')[1]; }", colour))); return f

def add(pg):
    n = pg.evaluate("STOCK.length"); pg.click("#add"); pg.click("#cardsave"); same([pg.inner_text("#cardbad"), pg.evaluate("STOCK.length")], ["It needs a title.", n], "no title, nothing added")
    pg.fill("[name=title]", "Zebra Crossing"); pg.evaluate("document.getElementById('cardmore').open = true"); pg.fill("[name=year]", "94"); pg.click("#cardsave"); same([pg.evaluate("STOCK.length"), "1994" in pg.inner_text("#cardbad")], [n, True], "a bad year is refused")
    pg.click("#cardclose"); pg.click("#add"); same(pg.input_value("[name=title]"), "Zebra Crossing", "closing the card keeps what was typed")
    pg.fill("[name=year]", "1994"); pg.click("#cardsave"); pg.wait_for_timeout(900); same(pg.evaluate("[__test.held, STOCK.length].join()"), f"zebra-crossing,{n + 1}", "it arrives in the hand"); act(pg, "Put it back"); pg.wait_for_function("!__test.held", timeout=5000); pg.wait_for_timeout(900); clear(pg)
    pg.click("#add"); pg.fill("[name=title]", "zebra crossing"); same("already" in pg.inner_text("#cardnote"), True, "a second copy is pointed out"); pg.fill("[name=title]", "Constructor"); pg.click("#cardagain"); pg.wait_for_timeout(300); same(pg.evaluate("document.getElementById('card').open"), True, "the card stays for another")
    pg.fill("[name=title]", "\u5343\u3068\u5343\u5c0b"); pg.click("#cardkinds >> text=Series"); pg.click("#cardsave"); pg.wait_for_timeout(900); act(pg, "Put it back"); again(pg)
    same(pg.evaluate("['Zebra Crossing', 'Constructor', '\u5343\u3068\u5343\u5c0b'].map(t => { const x = TITLES.find(o => o.title === t); return [x.kind, x.year, store.status(x.id)].join() })").__str__(), "['film,1994,to', 'film,,to', 'series,,to']", "all there after opening again")

def many(pg):
    n = pg.evaluate("STOCK.length"); room = pg.evaluate("__test.layers - 6 - STOCK.length"); assert room >= 5
    pg.evaluate(f"for (let i = 0; i < {room}; i++) Shop.added(store.add({{title: 'Extra ' + i, kind: 'film'}}), false)"); same(pg.evaluate("STOCK.length"), n + room, "the spare shelf space fills"); pg.wait_for_timeout(1500); clear(pg)
    write(pg, "One Too Many"); pg.wait_for_function("window.__test && __test.lit && __test.held === 'one-too-many'", timeout=25000); same(pg.evaluate("STOCK.length"), n + room + 1, "one more opens the page again with it in the hand, nothing lost")

def edit(pg):
    put(pg, "Kettle", year="2001"); i = ident(pg, "Kettle"); pg.evaluate("i => { store.watched(i, 7); store.unwatch(i); }", i); pg.evaluate("i => __test.inspect(i)", i); act(pg, "Edit"); pg.fill("[name=title]", "Kettle Two"); pg.fill("[name=plot]", "It boils."); pg.click("#cardkinds >> text=Series"); pg.click("#cardsave"); pg.wait_for_timeout(500)
    same(pg.evaluate("i => [byId[i].title, byId[i].kind, byId[i].year, byId[i].facts.plot, document.getElementById('ptitle').textContent].join('|')", i), "Kettle Two|series|2001|It boils.|Kettle Two", "changed, under the same id")
    act(pg, "Edit"); pg.set_input_files("#picfile", str(picture(pg))); pg.wait_for_function("!document.getElementById('carddrop').hidden"); pg.click("#cardsave"); pg.wait_for_timeout(700); src = pg.evaluate("i => OWN[i].src", i); same([src[:23], pg.evaluate("i => new Promise(r => { const m = new Image(); m.onload = () => r([m.width, m.height]); m.src = OWN[i].src; })", i)], ["data:image/jpeg;base64,", [620, 930]], "a picture is taken, cut down to size")
    again(pg); same([pg.evaluate("i => OWN[i].src", i) == src, pg.evaluate("i => OWN[i].s.e.length", i)], [True, 10], "the picture is there after opening again"); pg.evaluate("i => __test.inspect(i)", i); act(pg, "Edit"); pg.set_input_files("#picfile", {"name": "x.png", "mimeType": "image/png", "buffer": b"not a picture"}); pg.wait_for_timeout(300); same(["would not open" in pg.inner_text("#cardbad"), pg.evaluate("i => OWN[i].src", i) == src], [True, True], "a broken picture is refused and the old one stays")
    pg.click("#carddrop"); pg.click("#cardsave"); pg.wait_for_timeout(500); again(pg); same(pg.evaluate("i => [i in OWN, byId[i].title].join()", i), "false,Kettle Two", "back to a drawn cover")

def bin(pg):
    put(pg, "Umbrella Stand"); i = ident(pg, "Umbrella Stand"); n = pg.evaluate("TITLES.length"); inspect = lambda: pg.evaluate("i => __test.inspect(i)", i)
    pg.click("#canister"); same(pg.evaluate("__test.view"), "to", "an empty bin says so and stays shut"); inspect(); act(pg, "Remove"); pg.wait_for_timeout(1300); idle(pg); same([has(pg, "Umbrella Stand"), pg.evaluate("TITLES.length")], [False, n - 1], "removed")
    again(pg); pg.click("#canister"); pg.wait_for_timeout(700); same(pg.evaluate("[__test.view, __test.flow.join()].join('|')"), "gone|" + i, "in the bin after opening again"); clear(pg); inspect(); act(pg, "Put it back on the shelf"); same([has(pg, "Umbrella Stand"), pg.evaluate("__test.view")], [True, "to"], "put back on the shelf"); pg.wait_for_timeout(900); clear(pg)
    pg.evaluate("i => store.watched(i, 6)", i); pg.evaluate("i => { store.remove(i); Shop.refresh(); }", i); pg.click("#canister"); pg.wait_for_timeout(400); inspect(); act(pg, "Delete for good"); same(pg.evaluate("i => !!byId[i]", i), True, "deleting asks first"); act(pg, "Keep it"); act(pg, "Delete for good"); act(pg, "Delete it"); same(pg.evaluate("i => !!byId[i]", i), False, "deleted")
    pg.click("#toast button"); pg.wait_for_function("window.__test && __test.lit && !!document.querySelector('#kinds button')", timeout=25000); pg.wait_for_timeout(300); same(pg.evaluate("i => [store.isGone(i), store.rating(i)].join()", i), "true,6", "Undo brings it back, rating and all")
    pg.click("#canister"); pg.wait_for_timeout(400); inspect(); act(pg, "Delete for good"); act(pg, "Delete it"); again(pg); same(pg.evaluate("i => !!byId[i]", i), False, "still gone after opening again")

def file(pg):
    for t in ("Alpha Tea", "Beta Tea", "Gamma Tea"): pg.evaluate("t => Shop.added(store.add({ title: t, kind: 'film', year: 2000, facts: { plot: 'About ' + t } }), false)", t)
    pg.evaluate("s => Pictures.put('beta-tea', s)", "data:image/png;base64," + base64.b64encode(picture(pg).read_bytes()).decode()); pg.evaluate("() => { store.watched('alpha-tea', 9); store.remove('gamma-tea'); }"); count = pg.evaluate("STOCK.length"); own = pg.evaluate("CONFIG.handover")
    pg.click("#more"); 
    with pg.expect_download() as d: pg.click("#listdo >> text=Save it to a file")
    f = TMP / d.value.suggested_filename; d.value.save_as(f); j = json.loads(f.read_text()); same([f.name[:5], f.suffix, j["app"], len(j["titles"]), "beta-tea" in j["pictures"]], ["Snug_", ".json", "Snug", count, True], "saved to a file")
    look = "() => [store.rating('alpha-tea'), store.isGone('gamma-tea'), byId['beta-tea'].facts.plot, !!OWN['beta-tea']].join()"; want = "9,true,About Beta Tea,true"
    wipe = lambda: (pg.evaluate("async () => { localStorage.clear(); for (const d of await indexedDB.databases()) indexedDB.deleteDatabase(d.name); }"), again(pg))
    def load(path, button=None):
        pg.click("#more"); pg.set_input_files("#listfile", str(path)); pg.wait_for_timeout(400)
        if button: pg.evaluate("window.__old = 1"); pg.click(f"#listdo >> text={button}"); 
        pg.wait_for_function("!window.__old && window.__test && __test.lit", timeout=25000); pg.wait_for_timeout(400)
    wipe(); same(pg.evaluate("!!byId['alpha-tea']"), False, "a wiped browser has lost them")
    if own: load(f, "Add them to this shop")
    else: pg.click("#more"); pg.evaluate("window.__old = 1"); pg.set_input_files("#listfile", str(f)); pg.wait_for_function("!window.__old && window.__test && __test.lit", timeout=25000)
    same([pg.evaluate(look), pg.evaluate("STOCK.length")], [want, count], "loaded: ratings, the bin, words and picture"); again(pg); same(pg.evaluate(look), want, "and they stay")
    pg.evaluate("() => { store.watched('alpha-tea', 3); store.add({ title: 'Mine Alone', kind: 'film' }); }"); again(pg); load(f, "Add them to this shop"); same([pg.evaluate("store.rating('alpha-tea')"), pg.evaluate("STOCK.length"), has(pg, "Mine Alone")], [3, count + 1, True], "adding the same file again changes nothing already here")
    if own: pg.click("#more"); pg.set_input_files("#listfile", str(f)); pg.wait_for_timeout(400); same("Swap" in pg.inner_text("#listdo"), False, "this shop is never swapped for a file"); return
    load(f, "Swap this shop for that one"); same([pg.evaluate("store.rating('alpha-tea')"), has(pg, "Mine Alone")], [9, False], "swapped for the file"); pg.evaluate("window.__old = 1"); pg.click("#toast button"); pg.wait_for_function("!window.__old && window.__test && __test.lit", timeout=25000); same([pg.evaluate("store.rating('alpha-tea')"), has(pg, "Mine Alone"), pg.evaluate("!!OWN['beta-tea']")], [3, True, True], "Undo brings the old shop back")

def bad(pg):
    n = pg.evaluate("STOCK.length"); pg.click("#more"); f = TMP / "x.json"
    for words in ("not json", "[]", '{"app":"Snug","titles":[]}', '{"app":"Snug","version":9,"titles":[{"title":"x"}]}'): f.write_text(words); pg.set_input_files("#listfile", str(f)); pg.wait_for_timeout(250); same([pg.inner_text("#listhead"), pg.evaluate("STOCK.length")], ["That did not work", n], "refused: " + words[:30])
    f = TMP / "hostile.json"; f.write_text('{"app":"Snug","version":1,"titles":[{"id":"__proto__","title":"<img src=x onerror=window.__hit=1>","kind":"nope","year":"soon","facts":{"plot":{"a":1},"by":"x"},"extra":1},{"id":"constructor","title":"Two\\u0000 Lines\\n Long","year":2001},7,null,{"title":""}],"marks":{"done":{"constructor":99},"gone":[5]},"pictures":{"constructor":"https://example.com/x.png"}}')
    pg.evaluate("window.__old = 1"); pg.set_input_files("#listfile", str(f)); pg.wait_for_timeout(400)
    if pg.evaluate("window.__old && document.getElementById('listdo').textContent.includes('Add them')"): pg.click("#listdo >> text=Add them to this shop")
    pg.wait_for_function("!window.__old && window.__test && __test.lit", timeout=25000); r = pg.evaluate("() => { const a = STOCK.find(x => x.title.startsWith('<img')), b = STOCK.find(x => x.title === 'Two Lines Long'); return [a.kind, a.year, a.facts.plot, a.facts.by, 'extra' in a, a.id, store.status(b.id), b.id, window.__hit || 0, Object.keys(OWN).length, ({}).title || '']; }")
    same(r, ["other", None, "", None, False, "img-src-x-onerror-window-hit-1", "to", r[7], 0, 0, ""], "a hostile file comes in as plain words"); assert r[7] != "constructor"; pg.evaluate("i => __test.inspect(i)", r[5]); pg.wait_for_timeout(700); same(pg.evaluate("window.__hit || 0"), 0, "and stays plain in the hand")

def empty(pg):
    pg.click("#toast button"); pg.wait_for_timeout(600); same([pg.evaluate("STOCK.length"), pg.is_visible("#empty")], [0, True], "cleared out, and the empty shop explains itself"); again(pg); same([pg.evaluate("STOCK.length"), pg.is_visible("#empty")], [0, True], "still empty after opening again"); pg.click("#pick"); pg.focus("#list"); pg.keyboard.press("Enter"); pg.click("#returns"); pg.wait_for_timeout(200); pg.click("#returns")
    pg.click("#emptyadd"); pg.fill("[name=title]", "The Only One"); pg.click("#cardsave"); pg.wait_for_timeout(900); act(pg, "Watch tonight"); pg.wait_for_timeout(1500); idle(pg); same(pg.evaluate("[store.tonight, __test.n, document.getElementById('empty').hidden].join()"), "the-only-one,0,true", "one title, and it is in the player"); pg.click("#eject"); pg.wait_for_timeout(2600); same(pg.evaluate("__test.flow.join()"), "the-only-one", "ejected, back on the shelf"); clear(pg)

if __name__ == "__main__":
    part = sys.argv[1]; page = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT / "index.html"
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True, args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]); pg = b.new_page(viewport={"width": 1280, "height": 800}); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text)); pg.goto(f"file://{page}"); ready(pg)
        try: {"add": add, "many": many, "edit": edit, "bin": bin, "file": file, "bad": bad, "empty": empty}[part](pg)
        except Exception: pg.screenshot(path=TMP / "failed.png"); print("picture:", TMP / "failed.png"); raise
        finally: print("errors:", errs) if errs else None; b.close()
    assert not errs, errs; print(part, "ok")
