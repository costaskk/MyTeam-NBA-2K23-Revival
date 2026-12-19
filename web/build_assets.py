"""Build the compact card catalog and standalone Supabase Edge Function."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = Path(__file__).resolve().parent
EDGE = ROOT / "supabase" / "functions" / "myteam-web"

source = (ROOT / "app" / "cards.js").read_text(encoding="utf-8")
decoder = json.JSONDecoder()
meta_marker = "window.META="
meta_start = source.index(meta_marker) + len(meta_marker)
meta, _ = decoder.raw_decode(source[meta_start:])
marker = "window.CARDS="
start = source.index(marker) + len(marker)
end = source.index("];", start) + 1
cards = json.loads(source[start:end])
set_marker = "window.SETN="
set_start = source.index(set_marker) + len(set_marker)
set_end = source.index("];", set_start) + 1
sets = json.loads(source[set_start:set_end])
teams = "76ers,Bucks,Bulls,Cavaliers,Celtics,Clippers,Grizzlies,Hawks,Heat,Hornets,Jazz,Kings,Knicks,Lakers,Magic,Mavericks,Nets,Nuggets,Pacers,Pelicans,Pistons,Raptors,Rockets,Spurs,Suns,Thunder,Timberwolves,Trail Blazers,Warriors,Wizards".split(",")
cache_path = WEB / "synced_card_data.json"
cache = json.loads(cache_path.read_text(encoding="utf-8")) if cache_path.exists() else {"art": {}, "st": {}, "an": {}}
# Merge the desktop's latest cache when building locally; the checked-in snapshot keeps clean builds reproducible.
local_cache_path = ROOT / "save" / "2kdb_cache.json"
if local_cache_path.exists():
    local_cache = json.loads(local_cache_path.read_text(encoding="utf-8-sig"))
    cache["art"] = {**cache.get("art", {}), **local_cache.get("art", {})}
    cache["st"] = {**cache.get("st", {}), **local_cache.get("st", {})}
    cache["an"] = {**cache.get("an", {}), **local_cache.get("an", {})}
    cache_path.write_text(json.dumps(cache, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
tendency_names = {str(v): k for k, v in meta.get("T", {}).items()}
src_marker = "window.SRC="
src_start = source.index(src_marker) + len(src_marker)
src_data, _ = decoder.raw_decode(source[src_start:])
catalog = []
for card in cards:
    row = {k: card.get(k) for k in ("id", "n", "o", "g", "p", "q", "f", "a", "b", "h", "w")}
    row["s"] = sets[card["s"]] if isinstance(card.get("s"), int) and card["s"] < len(sets) else card.get("s")
    row["team"] = teams[card["t"]] if isinstance(card.get("t"), int) and card["t"] < len(teams) else "NBA"
    row["art"] = cache.get("art", {}).get(card["id"], "")
    source_index = card.get("x", -1)
    if isinstance(source_index, int) and 0 <= source_index < len(src_data):
        row["baseTendencies"] = [ord(value) - 40 for value in src_data[source_index][0]]
    detail = cache.get("st", {}).get(card["id"], {})
    if detail:
        row["exact"] = detail.get("a", {})
        row["tendencies"] = {tendency_names.get(str(k), str(k)): v for k, v in detail.get("t", {}).items()}
        row["hotZones"] = detail.get("z", "")
        row["animations"] = detail.get("g", {})
        row["duo"] = detail.get("d", {})
    catalog.append(row)
cards_json = json.dumps(catalog, separators=(",", ":"), ensure_ascii=False)
(WEB / "cards.json").write_text(cards_json, encoding="utf-8")
meta_json = json.dumps({"tendencyNames": tendency_names}, separators=(",", ":"), ensure_ascii=False)
(WEB / "card-meta.json").write_text(meta_json, encoding="utf-8")

assets = {}
for name, mime in (
    ("index.html", "text/html; charset=utf-8"),
    ("app.js", "text/javascript; charset=utf-8"),
    ("style.css", "text/css; charset=utf-8"),
    ("cards.json", "application/json; charset=utf-8"),
    ("card-meta.json", "application/json; charset=utf-8"),
    ("manifest.webmanifest", "application/manifest+json; charset=utf-8"),
    ("icon.svg", "image/svg+xml"),
    ("sw.js", "text/javascript; charset=utf-8"),
):
    assets[name] = {"type": mime, "body": (WEB / name).read_text(encoding="utf-8")}

serialized = json.dumps(assets, separators=(",", ":"), ensure_ascii=False)
entry = f'''const ASSETS = {serialized};
const FUNCTION_BASE = "/myteam-web";
Deno.serve(async (req: Request) => {{
  const url = new URL(req.url);
  const at = url.pathname.indexOf(FUNCTION_BASE);
  const rest = at < 0 ? url.pathname : url.pathname.slice(at + FUNCTION_BASE.length);
  const name = decodeURIComponent(rest.replace(/^\\/+/, "")).replace(/\\/+$/, "") || "index.html";
  const file = ASSETS[name];
  if (!file) return new Response("Not found", {{ status: 404 }});
  const headers: Record<string, string> = {{
    "content-type": file.type,
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "cache-control": name === "index.html" ? "no-store" : "public, max-age=300",
  }};
  if (name === "index.html") headers["content-security-policy"] = "default-src 'self'; connect-src 'self' https://acjftwnezgcyhdeengpc.supabase.co; script-src 'self'; style-src 'self'; img-src 'self' data: https://2kdb.net https://img.2kdb.net; manifest-src 'self'; worker-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'";
  return new Response(file.body, {{ status: 200, headers }});
}});
'''
EDGE.mkdir(parents=True, exist_ok=True)
(EDGE / "index.ts").write_text(entry, encoding="utf-8")
print(f"Generated {len(catalog)} cards ({len(cards_json)} bytes) and {EDGE / 'index.ts'} ({len(entry)} bytes).")
