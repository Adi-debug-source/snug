"""Put the page together: one HTML file with the fonts, the code and the opening tapes inside it, fetching nothing.

    python3 pack.py            writes index.html

Python standard library only. The 3D code is already bundled; esbuild is needed only after a change in page/shop."""
import base64, hashlib, json, os, pathlib, re, shutil, subprocess
HERE = pathlib.Path(__file__).resolve().parent; PAGE = HERE / "page"
FACES = {"Bricolage": [("BricolageGrotesque-Text", "400 800", "normal")], "Unbounded": [("Unbounded-ExtraBold", "800", "normal")], "Caprasimo": [("Caprasimo-Regular", "400", "normal")], "BungeeShade": [("BungeeShade-Regular", "400", "normal")],
         "BungeeInline": [("BungeeInline-Regular", "400", "normal")], "Fraunces": [("Fraunces-Black-Soft-Wonk", "900", "normal"), ("Fraunces-BlackItalic-Soft-Wonk", "900", "italic")]}
class PageError(Exception): pass

def bundle():
    """The page's 3D code as one script, remade when its sources change."""
    src = sorted((PAGE / "shop").glob("*.js")) + sorted((PAGE / "vendor").glob("*.js")); mark = "/*" + hashlib.sha1(b"".join(f.read_bytes() for f in src)).hexdigest() + "*/"; out = PAGE / "shop.bundle.js"
    if out.exists() and out.read_text().startswith(mark): return out.read_text()
    tool = os.environ.get("ESBUILD") or shutil.which("esbuild")
    if not tool or not pathlib.Path(tool).exists(): raise PageError("page/shop changed and esbuild was not found, so it cannot be bundled. Install it, or set ESBUILD to where it is")
    r = subprocess.run([tool, "shop/main.js", "--bundle", "--format=iife", "--minify", "--legal-comments=inline", "--charset=utf8", "--alias:three=./vendor/three.module.min.js", "--log-level=warning"], cwd=PAGE, capture_output=True, text=True)
    if r.returncode or not r.stdout: raise PageError("esbuild: " + r.stderr.strip()[:300])
    out.write_text(mark + r.stdout); return mark + r.stdout

def js(v): return json.dumps(v, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
def b64(f): return base64.b64encode(f.read_bytes()).decode()
def put(text, name, value):
    text, n = re.subn(r"/\*" + name + r"\*/.*?/\*END\*/", lambda m: js(value), text, flags=re.S)
    if n != 1: raise PageError(f"{name} has no place in core.js")
    return text

def pack(fonts, rows=(), marks=None, config=None, kinds=None, posters=None, notice=""):
    """The whole page as text. posters is the script that holds them."""
    script = lambda z: "<script>\n" + z.replace("</script", "<\\/script") + "\n</script>"
    core = put(put((PAGE / "core.js").read_text(), "LIST", list(rows)), "MARKS", marks); core = put(core, "CONFIG", config) if config else core; core = put(core, "KINDS", kinds) if kinds else core
    html = (PAGE / "template.html").read_text().replace("<!--NOTICE-->", "<!--\n" + re.sub(r"-{2,}", lambda m: "=" * len(m[0]), notice.strip()) + "\n-->" if notice else "")
    html = re.sub(r"/\*FONTS:([\w, ]+)\*/", lambda m: "\n".join(f"@font-face{{font-family:{n.strip()};font-weight:{w};font-style:{st};src:url(data:font/woff2;base64,{b64(fonts / (f + '.woff2'))}) format('woff2')}}" for n in m[1].split(",") for f, w, st in FACES[n.strip()]), html)
    empty = "const SLEEVES={},POSTERS={},TILE={w:1,h:1,cols:1,src:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='};"
    html = html.replace("<script>/*POSTERS*/</script>", script(posters or empty)); names = re.findall(r'<script src="([\w.]+)"></script>', html); parts = {}
    for n in names: parts[n] = core if n == "core.js" else bundle() if n == "shop.bundle.js" else (PAGE / n).read_text()
    html = re.sub(r'<script src="([\w.]+)"></script>\n?', lambda m: script(parts[m[1]]) + "\n" if parts[m[1]] else "", html)
    if "<script src=" in html or "/*LIST*/" in html or "/*POSTERS*/" in html or html.count("</html>") != 1: raise PageError("a part of the page is missing")
    return html

def licences():
    """Every licence the finished file has to carry, once each."""
    ofl = sorted((HERE / "fonts").glob("OFL-*.txt")); body = ofl[0].read_text(); body = body[body.index("This Font Software is licensed"):]
    return "\n\n".join(["Snug\n\n" + (HERE / "LICENSE").read_text().strip(), "three.js, which draws the shop\n\n" + (PAGE / "vendor" / "three_LICENSE.txt").read_text().strip(), "The typefaces\n\n" + "\n".join(f.read_text().splitlines()[0] for f in ofl) + "\n\n" + body.strip()])

if __name__ == "__main__":
    config = {"key": "snug", "handover": False, "where": "Where to watch", "starters": json.loads((HERE / "starters.json").read_text(encoding="utf-8"))}
    (HERE / "index.html").write_text(pack(HERE / "fonts", config=config, notice=licences()), encoding="utf-8"); print("index.html,", round((HERE / "index.html").stat().st_size / 1e6, 1), "MB")
