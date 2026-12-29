"""Builds preview.html: the three sample styles in one self-contained file."""
import base64, json, mimetypes, pathlib, re, subprocess, tempfile

root = pathlib.Path(__file__).parent
assets, concepts = root / "assets", root / "concepts"
tmp = pathlib.Path(tempfile.mkdtemp())
images, fonts = {}, {}

def b64(path):
    return base64.b64encode(path.read_bytes()).decode()

def image(name):
    if name not in images:
        src = assets / name
        mime = mimetypes.guess_type(name)[0] or "image/webp"
        if src.suffix == ".png":  # large illustrations: re-encode as JPEG
            out = tmp / (src.stem + ".jpg")
            subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "85", src, "--out", out],
                           check=True, capture_output=True)
            src, mime = out, "image/jpeg"
        images[name] = f"data:{mime};base64,{b64(src)}"
    return name

def scope(css, prefix):
    def rule(m):
        sels = [s.strip() for s in m.group(1).split(",")]
        return ",".join(f"{prefix} {s}" for s in sels) + "{" + m.group(2) + "}"
    return re.sub(r"([^{}]+)\{([^{}]*)\}", rule, re.sub(r"/\*.*?\*/", "", css, flags=re.S))

# shared rules from base.css, minus the screen-only page chrome
base = (concepts / "base.css").read_text()
base = base.split("@media print")[0]
base = re.sub(r"@font-face\{[^}]*\}|@page\{[^}]*\}|html\{[^}]*\}", "", base)
base = base.replace("body{", ".deck{").replace(":root{", ".deck{")
base = re.sub(r"\*\{", ".deck *{", base)

styles, columns = [base.replace("margin:8mm auto", "margin:0 0 6mm")], []
for key, file, title in [("a", "a-editorial", "A · Editorial magazine"),
                         ("b", "b-unwrap", "B · Unwrapping a gift"),
                         ("c", "c-illustrated", "C · Illustrated story")]:
    html = (concepts / f"{file}.html").read_text()
    css = re.search(r"<style>(.*?)</style>", html, re.S).group(1)
    styles.append(scope(css, f".deck.{key}"))
    body = re.search(r"<body>(.*)</body>", html, re.S).group(1)
    body = re.sub(r'src="\.\./assets/([^"]+)"', lambda m: f'data-img="{image(m.group(1))}"', body)
    columns.append(f'<div class="col" data-key="{key}"><h3>{title}</h3><div class="deck {key}">{body}</div></div>')

faces = "".join(f"@font-face{{font-family:Poppins;font-weight:{w};src:url(data:font/ttf;base64,{b64(assets/'fonts'/f'poppins-{w}.ttf')})}}"
                for w in (300, 400, 500, 600, 700, 800))

shell = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>BIGGIFT deck: 3 style options</title><style>
__FACES____STYLES__
body{margin:0;background:#2b2b2f;font-family:Poppins,sans-serif}
nav{position:sticky;top:0;z-index:9;display:flex;flex-wrap:wrap;gap:8px;padding:10px 14px;background:#18181b}
nav button{font:600 13px Poppins,sans-serif;border:1px solid #55555c;background:none;color:#fff;border-radius:20px;padding:7px 15px;cursor:pointer}
nav button.on{background:#DA251C;border-color:#DA251C}
main{display:flex;gap:14px;padding:14px;justify-content:center;align-items:flex-start}
.col h3{color:#fff;font:600 13px Poppins,sans-serif;margin:0 0 8px}
.col .page{cursor:zoom-in}
main.one .col .page{cursor:default}
</style></head><body>
<nav><button data-view="all">Compare all 3</button><button data-view="a">A · Editorial</button><button data-view="b">B · Unwrapping</button><button data-view="c">C · Illustrated</button></nav>
<main>__COLUMNS__</main>
<script>
const IMG = __IMAGES__;
document.querySelectorAll('[data-img]').forEach(el => el.src = IMG[el.dataset.img]);
const main = document.querySelector('main'), cols = [...main.children], W = 1122.5;
let view = 'all';
function fit() {
  const one = view !== 'all';
  main.classList.toggle('one', one);
  cols.forEach(c => c.hidden = one && c.dataset.key !== view);
  const room = one ? innerWidth - 40 : (innerWidth - 60) / 3;
  cols.forEach(c => { c.style.width = Math.min(room, W) + 'px'; c.querySelector('.deck').style.zoom = Math.min(room / W, 1); });
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
}
function show(v) { view = v; fit(); scrollTo(0, 0); }
document.querySelector('nav').onclick = e => e.target.dataset.view && show(e.target.dataset.view);
cols.forEach(c => c.querySelector('.deck').onclick = () => view === 'all' && show(c.dataset.key));
addEventListener('resize', fit);
fit();
</script></body></html>"""

out = root / "preview.html"
out.write_text(shell.replace("__FACES__", faces).replace("__STYLES__", "\n".join(styles))
               .replace("__COLUMNS__", "".join(columns)).replace("__IMAGES__", json.dumps(images)))
print(out, f"{out.stat().st_size/1e6:.1f} MB", len(images), "images")
