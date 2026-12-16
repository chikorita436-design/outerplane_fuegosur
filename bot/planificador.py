#!/usr/bin/env python3
"""Bot de FuegoSur: datos del planificador de equipos.

Para cada personaje junta qué efectos da (buffs al equipo, debuffs al enemigo, ráfaga, cadena y ataque doble)
leyendo los datos del juego que publica Outerpedia (github.com/Sevih/outerpedia, licencia MIT, © 2026 Sevih).
Escribe planificador-data.json.

Uso: python bot/planificador.py /ruta/a/outerpedia
"""
import json, os, sys

OP = sys.argv[1] if len(sys.argv) > 1 else "/tmp/outerpedia"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEN = os.path.join(OP, "data", "generated")


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def es(o):
    return (o.get("es") or o.get("en") or "") if isinstance(o, dict) else (o or "")


GL = load(os.path.join(GEN, "glossaries.json"))
S = load(os.path.join(GEN, "skills.json"))
C = load(os.path.join(GEN, "characters.json"))
EE = load(os.path.join(GEN, "equipment", "ee.json"))
PAS = load(os.path.join(GEN, "equipment", "passives.json"))
EFF = GL.get("effects", {})
BYT, BYL, BYK = GL.get("effectByTooltip", {}), GL.get("effectByLabel", {}), GL.get("effectByKey", {})
FILT = GL.get("effectFilters", {})
HIDDEN = {k for side in FILT.values() if isinstance(side, dict) for k, v in side.items() if isinstance(v, dict) and v.get("category") == "hidden"}

BASE = {"first", "second", "ultimate", "unique_passive", "class_passive", "fusion_passive", "extra"}
GRUPO = {"burst_1": "burst", "burst_2": "burst", "burst_3": "burst", "chain_passive": "chain",
         "backup_aerial": "dual", "backup_ground": "dual"}

USED = {}


def ref(e):
    """Efecto crudo → (clave, nombre, icono, es_debuff) o None."""
    eid = None
    if e.get("tooltip"):
        eid = BYT.get(str(e["tooltip"]))
    if not eid and e.get("label"):
        eid = BYL.get(e["label"])
    if not eid:
        cat = "debuff" if e.get("category") in ("debuff", "cc") else "buff"
        k = e.get("type", "")
        if e.get("stat"):
            k2 = f"{k}|ST_{e['stat'].upper()}"
            eid = (BYK.get(cat) or {}).get(k2)
        eid = eid or (BYK.get(cat) or {}).get(k)
        if eid and len(str(eid)) >= 7:
            return None  # efecto único de otro personaje mal asociado por tipo genérico
    if not eid:
        return None
    if e.get("type") in HIDDEN:
        return None
    d = EFF.get(str(eid))
    if not d:
        return None
    n = es(d.get("name")).strip()
    if not n or n.lower() in ("none", "-"):
        return None
    key = str(eid)
    USED[key] = {"n": n, "i": d.get("icon"), "d": es(d.get("desc")).replace("\\n", " ")[:260], "x": bool(d.get("isDebuff"))}
    return key


def side(e):
    t = e.get("target") or ""
    if t == "me":
        return "self"
    if t.startswith("my_team") or t in ("next_chain_striker", "me_n_one", "turn_owner"):
        return "team"
    if t.startswith("enemy"):
        return "enemy"
    return None


def main():
    out = {}
    ee_fx = {}
    for it in EE.values():
        ch = it.get("character")
        for p in it.get("passives") or []:
            ee_fx.setdefault(ch, []).extend((PAS.get(str(p.get("id"))) or {}).get("effects") or [])
    for cid, c in C.items():
        fx = {k: [] for k in ("self", "team", "debuff", "burst", "chain", "dual")}

        def add(bucket, key):
            if key and key not in fx[bucket]:
                fx[bucket].append(key)
        seen = set()
        for sid in c.get("skills") or []:
            s = S.get(str(sid))
            if not s:
                continue
            ty = s.get("type")
            sig = (ty, s.get("subType"))
            if ty in BASE and sig in seen:
                continue  # versión transcendida duplicada: ya contada
            seen.add(sig)
            g = GRUPO.get(ty, "base" if ty in BASE else None)
            if not g:
                continue
            for e in s.get("effects") or []:
                k = ref(e)
                sd = side(e)
                if not k or not sd:
                    continue
                if g == "base":
                    add("debuff" if sd == "enemy" else ("team" if sd == "team" else "self"), k)
                else:
                    if g == "burst" and sd == "self" and USED[k]["x"]:
                        continue
                    add(g, k)
        for e in ee_fx.get(cid, []):
            k, sd = ref(e), side(e)
            if k and sd:
                add("debuff" if sd == "enemy" else ("team" if sd == "team" else "self"), k)
        out[cid] = {"ch": c.get("chainType"), "fx": {k: v for k, v in fx.items() if v}}
    data = {"c": out, "e": USED}
    p = os.path.join(ROOT, "planificador-data.json")
    nuevo = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    if not os.path.exists(p) or open(p, encoding="utf-8").read() != nuevo:
        open(p, "w", encoding="utf-8").write(nuevo)
    print(f"Planificador: {len(out)} personajes, {len(USED)} efectos.")


if __name__ == "__main__":
    main()
