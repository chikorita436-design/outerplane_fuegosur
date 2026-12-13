#!/usr/bin/env python3
"""Genera ia-contexto.txt: el resumen de datos del juego que usa el asistente con IA
(api/chat.js). Se arma con lo mismo que muestra la página: personajes, tiers, builds,
eventos, banners, códigos, jefes y tiendas. Lo corre el bot junto con actualizar.py."""
import json, os, re, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def js_value(src, name):
    i = src.find(name + "=")
    if i < 0:
        return None
    v, _ = json.JSONDecoder().raw_decode(src[i + len(name) + 1:])
    return v


def main():
    app = open(os.path.join(ROOT, "app.js"), encoding="utf-8").read()
    i = app.find("var CHARS=[")
    chars, _ = json.JSONDecoder().raw_decode(re.sub(r'"data:image[^"]*"', '""', app[i + 10:]))
    events = js_value(app, "EVENTS") or []
    codes = js_value(app, "CODES") or []
    boss = js_value(app, "BOSS") or {}
    shops = (js_value(app, "SHOPS") or {}).get("shops", [])
    ban = js_value(app, "BAN") or []
    auto = {}
    ap = os.path.join(ROOT, "datos-auto.js")
    if os.path.exists(ap):
        t = open(ap, encoding="utf-8").read()
        if "/*DATA*/" in t:
            auto = json.loads(t.split("/*DATA*/")[1].split("/*END*/")[0])
    rich = json.load(open(os.path.join(ROOT, "personajes.json"), encoding="utf-8"))
    items, builds = rich.get("items", {}), rich.get("b", {})

    # personajes nuevos del bot que aún no están en app.js
    known = {c["id"] for c in chars}
    for c in auto.get("chars", []):
        if c["id"] not in known:
            chars.append(c)
    tiers = auto.get("tiers", {})
    for c in chars:
        if c["id"] in tiers:
            c["rk"], c["rp"] = tiers[c["id"]]

    def it(k):
        x = items.get(k) or {}
        n = x.get("n") or k.split("|")[0]
        ms = k.split("|")[1] if "|" in k else ""
        return n + (" (" + ms + ")" if ms else "")

    out = []
    out.append("DATOS DEL JUEGO OUTERPLANE (guía del gremio FuegoSur, actualizado " + datetime.date.today().isoformat() + ")")
    out.append("Tiers: S es lo mejor, luego A, B, C, D, E. rk = tier PvE, rp = tier PvP.")
    out.append("\n## PERSONAJES (nombre [id] | elemento | clase | estrellas | cadena | rol | tier PvE/PvP | builds)")
    for c in sorted(chars, key=lambda x: (x.get("full") or x.get("n"))):
        bl = builds.get(c["id"]) or []
        bs = []
        for b in bl[:2]:
            sets = " + ".join(str(se.get("n")) + "×" + str(p.get("c")) for p in (b.get("s") or [[]])[0] for se in b.get("se", []) if se.get("id") == p.get("id"))
            bs.append(f'{b.get("n")}: arma {", ".join(it(w) for w in b.get("w", [])[:2])}; accesorio {", ".join(it(a) for a in b.get("a", [])[:2])}; set {sets or "-"}; subs {b.get("sx") or "-"}')
        out.append(" | ".join([
            (c.get("full") or c.get("n")) + " [" + str(c["id"]) + "]", c.get("e", ""), c.get("c", ""), str(c.get("r", "")) + "★",
            c.get("ch", "") or "", c.get("ro", "") or "", f'PvE {c.get("rk") or "-"} / PvP {c.get("rp") or "-"}',
            (" || ".join(bs)) if bs else "sin build en la guía"]))

    out.append("\n## EVENTOS ACTIVOS (nombre | detalle | termina)")
    for e in events:
        out.append(f"{e[0]} | {e[1]} | {e[2][:10]}")
    out.append("\n## BANNERS")
    for b in (auto.get("banners") or ban):
        out.append(f'{b.get("name")} | hasta {str(b.get("end"))[:10]}')
    out.append("\n## DESAFÍO CONJUNTO")
    for j in auto.get("jc", []):
        out.append(f'{j.get("n")} | {str(j.get("start"))[:10]} a {str(j.get("end"))[:10]} | bono: {", ".join(j.get("bonus") or [])}')
    out.append("\n## CÓDIGOS ACTIVOS (se canjean en Ajustes > Cupón)")
    for c in (auto.get("codes") or codes):
        out.append(" | ".join(str(x) for x in c))
    out.append("\n## JEFES (equipos sugeridos; cada puesto lista alternativas separadas por /)")
    for k, lab in (("raid", "Raid de gremio"), ("wb", "Jefe mundial")):
        for b in boss.get(k, []):
            out.append(f'{lab}: {b.get("n")}')
            for p in b.get("parts", []):
                for t in (p.get("teams") or [])[:2]:
                    out.append(f'  {p.get("t")} [{t.get("t")}]: ' + " + ".join("/".join(s[:3]) for s in t.get("s", [])))
    out.append("\n## TIENDAS (prioridad S/A = comprar primero)")
    for s in shops:
        top = [e["n"] for e in s.get("e", []) if e.get("pr") in ("S", "A")]
        out.append(f'{s.get("k")} ({s.get("cur")}): ' + ", ".join(top[:10]))
    out.append("\n## NOTICIAS RECIENTES")
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from oficial import leer_resumenes
        RS = leer_resumenes()[0]
    except Exception:
        RS = {}
    for n in [x for x in (auto.get("news") or []) if x.get("k") != "video"][:12]:
        es = RS.get(n.get("t"))
        if isinstance(es, list):
            out.append(f'{n.get("f")} | {es[0]} | {es[1]}')
        else:
            out.append(f'{n.get("f")} | {n.get("t")} | {(n.get("c") or n.get("d", ""))[:500]}')
    # textos de las secciones de la guía (lo que se lee en cada página)
    import html as _html
    out.append("\n## TEXTOS DE LA GUÍA (lo que dice cada sección de la página)")
    for f, nombre in (("gremio.html", "Gremio y novatos"), ("consejos.html", "Consejos"), ("cada-dia.html", "Cada día"),
                      ("cada-semana.html", "Cada semana"), ("tiendas.html", "Tiendas"), ("eventos.html", "Eventos"),
                      ("codigos.html", "Códigos"), ("armar-equipo.html", "Armar equipo"), ("jefes.html", "Jefes")):
        fp = os.path.join(ROOT, f)
        if not os.path.exists(fp):
            continue
        h = open(fp, encoding="utf-8").read()
        h = re.sub(r"(?is)<(script|style|nav|svg|noscript|dialog)[^>]*>.*?</\1>", " ", h)
        k = h.find("</header>")
        t = _html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", h[k if k > 0 else 0:]))).strip()
        out.append(f"### {nombre} ({f})\n{t[:4500]}")
    txt = "\n".join(out) + "\n"
    path = os.path.join(ROOT, "ia-contexto.txt")
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
    if old.split("\n", 1)[-1] == txt.split("\n", 1)[-1]:
        print("Contexto IA: sin cambios.")
        return
    open(path, "w", encoding="utf-8").write(txt)
    print("Contexto IA:", len(chars), "personajes,", len(txt), "caracteres.")


if __name__ == "__main__":
    main()
