"""Builds the web companion from the Windows app: the same pages, styles and pictures, without the parts that need the launcher.
Run from anywhere: python3 web/build_assets.py. Written by hand in web/: web.js, web.css, sw.in.js, badge-links.js, manifest.webmanifest, icon.svg, vercel.json."""
import hashlib, re, shutil
from pathlib import Path

WEB = Path(__file__).resolve().parent
APP = WEB.parent / "app"
LEAVE = {"patch.js", "ball.js", "desktop.js", "versus.js", "versus.css"}   # they write to the game or belong to the app's window
PICTURES = ["art", "look/fx", "look/real", "look/a", "look/b", "look/l", "look/u"]
OLD = ["app.js", "style.css", "cards.json", "card-meta.json", "sw.js", "index.html"]

page = (APP / "index.html").read_text(encoding="utf-8")
scripts = [s for s in re.findall(r'<script src="([^"]+)"', page) if s not in LEAVE]
styles = [s for s in re.findall(r'<link rel="stylesheet" href="([^"]+)"', page) if s not in LEAVE]
data = ["synced_card_data.json", "animation-codes.json"]


def build():
    for name in OLD:
        (WEB / name).unlink(missing_ok=True)
    for name in scripts + styles + data:
        shutil.copyfile(APP / name, WEB / name)
    for folder in PICTURES:
        shutil.rmtree(WEB / folder, ignore_errors=True)
        shutil.copytree(APP / folder, WEB / folder)
    mine = ["web.js", "web.css", "badge-links.js"]
    html = f"""<!doctype html>
<!-- Written by build_assets.py. Edit app/index.html, web.js or web.css and run it again. -->
<html lang="en"><head><meta charset="utf-8"><title>MyTEAM Revival</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0d0e20">
<meta name="description" content="Your NBA 2K23 MyTEAM club, the whole card collection and the player auction house, on any device.">
<base href="./"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="art/myteam.png">
{''.join(f'<link rel="stylesheet" href="{s}">' for s in styles + ['web.css'])}</head><body class="web">
<header id="top"></header><main id="main" tabindex="-1"><div class="wb-load"><img src="art/myteam.png" alt="MyTEAM Revival"><i></i><noscript>This page needs JavaScript.</noscript></div></main><div id="modal" hidden></div><div id="toast" role="status"></div>
{chr(10).join(f'<script src="{s}"></script>' for s in ['web.js', 'badge-links.js'] + scripts)}</body></html>
"""
    (WEB / "index.html").write_text(html, encoding="utf-8", newline="\n")
    core = ["index.html", "manifest.webmanifest", "icon.svg", "art/myteam.png", *mine, *styles, *scripts, *data]
    mark = hashlib.sha256(b"".join((WEB / f).read_bytes() for f in core)).hexdigest()[:12]
    text = (WEB / "sw.in.js").read_text(encoding="utf-8").replace("'@MARK@'", f"'{mark}'").replace("'@FILES@'", ",".join(f"'./{f}'" for f in core))
    (WEB / "sw.js").write_text(text, encoding="utf-8", newline="\n")
    size = sum(f.stat().st_size for f in WEB.rglob("*") if f.is_file())
    print(f"Companion built: {len(scripts)} scripts, {len(styles)} style sheets, {size / 1e6:.0f} MB in web/")


if __name__ == "__main__":
    build()
