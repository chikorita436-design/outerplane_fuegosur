#!/usr/bin/env python3
"""Bot de FuegoSur: catálogo de equipo (armas, accesorios, talismanes, sets y exclusivos).

Lee los datos del juego que publica Outerpedia (github.com/Sevih/outerpedia, licencia MIT, © 2026 Sevih)
y escribe equipo-data.json en español.

Uso: python bot/equipo.py /ruta/a/outerpedia
"""
import json, os, re, sys

OP = sys.argv[1] if len(sys.argv) > 1 else "/tmp/outerpedia"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EQ = os.path.join(OP, "data", "generated", "equipment")
GEN = os.path.join(OP, "data", "generated")


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def es(o):
    if isinstance(o, dict):
        return o.get("es") or o.get("en") or ""
    return o or ""


GL = load(os.path.join(GEN, "glossaries.json"))
SN = {k: es(v) for k, v in GL.get("statNames", {}).items()}
SN.update({"critical_rate": "Tasa CRIT", "critical_dmg": "Daño CRIT", "buff_chance": "Efectividad", "buff_resist": "RES",
           "pierce_power_rate": "Penetración", "damage_boost": "Daño +", "dmg_reduce": "Daño recibido −",
           "enemy_critical_dmg_reduce": "Red. daño CRIT recibido", "hit_bp": "AP al recibir golpe", "kill_bp": "AP al derrotar",
           "speed": "VEL", "hp": "Vida", "atk": "Ataque", "def": "Defensa"})
CL = {k: es(v) for k, v in GL.get("classes", {}).items()}
POOLS = load(os.path.join(EQ, "pools.json"))
PAS = load(os.path.join(EQ, "passives.json"))
SRC = load(os.path.join(EQ, "sources.json"))
BOS = load(os.path.join(EQ, "bosses.json"))
FAM = load(os.path.join(EQ, "families.json"))
SHOPS = {"event_shop": "Tienda de evento", "survey": "Tienda de encuestas"}


def clean(t):
    t = (t or "").replace("\\n", "\n")
    t = re.sub(r"<color=[^>]*>(.*?)</color>", r"\1", t, flags=re.S)
    return re.sub(r"</?[a-z][^>]*>", "", t).strip()


def stat_label(p):
    n = SN.get(p["stat"], p["stat"])
    return n + (" %" if p.get("mode") == "rate" and not n.endswith("%") else "")


def mains(ids):
    out = []
    for i in ids or []:
        for p in POOLS.get(str(i), []):
            l = stat_label(p)
            if l not in out:
                out.append(l)
    return out


def pasiva(lst):
    out = []
    for p in lst or []:
        d = PAS.get(str(p.get("id")))
        if not d:
            continue
        desc = clean(es(d.get("desc")))
        for key, pat in (("value", r"\[-?[Vv]alue\]"), ("rate", r"\[(?:Rate|RATE)\]"), ("turn", r"\[(?:Turn|turno|tour)\]")):
            vals = [v.get(key) for v in d.get("values") or [] if v.get(key)]
            if vals:
                rango = vals[0] if len(vals) == 1 or vals[0] == vals[-1] else f"{vals[0]} → {vals[-1]}"
                desc = re.sub(pat, str(rango), desc)
        out.append({"n": es(d.get("name")), "d": desc, "lv": p.get("level"), "add": p.get("isAdd")})
    return out


def fuentes(iid):
    s = SRC.get(str(iid)) or {}
    out = []
    for b in s.get("bosses") or []:
        bb = BOS.get(str(b))
        if bb:
            out.append({"t": "jefe", "n": es(bb.get("name")), "el": bb.get("element"), "i": bb.get("icon"), "m": es(bb.get("source"))})
    for sh in s.get("shops") or []:
        out.append({"t": "tienda", "n": SHOPS.get(sh, sh)})
    return out


def familia(kind, items):
    out = []
    for f in FAM.get(kind, []):
        top = items.get(str(f["topId"]))
        if not top:
            continue
        src = []
        for i in f["ids"]:
            for x in fuentes(i):
                if x not in src:
                    src.append(x)
        cls = top.get("classLimit") or (f.get("classLimits") or [None])[0]
        out.append({
            "id": f["topId"], "n": es(top.get("name")), "icon": top.get("icon"), "g": top.get("grade"), "st": top.get("star"),
            "cl": cls, "cln": CL.get(cls, "") if cls else "", "main": mains(top.get("main")),
            "p": pasiva(top.get("passives")), "src": src, "craft": bool(top.get("craftable")),
            "alias": [es(items[str(i)].get("name")) for i in f["ids"] if str(i) in items and es(items[str(i)].get("name")) != es(top.get("name"))][:3],
        })
    return out


def main():
    W = load(os.path.join(EQ, "weapon.json"))
    A = load(os.path.join(EQ, "accessory.json"))
    T = load(os.path.join(EQ, "talisman.json"))
    S = load(os.path.join(EQ, "sets.json"))
    E = load(os.path.join(EQ, "ee.json"))
    sets = []
    for k, s in S.items():
        tiers = s.get("tiers") or []
        def fx(t, n):
            x = (t or {}).get(n)
            if not x:
                return ""
            if x.get("stat"):
                return f"{SN.get(x['stat'], x['stat'])} +{x.get('value')}"
            return clean(es(x.get("desc") or x.get("text") or "")) or ""
        sets.append({"id": k, "n": es(s.get("name")), "icon": s.get("icon"),
                     "p2": [fx(tiers[0], "2p"), fx(tiers[-1], "2p")] if tiers else [],
                     "p4": [fx(tiers[0], "4p"), fx(tiers[-1], "4p")] if tiers else []})
    ee = []
    for cid, e in E.items():
        ee.append({"id": cid, "n": es(e.get("name")), "icon": e.get("icon"), "c": e.get("character"), "p": pasiva(e.get("passives"))})
    tal = []
    for k, t in T.items():
        if (t.get("star") or 0) < 4 and t.get("grade") != "unique":
            continue
        tal.append({"id": k, "n": es(t.get("name")), "icon": t.get("icon"), "g": t.get("grade"), "st": t.get("star"), "p": pasiva(t.get("passives")), "src": fuentes(k)})
    seen, tal2 = set(), []
    for t in sorted(tal, key=lambda x: -(x["st"] or 0)):
        if t["n"] not in seen:
            seen.add(t["n"])
            tal2.append(t)
    data = {"armas": familia("weapon", W), "acc": familia("accessory", A), "tal": tal2, "sets": sets, "ee": ee}
    p = os.path.join(ROOT, "equipo-data.json")
    nuevo = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    viejo = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    if nuevo != viejo:
        open(p, "w", encoding="utf-8").write(nuevo)
    print(f"Equipo: {len(data['armas'])} armas, {len(data['acc'])} accesorios, {len(tal2)} talismanes, {len(sets)} sets, {len(ee)} exclusivos.")


if __name__ == "__main__":
    main()
