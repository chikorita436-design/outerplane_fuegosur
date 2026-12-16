#!/usr/bin/env python3
"""Bot de FuegoSur: guías de Outerpedia → sección Guías de la página.

Lee el código abierto de Outerpedia (github.com/Sevih/outerpedia, licencia MIT, © 2026 Sevih)
y arma, en español (o inglés si falta), una ficha por guía:
  - título, descripción, fecha, autor
  - el jefe: elemento, clase, estadísticas, inmunidades y habilidades
  - introducción, consejos, personajes recomendados, equipos y videos
Escribe guias/indice.json (la lista) y guias/g/<categoria>--<guia>.json (una por guía).

Uso: python bot/guias.py /ruta/a/outerpedia
"""
import json, os, re, sys, glob

OP = sys.argv[1] if len(sys.argv) > 1 else "/tmp/outerpedia"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "guias")
G = os.path.join(OP, "src", "app", "[lang]", "guides", "_contents")
GEN = os.path.join(OP, "data", "generated")
LANGS = ("en", "jp", "kr", "zh", "fr", "es")

CATS = [
    ("general-guides", "Guías generales", "Lo básico del juego: combate, progreso de personajes, equipo y consejos para empezar.", "CM_EtcMenu_Challenge"),
    ("adventure", "Aventura", "Cómo derrotar a los jefes de la historia: equipos y mecánicas de cada fase.", "CM_EtcMenu_Adventure"),
    ("chaos-rift", "Grieta del Caos", "Grieta del Caos y Profundidades: jefes, efectos, condiciones de equipo y recompensas.", "CM_Adventure_Chaos_Lift"),
    ("guild-raid", "Incursión de gremio", "Jefes de la incursión: mecánicas, equipos y cómo sacar más puntaje.", "CM_Lobby_Sub_Guild"),
    ("world-boss", "Jefe del Mundo", "Jefe del Mundo en Liga Extrema: equipos, rotaciones y cómo llegar a SSS.", "CM_Adventure_WorldBoss"),
    ("dimensional-singularity", "Singularidad dimensional", "Jefes diarios de Singularidad: mecánicas, puntaje y equipo de Ascensión.", "CM_Gate_Icon_Monad"),
    ("joint-challenge", "Desafío conjunto", "Mejores equipos, cuándo usar cada habilidad y sinergias para quedar arriba.", "CM_Adventure_Cooperation"),
    ("special-request", "Encargo especial", "Estudio e Identificación Ecológica: mecánicas, sinergias y tácticas por nivel.", "TI_Item_Craft_Material_10"),
    ("irregular-extermination", "Exterminio irregular", "Proyecto Exterminio Irregular: patrones de los jefes y equipos por etapa.", "CM_Irregular_Annihilate"),
    ("skyward-tower", "Torre Skyward", "Torre Celestial y Torres Elementales: equipos, pisos y consejos.", "T_Tower_Bg"),
    ("adventure-license", "Licencia de aventura", "Pruebas de la Licencia de aventura: jefes y cómo pasarlas.", "CM_Adventure_License"),
    ("monad-gate", "Puerta Monad", "Rutas de la Puerta Monad por profundidad.", "CM_Adventure_MonadGate"),
    ("other", "Otras guías", "Noticias y contenido que no entra en las otras categorías.", "CM_EtcMenu_Side_Story"),
]


def load(p):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


GL = load(os.path.join(GEN, "glossaries.json")) or {}
MON = load(os.path.join(GEN, "monsters.json")) or {}
MSK = load(os.path.join(GEN, "monster-skills.json")) or {}
CH = load(os.path.join(GEN, "characters.json")) or {}

# nombre en inglés → id de personaje (para equipos y recomendados)
NAME2ID = {}
for cid, c in (CH.items() if isinstance(CH, dict) else []):
    n = c.get("name") if isinstance(c, dict) else None
    if isinstance(n, dict) and n.get("en"):
        NAME2ID[n["en"].lower()] = cid
        if n.get("es"):
            NAME2ID.setdefault(n["es"].lower(), cid)


# nombres completos de la página ("Demiurge Luna [2000119] | …") desde ia-contexto.txt
try:
    for ln in open(os.path.join(ROOT, "ia-contexto.txt"), encoding="utf-8"):
        m = re.match(r"^(.+?) \[(\d{7})\] \|", ln)
        if m:
            NAME2ID[m.group(1).strip().lower()] = m.group(2)
            FULL = globals().setdefault("FULL", {})
            FULL[m.group(2)] = m.group(1).strip()
except Exception:
    pass
FULL = globals().get("FULL", {})
ALIAS = {"poolside trickster regina": "S.Regina", "holy night's blessing dianne": "H.Dianne",
         "kitsune of eternity tamamo-no-mae": "E.Tamamo", "summer knight's dream ember": "S.Ember"}
for largo, corto in ALIAS.items():
    if corto.lower() in NAME2ID:
        NAME2ID[largo] = NAME2ID[corto.lower()]


def is_i18n(o):
    return isinstance(o, dict) and o and set(o) <= set(LANGS) and all(isinstance(v, str) for v in o.values())


def es(o):
    if isinstance(o, str):
        return o
    if is_i18n(o):
        return o.get("es") or o.get("en") or next(iter(o.values()))
    return ""


CORTO = {"Cong": "Congelación", "Quem": "Quemadura", "Enven": "Veneno", "Electr": "Electrocución", "Mald": "Maldición",
         "Mald. dorada": "Maldición dorada", "Eternal Sangrado": "Sangrado eterno", "Aturdido": "Aturdimiento",
         "Silenciado": "Silencio", "Provocado": "Provocación", "Petrificado": "Petrificación", "Sangrado": "Sangrado"}


def eff_name(key):
    """{D/BT_DOT_BURN} → 'Quemadura' usando el glosario de efectos."""
    eid = None
    for kind in ("debuff", "buff"):
        eid = (GL.get("effectByKey", {}).get(kind) or {}).get(key) or eid
    e = (GL.get("effects") or {}).get(str(eid)) if eid else None
    if not e:
        e = (GL.get("effects") or {}).get(key)
    if e:
        n = es(e.get("name")).strip()
        return CORTO.get(n, CORTO.get(n.rstrip("."), n))
    EXTRA = {"BT_WG_REVERSE_HEAL": "daño a la barra de debilidad", "BT_WG_DMG": "daño a la barra de debilidad",
             "BT_REMOVE_BUFF": "Quitar buff", "BT_STEAL_BUFF": "Robar buff", "BT_SEALED": "Sin buffs"}
    if key in EXTRA:
        return EXTRA[key]
    return key.replace("BT_", "").replace("_", " ").capitalize()


STATS = GL.get("statNames", {})


def stat_name(s):
    k = s.lower().replace("st_", "")
    for cand in (k, k.replace("_rate", ""), k.replace("pierce_power", "pen")):
        if cand in STATS:
            return es(STATS[cand])
    return s


def char_name(n):
    cid = NAME2ID.get(n.lower())
    if cid and cid in FULL:
        return FULL[cid]
    return n


def tags(t):
    """Convierte las marcas del texto de Outerpedia a texto + marcas simples de la página.
    [[E:fire]] [[C:defender]] [[P:id|nombre]] se pintan como chips en el navegador."""
    if not t:
        return ""
    t = t.replace("\\n", "\n")
    t = re.sub(r"<color=[^>]*>(.*?)</color>", r"**\1**", t, flags=re.S)
    t = re.sub(r"</?[a-z][^>]*>", "", t)

    def rep(m):
        k, v = m.group(1), m.group(2)
        label = v.split("|")[-1] if k == "L" else v.split("|")[0]
        if k == "E":
            el = v.lower()
            return f"[[E:{el}|{es(GL.get('elements', {}).get(el)) or v}]]"
        if k == "C":
            cl = v.lower()
            return f"[[C:{cl}|{es(GL.get('classes', {}).get(cl)) or v}]]"
        if k in ("D", "B"):
            return f"[[{'D' if k == 'D' else 'B'}:{eff_name(v)}]]"
        if k == "S":
            return f"**{stat_name(v)}**"
        if k == "P":
            cid = NAME2ID.get(v.lower())
            return f"[[P:{cid}|{char_name(v)}]]" if cid else f"**{v}**"
        if k in ("SK", "EE"):
            who, _, what = v.partition("|")
            return f"**{char_name(who)}{(' ' + what) if what else ''}**"
        if k == "L":
            return f"**{v.split('|')[0]}**"
        if k.startswith("I") or k in ("AS", "U", "V", "SKB"):
            return f"**{label}**"
        return label
    t = re.sub(r"\{([A-Z]+(?:-[A-Z])?)/([^{}]+)\}", rep, t)
    return t.strip()


def chars(lst):
    out = []
    for n in lst or []:
        if isinstance(n, str):
            cid = NAME2ID.get(n.lower())
            out.append({"id": cid, "n": char_name(n)} if cid else {"n": n})
    return out


def boss(bid):
    m = MON.get(str(bid))
    if not m:
        return None
    st = m.get("stats") or {}
    pick = {k: (v.get("max") if isinstance(v, dict) else v) for k, v in st.items()}
    sk = []
    for s in m.get("skills") or []:
        d = MSK.get(str(s))
        if d and es(d.get("name")):
            sk.append({"n": es(d.get("name")), "t": d.get("type"), "d": tags(es(d.get("desc")))[:1500]})
    inm = [eff_name(x) for x in (m.get("buffImmune") or [])]
    inm += [f"Bajar {stat_name(x)}" for x in (m.get("statBuffImmune") or [])]
    seen, inm2 = set(), []
    for x in inm:
        if x not in seen:
            seen.add(x)
            inm2.append(x)
    rage = m.get("rage") or {}
    return {
        "id": str(bid), "n": es(m.get("name")), "icon": m.get("icon"), "el": m.get("element"), "cl": m.get("class"),
        "stats": pick, "inm": inm2, "sk": sk,
        "rage": [s.get("value") for s in rage.get("steps") or []] if rage.get("trigger") == "turn_count" else None,
    }


def find_bosses(o, acc):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in ("bossId", "boss", "monsterId", "bossIds", "bosses") and isinstance(v, (str, int, list)):
                for x in (v if isinstance(v, list) else [v]):
                    if isinstance(x, (str, int)) and str(x) in MON:
                        acc.append(str(x))
            else:
                find_bosses(v, acc)
    elif isinstance(o, list):
        for v in o:
            find_bosses(v, acc)


def recs(o):
    """recommended.json: lista de {characters, reason} o {sections:[{title, groups}]}."""
    out = []
    if isinstance(o, dict) and "sections" in o:
        for s in o["sections"]:
            out.append({"t": es(s.get("title")), "g": [{"c": chars(g.get("characters")), "r": tags(es(g.get("reason")))} for g in s.get("groups") or []]})
    elif isinstance(o, list):
        out.append({"t": "", "g": [{"c": chars(g.get("characters")), "r": tags(es(g.get("reason")))} for g in o if isinstance(g, dict)]})
    return [s for s in out if s["g"]]


def teams(o):
    out = []
    if isinstance(o, dict) and "buckets" in o:
        for b in o["buckets"]:
            st = b.get("stages")
            lbl = f"Niveles {st[0]}–{st[1]}" if isinstance(st, list) and len(st) == 2 else es(b.get("title")) or ""
            out.append({"t": lbl, "s": [chars(sl) for sl in b.get("slots") or []]})
    elif isinstance(o, dict) and "teams" in o:
        for tm in o["teams"]:
            out.append({"t": es(tm.get("title") or tm.get("name")), "s": [chars(sl if isinstance(sl, list) else [sl]) for sl in tm.get("slots") or tm.get("characters") or []], "n": tags(es(tm.get("note")))})
    elif isinstance(o, list):
        for tm in o:
            if isinstance(tm, dict):
                sl = tm.get("slots") or tm.get("characters") or []
                out.append({"t": es(tm.get("title") or tm.get("name") or tm.get("label")), "s": [chars(x if isinstance(x, list) else [x]) for x in sl], "n": tags(es(tm.get("note")))})
    return [t for t in out if t["s"]]


def tipslist(o):
    if isinstance(o, dict):
        o = o.get("tactical") or o.get("tips") or []
    return [tags(es(x)) for x in o or [] if es(x)]


def videos(o):
    if isinstance(o, dict):
        o = o.get("videos") or []
    return [{"id": v.get("id"), "t": v.get("title") or "", "a": v.get("label") or v.get("author") or ""} for v in o or [] if isinstance(v, dict) and v.get("platform") == "youtube" and v.get("id")]


SKIP = {"meta.json", "recommended.json", "teams.json", "tips.json", "videos.json", "config.json"}


def textos(o, out, path=""):
    """Junta el resto de textos (intro, notas, fases…) en orden."""
    if is_i18n(o):
        t = tags(es(o))
        if t and len(t) > 2:
            out.append({"k": path, "x": t})
    elif isinstance(o, dict):
        for k, v in o.items():
            if k in ("characters", "slots", "videos", "icon", "image", "id"):
                continue
            textos(v, out, k if not path else path)
    elif isinstance(o, list):
        for v in o:
            textos(v, out, path)


def bloque(dirp):
    """Lee los JSON de una carpeta (guía o versión) y arma su contenido."""
    b = {"rec": [], "teams": [], "tips": [], "vid": [], "txt": []}
    for f in sorted(glob.glob(os.path.join(glob.escape(dirp), "*.json"))):
        name = os.path.basename(f)
        d = load(f)
        if d is None or name == "meta.json":
            continue
        if name == "recommended.json":
            b["rec"] += recs(d)
        elif name == "teams.json":
            b["teams"] += teams(d)
        elif name == "tips.json":
            b["tips"] += tipslist(d)
        elif name == "videos.json":
            b["vid"] += videos(d)
        elif name == "config.json":
            b["vid"] += videos(d)
        else:
            if isinstance(d, dict):
                if "recommended" in d:
                    b["rec"] += recs(d.pop("recommended"))
                if "teams" in d:
                    b["teams"] += teams(d.pop("teams"))
                if "tips" in d or "tactical" in d:
                    b["tips"] += tipslist(d.pop("tips", None) or d.pop("tactical", None))
                if "videos" in d:
                    b["vid"] += videos(d.pop("videos"))
            textos(d, b["txt"])
    return b


def main():
    if not os.path.isdir(G):
        print("Guías: no encuentro Outerpedia en", OP)
        return
    os.makedirs(os.path.join(OUT, "g"), exist_ok=True)
    indice = {"cats": [], "guias": []}
    vivos = set()
    for cat, nombre, desc, icon in CATS:
        cdir = os.path.join(G, cat)
        if not os.path.isdir(cdir):
            continue
        n = 0
        for gdir in sorted(glob.glob(os.path.join(glob.escape(cdir), "*/"))):
            slug = os.path.basename(gdir.rstrip("/"))
            meta = load(os.path.join(gdir, "meta.json")) or {}
            if not meta.get("title"):
                continue
            b = bloque(gdir)
            vers = []
            for vdir in sorted(glob.glob(os.path.join(glob.escape(gdir), "versions", "*/")), reverse=True):
                vb = bloque(vdir)
                vb["v"] = os.path.basename(vdir.rstrip("/"))
                vers.append(vb)
            ids = []
            if meta.get("bossId"):
                ids.append(str(meta["bossId"]))
            for f in glob.glob(os.path.join(glob.escape(gdir), "**", "*.json"), recursive=True):
                find_bosses(load(f), ids)
            bos = []
            for i in dict.fromkeys(ids):
                x = boss(i)
                if x:
                    bos.append(x)
                if len(bos) >= 6:
                    break
            tiene = any(b[k] for k in ("rec", "teams", "tips", "vid", "txt")) or vers or bos
            if not tiene:
                continue
            gid = f"{cat}--{slug}"
            g = {"id": gid, "cat": cat, "slug": slug, "t": es(meta.get("title")), "d": tags(es(meta.get("description"))),
                 "icon": meta.get("icon"), "up": meta.get("updated"), "a": meta.get("author"),
                 "boss": bos, "ver": vers, **b}
            with open(os.path.join(OUT, "g", gid + ".json"), "w", encoding="utf-8") as fh:
                json.dump(g, fh, ensure_ascii=False, separators=(",", ":"))
            vivos.add(gid + ".json")
            indice["guias"].append({"id": gid, "cat": cat, "t": g["t"], "d": g["d"][:220], "icon": g["icon"], "up": g["up"],
                                    "o": meta.get("order", 99), "el": bos[0]["el"] if bos else None,
                                    "bi": bos[0]["icon"] if bos else None})
            n += 1
        if n:
            indice["cats"].append({"id": cat, "n": nombre, "d": desc, "icon": icon, "c": n})
    for f in os.listdir(os.path.join(OUT, "g")):
        if f not in vivos:
            os.remove(os.path.join(OUT, "g", f))
    with open(os.path.join(OUT, "indice.json"), "w", encoding="utf-8") as fh:
        json.dump(indice, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"Guías: {len(indice['guias'])} guías en {len(indice['cats'])} categorías.")


if __name__ == "__main__":
    main()
