#!/usr/bin/env python3
"""Bot de FuegoSur: lee los datos públicos de Outerpedia y escribe datos-auto.js.

Uso: python bot/actualizar.py RUTA_A_OUTERPEDIA

Agrega solo lo nuevo (personajes, tiers, códigos, banners, desafíos, noticias,
videos y artículos de prensa sobre el juego).
La página mezcla datos-auto.js con sus datos propios al cargar, así que si no hay
nada nuevo el archivo queda igual y no se hace ningún commit.
"""
import json, os, re, sys, datetime, urllib.request, urllib.parse, html
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

OP = sys.argv[1] if len(sys.argv) > 1 else "outerpedia"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "datos-auto.js")
today = datetime.datetime.now(datetime.timezone.utc).date()
TODAY = today.isoformat()

EL = {"fire": "Fuego", "water": "Agua", "earth": "Tierra", "light": "Luz", "dark": "Oscuridad"}
CL = {"striker": "Atacante", "defender": "Defensor", "ranger": "Ranger", "mage": "Mago", "healer": "Sanador"}
CH = {"start": "Inicio", "join": "Compañero", "finish": "Finalizador"}
ITEM = {"SYS_ASSET_FREE_CRYSTAL": "Éter", "SYS_ASSET_GOLD": "Oro", "21201": "Transistone",
        "1000002": "boletos de reclutamiento especial", "SYS_ASSET_STAMINA": "Estamina"}


def load(rel):
    with open(os.path.join(OP, rel), encoding="utf-8") as f:
        return json.load(f)


def as_list(d):
    if isinstance(d, list):
        return d
    for v in d.values():
        if isinstance(v, list):
            return v
    return list(d.values())


def site_chars():
    """Personajes que ya trae app.js (id -> nombre que usa la página)."""
    s = open(os.path.join(ROOT, "app.js"), encoding="utf-8").read()
    i = s.index("var CHARS=") + len("var CHARS=")
    arr, _ = json.JSONDecoder().raw_decode(s[i:])
    return {c["id"]: c["full"] for c in arr}


def num(v):
    try:
        return f"{int(v):,}".replace(",", ".")
    except Exception:
        return str(v)


# Artículos de prensa sobre el juego (Pocket Gamer, Inven Global, etc.).
# Se buscan en Google Noticias; si no hay conexión se conservan los anteriores.
PRESS_SEED = [
    {"f": "2026-12-08", "t": "Outerplane welcomes Christmas with new character and 130 Limited Recruitment Tickets up for grabs", "src": "Pocket Gamer",
     "u": "https://www.pocketgamer.com/outerplane/christmas-2026-update/"},
    {"f": "2026-12-08", "t": "OUTERPLANE Launches Major Christmas Update", "src": "Inven Global",
     "u": "https://www.invenglobal.com/articles/29679/outerplane-launches-major-christmas-update"},
]

def fetch_press():
    out = []
    for hl, gl, ceid in (("en-US", "US", "US:en"), ("es-419", "CL", "CL:es-419")):
        url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": "Outerplane when:30d", "hl": hl, "gl": gl, "ceid": ceid})
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (FuegoSur bot)"})
            root = ET.fromstring(urllib.request.urlopen(req, timeout=20).read())
        except Exception as e:
            print("Prensa: no se pudo leer Google Noticias (", e, ")")
            continue
        for it in root.iter("item"):
            t = html.unescape(it.findtext("title") or "")
            src = it.findtext("source") or ""
            if src and t.endswith(" - " + src):
                t = t[: -len(src) - 3]
            if "outerplane" not in t.lower():
                continue
            try:
                f = parsedate_to_datetime(it.findtext("pubDate")).date().isoformat()
            except Exception:
                f = TODAY
            out.append({"f": f, "t": t.strip(), "src": src, "u": it.findtext("link") or ""})
    return out


def main():
    have = site_chars()
    try:
        guias = json.load(open(os.path.join(ROOT, "personajes.json"), encoding="utf-8")).get("b", {})
    except Exception:
        guias = {}
    gen = {str(c["id"]): c for c in as_list(load("data/generated/characters.json"))}
    cur = load("data/curated/characters.json")
    banners_all = as_list(load("data/curated/banner.json"))
    bname = {b["id"]: b["name"] for b in banners_all}

    names = dict(have)
    used = set(have.values())
    new_chars = []
    for cid, c in sorted(gen.items()):
        if cid in have:
            continue
        en = c["name"].get("en") or cid
        nick = (c.get("nickname") or {}).get("en", "")
        full = bname.get(cid) or (f"{nick} {en}".strip() if en in used else en)
        names[cid] = full
        cu = cur.get(cid, {})
        new_chars.append({
            "id": cid, "n": c["name"].get("es") or en, "en": en, "full": full,
            "nick": (c.get("nickname") or {}).get("es", ""), "ln": en,
            "e": EL.get(c.get("element"), c.get("element")), "c": CL.get(c.get("class"), c.get("class")),
            "r": int(c.get("rarity") or 3), "ch": CH.get(c.get("chainType"), ""), "cht": c.get("chainType"),
            "p": f"https://img.outerpedia.com/images/characters/portrait/CT_{cid}.webp",
            "b": [x.get("n", "") for x in guias.get(cid, [])], "tg": [], "ro": cu.get("role"), "rk": cu.get("rank"), "rp": cu.get("rankPvp"), "auto": 1,
        })

    tiers = {cid: [v.get("rank"), v.get("rankPvp")] for cid, v in cur.items() if v.get("rank") or v.get("rankPvp")}

    codes = []
    for k in as_list(load("data/curated/coupons.json")):
        if k.get("end", "0") < TODAY:
            continue
        desc = " + ".join(f"{num(q)} {ITEM.get(i, 'objetos')}" for i, q in (k.get("description") or {}).items())
        codes.append([k["code"], desc or "Recompensa", k["end"]])

    yesterday = (today - datetime.timedelta(days=1)).isoformat()
    banners = [b for b in banners_all if b["end"] >= yesterday]

    jc = []
    sched = load("data/generated/content-schedule.json")
    for j in sched.get("jointChallenge", []):
        if j["end"][:10] < TODAY:
            continue
        jc.append({"n": j["name"].get("es") or j["name"].get("en"), "start": j["start"], "end": j["end"],
                   "bonus": [names.get(b, (gen.get(b, {}).get("name") or {}).get("es", b)) for b in j.get("bonusCharacters", [])]})

    posts = load("data/patch-notes/posts.json")
    posts = as_list(posts.get("posts", posts)) if isinstance(posts, dict) else posts
    en = [p for p in posts if p.get("lang") == "en" and p.get("date", "") >= (today - datetime.timedelta(days=30)).isoformat()]
    en.sort(key=lambda p: p.get("date", ""), reverse=True)
    def snippet(h):
        t = re.sub(r"<[^>]+>", "\n", h or "")
        t = re.sub(r"&[a-z#0-9]+;", " ", t)
        t = re.sub(r"\s*\n\s*", " ", t).strip()
        t = re.sub(r"^(Dear Masters,?)\s*", "", t)
        return (t[:260] + "…") if len(t) > 260 else t
    def media(h):
        out = []
        for m in re.findall(r'<img[^>]+src="([^"]+)"', h or "") + re.findall(r'href="(https?://[^"]+\.(?:png|jpe?g|webp))"', h or ""):
            u = ("https://img.outerpedia.com" + m) if m.startswith("/images/") else m
            if u.startswith("http") and u not in out:
                out.append(u)
        return out[:4]
    news = []
    for p in en[:12]:
        n = {"f": p["date"], "t": re.sub(r"\s+", " ", p["title"]).strip(), "k": p.get("type", "notice"),
             "d": snippet(p.get("content", "")), "i": media(p.get("content", ""))}
        if p.get("slug"):
            n["u"] = "https://annoucements.outerplane.major7.kr/%s/%s/" % (p["date"][:10].replace("-", "/"), p["slug"])
        news.append(n)
    # videos oficiales de YouTube (PV de personajes) de los últimos 60 días
    lim = (today - datetime.timedelta(days=60)).isoformat()
    vids = []
    for cid, c in cur.items():
        for v in (c.get("videos") or []):
            if v.get("platform") == "youtube" and (v.get("uploadDate") or "")[:10] >= lim:
                vids.append({"f": v["uploadDate"][:10], "t": v.get("title") or "Video oficial", "k": "video", "y": v["id"], "d": ""})
    vids.sort(key=lambda v: v["f"], reverse=True)
    news += vids[:8]

    prev_press = []
    if os.path.exists(OUT):
        m0 = re.search(r"/\*DATA\*/(.*)/\*END\*/", open(OUT, encoding="utf-8").read(), re.S)
        if m0:
            prev_press = json.loads(m0.group(1)).get("press", [])
    lim_p = (today - datetime.timedelta(days=45)).isoformat()
    press, seen = [], set()
    for a in fetch_press() + PRESS_SEED + prev_press:
        k = re.sub(r"[^a-z0-9]", "", a["t"].lower())[:60]
        ku = a.get("u", "").split("?")[0].rstrip("/")
        if a["f"] >= lim_p and k not in seen and ku not in seen and a.get("u"):
            seen.add(k); seen.add(ku); press.append(a)
    press.sort(key=lambda a: a["f"], reverse=True)
    press = press[:6]

    data = {"asOf": TODAY, "chars": new_chars, "tiers": tiers, "codes": codes, "banners": banners, "jc": jc, "news": news, "press": press}
    body = json.dumps({k: v for k, v in data.items() if k != "asOf"}, ensure_ascii=False, sort_keys=True)
    old_body = None
    if os.path.exists(OUT):
        m = re.search(r"/\*DATA\*/(.*)/\*END\*/", open(OUT, encoding="utf-8").read(), re.S)
        if m:
            old = json.loads(m.group(1))
            old_body = json.dumps({k: v for k, v in old.items() if k != "asOf"}, ensure_ascii=False, sort_keys=True)
    if body == old_body:
        print("Sin novedades: datos-auto.js queda igual.")
        return
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("// Archivo generado por el bot (bot/actualizar.py). No editar a mano.\n")
        f.write("window.AUTO=/*DATA*/" + json.dumps(data, ensure_ascii=False) + "/*END*/;\n")
    print(f"Actualizado: {len(new_chars)} personajes nuevos, {len(codes)} códigos, {len(banners)} banners, "
          f"{len(jc)} desafíos, {len(news)} noticias, {len(press)} artículos de prensa.")


def fondos():
    """Copia el catálogo de fondos de pantalla de Outerpedia a fondos-data.js (solo si cambió)."""
    try:
        d = load("data/generated/wallpapers.json")
    except Exception as e:
        print("Fondos: no se pudo leer el catálogo (", e, ")"); return
    c = {k: [[x["f"], x.get("w", 0), x.get("h", 0)] for x in v] for k, v in d.items() if k != "Outerpedia"}
    out = os.path.join(ROOT, "fondos-data.js")
    txt = ("// Generado por el bot (bot/actualizar.py) desde Outerpedia. No editar a mano.\n"
           "window.FONDOS=/*DATA*/" + json.dumps(c, separators=(",", ":")) + "/*END*/;\n")
    if os.path.exists(out) and open(out, encoding="utf-8").read() == txt:
        print("Fondos: sin cambios."); return
    open(out, "w", encoding="utf-8").write(txt)
    print("Fondos: catálogo actualizado,", sum(len(v) for v in c.values()), "imágenes.")


def extra():
    """Datos extra de cada personaje para los filtros (etiqueta de reclutamiento, subclase,
    escalado de daño, regalo y fecha de lanzamiento) → fichas-extra.js."""
    try:
        gen = as_list(load("data/generated/characters.json"))
        cur = load("data/curated/characters.json")
        rel = load("data/generated/character-release.json")
        dsc = load("data/generated/damage-scaling.json")
    except Exception as e:
        print("Extra: no se pudo leer (", e, ")"); return
    order = ["collab", "seasonal", "premium", "free", "festival"]
    out = {}
    for c in gen:
        cid = str(c["id"])
        tags = list(c.get("tags") or []) + list((cur.get(cid) or {}).get("tags") or [])
        tag = next((t for t in order if t in tags), None)
        out[cid] = [tag, c.get("subClass"), (dsc.get(cid) or {}).get("attackStat", "atk"), c.get("gift"), rel.get(cid)]
    path = os.path.join(ROOT, "fichas-extra.js")
    txt = ("// Generado por el bot (bot/actualizar.py) desde Outerpedia. No editar a mano.\n"
           "// [etiqueta, subclase, escalado, regalo, lanzamiento]\n"
           "window.XTRA=" + json.dumps(out, separators=(",", ":"), sort_keys=True) + ";\n")
    if os.path.exists(path) and open(path, encoding="utf-8").read() == txt:
        print("Extra: sin cambios."); return
    open(path, "w", encoding="utf-8").write(txt)
    print("Extra: datos de", len(out), "personajes.")


if __name__ == "__main__":
    main()
    fondos()
    extra()
