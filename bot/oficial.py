#!/usr/bin/env python3
"""Bot de FuegoSur: avisos oficiales de OUTERPLANE → noticias de la página.

Lee la página oficial de avisos (annoucements.outerplane.major7.kr, en inglés):
  avisos, actualizaciones, notas de los desarrolladores, eventos, problemas conocidos y media.
- Pone los avisos de los últimos 60 días (con su texto completo) en datos-auto.js → "news".
- Saca los códigos de cupón que aparezcan en los avisos y los agrega a "codes".
- Si existe la variable GEMINI_API_KEY (secreto de GitHub), escribe un título y un resumen
  en español de cada aviso nuevo en noticias-oficiales.js (la capa gratis de Gemini alcanza de sobra).
Si la página oficial no responde, no toca nada y la página sigue con lo que trajo Outerpedia.

Uso: python bot/oficial.py   (después de bot/actualizar.py)
"""
import json, os, re, sys, subprocess, datetime, html, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

BASE = "https://annoucements.outerplane.major7.kr"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "datos-auto.js")
RES = os.path.join(ROOT, "noticias-oficiales.js")
today = datetime.datetime.now(datetime.timezone.utc).date()
DIAS = 60
UA = {"User-Agent": "Mozilla/5.0 (FuegoSur guide bot; +https://outerplanefuegosur.vercel.app)"}


def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


# ---------- texto ----------
def limpio(h):
    """HTML del aviso → texto plano con saltos de línea (listas con viñetas)."""
    h = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", "", h or "")
    h = re.sub(r"(?is)<del[^>]*>.*?</del>|<s>.*?</s>", "", h)  # lo tachado ya no aplica
    h = re.sub(r"(?i)<li[^>]*>", "\n• ", h)
    h = re.sub(r"(?i)<br\s*/?>|</(p|div|h[1-6]|li|tr|table|ul|ol|figure)>", "\n", h)
    h = re.sub(r"(?i)</t[dh]>", " | ", h)
    t = html.unescape(re.sub(r"<[^>]+>", "", h)).replace("\xa0", " ")
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" *\n *", "\n", t)
    t = re.sub(r"\n+(?=• )", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t).strip()
    t = re.sub(r"^Dear Masters,?\s*", "", t)
    return t


def imagenes(h):
    out = []
    for u in re.findall(r'<img[^>]+src="([^"]+)"', h or ""):
        if u.startswith("/"):
            u = BASE + u
        if u.startswith("http") and not re.search(r"emoji|gravatar|\.svg", u) and u not in out:
            out.append(u)
    return out[:4]


def tipo(titulo, cats):
    c = " ".join(cats).lower() + " " + titulo.lower()
    if "developer" in c or "dev-note" in c or "letter" in c:
        return "dev"
    if "known issue" in c or "known-issue" in c or "[issues]" in c:
        return "known-issue"
    if "event" in c:
        return "event"
    if "update" in c or "maintenance" in c or "patch" in c:
        return "update"
    return "notice"


# ---------- fuentes ----------
def por_api():
    cats = {}
    try:
        for c in json.loads(get(BASE + "/wp-json/wp/v2/categories?per_page=100&_fields=id,slug,name")):
            cats[c["id"]] = (c.get("slug") or "") + " " + html.unescape(c.get("name") or "")
    except Exception:
        pass
    desde = (today - datetime.timedelta(days=DIAS)).isoformat() + "T00:00:00"
    q = urllib.parse.urlencode({"per_page": 100, "after": desde, "_fields": "date_gmt,date,link,title,content,categories"})
    posts = []
    for p in json.loads(get(BASE + "/wp-json/wp/v2/posts?" + q)):
        t = html.unescape(re.sub(r"<[^>]+>", "", p["title"]["rendered"])).strip()
        c = p["content"]["rendered"]
        posts.append({"f": (p.get("date_gmt") or p["date"])[:10], "t": t, "u": p["link"], "h": c,
                      "cats": [cats.get(i, "") for i in p.get("categories", [])]})
    return posts


def por_rss():
    NS = {"content": "http://purl.org/rss/1.0/modules/content/"}
    root = ET.fromstring(get(BASE + "/feed/"))
    posts = []
    for it in root.iter("item"):
        f = parsedate_to_datetime(it.findtext("pubDate")).date().isoformat()
        h = it.findtext("content:encoded", namespaces=NS) or it.findtext("description") or ""
        posts.append({"f": f, "t": html.unescape(it.findtext("title") or "").strip(), "u": it.findtext("link"),
                      "h": h, "cats": [c.text or "" for c in it.findall("category")]})
    return posts


OTRO_IDIOMA = re.compile(r"[\u3040-\u30ff\uac00-\ud7af\u4e00-\u9fff]")  # la página mezcla inglés, coreano y japonés


def oficiales():
    for nombre, fn in (("API", por_api), ("RSS", por_rss)):
        try:
            p = [x for x in fn() if not OTRO_IDIOMA.search(x["t"])]
            if p:
                print(f"Oficial: {len(p)} avisos leídos por {nombre}.")
                return p
        except Exception as e:
            print(f"Oficial: {nombre} no respondió ({e}).")
    return []


# ---------- códigos ----------
MESES = {m: i for i, m in enumerate(["january", "february", "march", "april", "may", "june", "july", "august",
                                      "september", "october", "november", "december"], 1)}


def codigos(posts):
    out = []
    for p in posts:
        t = limpio(p["h"])
        for m in re.finditer(r"(?i)(?:coupon\s*)?code\s*[:：—–-]\s*\**\s*([A-Z0-9]{6,24})\b", t):
            code = m.group(1)
            if code != code.upper() or not re.search(r"[A-Z]", code):
                continue
            ctx = t[max(0, m.start() - 300): m.end() + 400]
            fin = None
            d = re.search(r"(?i)(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2}),?\s+(\d{4})", ctx)
            if d:
                fin = datetime.date(int(d.group(3)), MESES[d.group(1).lower()], int(d.group(2))).isoformat()
            else:
                d = re.search(r"(\d{4})[./-](\d{1,2})[./-](\d{1,2})", ctx)
                if d:
                    fin = datetime.date(int(d.group(1)), int(d.group(2)), int(d.group(3))).isoformat()
            if not fin or fin < today.isoformat():
                continue
            rec = []
            for q, item in re.findall(r"(?i)([\d,\.]+)\s*(Ether|Transistones?|Gold|Stamina|Special Recruitment Tickets?)", ctx):
                es = {"ether": "Éter", "gold": "Oro", "stamina": "Estamina"}.get(item.lower(), "Transistone" if item.lower().startswith("transistone") else "boletos de reclutamiento especial")
                s = f"{q.replace(',', '.')} {es}"
                if s not in rec:
                    rec.append(s)
            out.append([code, " + ".join(rec[:3]) or "Recompensa (ver aviso)", fin])
    return out


# ---------- resúmenes en español (Gemini gratis) ----------
def leer_resumenes():
    if not os.path.exists(RES):
        return {}, ""
    s = open(RES, encoding="utf-8").read()
    m = re.search(r"window\.RESUMENES\s*=\s*(\{.*\})\s*;", s, re.S)
    try:
        return json.loads(re.sub(r",\s*\}\s*$", "}", m.group(1))), s
    except Exception:
        return {}, s


def resumir(p):
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        return None
    texto = limpio(p["h"])[:9000]
    prompt = ("Eres editor de la guía en español del gremio FuegoSur del juego OUTERPLANE. Resume este aviso oficial "
              "en español de Chile neutro, claro, para jugadores. Mantén EXACTOS los números, fechas, horas (convierte UTC a "
              "hora de Chile, UTC-3, entre paréntesis), códigos y recompensas. Usa los nombres del juego: Éter, Transistone, "
              "Grieta del Caos (Chaos Rift), Historia de Origen (Origin Story), Muy difícil (Very Hard), Singularidad Dimensional, "
              "Arena en tiempo real. Responde SOLO un JSON: {\"titulo\": \"máx 70 caracteres\", \"resumen\": \"máx 600 caracteres\"}."
              f"\n\nTÍTULO: {p['t']}\nFECHA: {p['f']}\n\n{texto}")
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 2048, "responseMimeType": "application/json"}}
    for modelo in ("gemini-flash-latest", "gemini-flash-lite-latest"):
        try:
            req = urllib.request.Request(
                f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent",
                data=json.dumps(body).encode(), headers={"content-type": "application/json", "x-goog-api-key": key})
            with urllib.request.urlopen(req, timeout=60) as r:
                j = json.loads(r.read())
            txt = "".join(x.get("text", "") for x in j["candidates"][0]["content"]["parts"] if not x.get("thought"))
            d = json.loads(re.search(r"\{.*\}", txt, re.S).group(0))
            if d.get("titulo") and d.get("resumen"):
                return [d["titulo"].strip(), d["resumen"].strip()]
        except Exception as e:
            print(f"Resumen ({modelo}) falló para «{p['t']}»: {e}")
    return None


def guardar_resumenes(nuevos):
    if not nuevos:
        return
    _, s = leer_resumenes()
    lineas = "".join(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},\n" for k, v in nuevos.items())
    if s and "};" in s:
        i = s.rindex("};")
        antes = s[:i].rstrip()
        if not antes.endswith((",", "{")):
            antes += ","
        s = antes + "\n" + lineas + "};\n"
    else:
        s = "window.RESUMENES = {\n" + lineas + "};\n"
    open(RES, "w", encoding="utf-8").write(s)
    print(f"Resúmenes: {len(nuevos)} avisos nuevos traducidos.")


# ---------- datos-auto.js ----------
def leer(path_or_text, es_texto=False):
    s = path_or_text if es_texto else open(path_or_text, encoding="utf-8").read()
    m = re.search(r"/\*DATA\*/(.*)/\*END\*/", s, re.S)
    return s, json.loads(m.group(1))


def cuerpo(d):
    return json.dumps({k: v for k, v in d.items() if k != "asOf"}, ensure_ascii=False, sort_keys=True)


def main():
    posts = oficiales()
    if not posts:
        print("Oficial: sin datos, se mantiene lo de Outerpedia.")
        return
    lim = (today - datetime.timedelta(days=DIAS)).isoformat()
    posts = sorted([p for p in posts if p["f"] >= lim], key=lambda p: p["f"], reverse=True)[:30]

    s, d = leer(OUT)
    of = []
    for p in posts:
        t = limpio(p["h"])
        corto = re.sub(r"\s+", " ", t)
        n = {"f": p["f"], "t": re.sub(r"\s+", " ", p["t"]), "k": tipo(p["t"], p["cats"]), "u": p["u"],
             "d": (corto[:260] + "…") if len(corto) > 260 else corto, "c": t[:6000], "i": imagenes(p["h"])}
        of.append(n)
    vistos = {n["t"] for n in of}
    resto = [n for n in d.get("news", []) if n.get("k") == "video" or (n["t"] not in vistos and n["f"] < (of[-1]["f"] if of else "9"))]
    d["news"] = of + resto

    cods = d.get("codes", [])
    for c in codigos(posts):
        if not any(x[0] == c[0] for x in cods):
            cods.append(c)
            print("Código nuevo:", c)
    d["codes"] = cods

    # resúmenes en español de lo que aún no tenga
    R, _ = leer_resumenes()
    nuevos = {}
    for p in posts[:12]:
        t = re.sub(r"\s+", " ", p["t"])
        if t not in R and len(nuevos) < 8:
            r = resumir(p)
            if r:
                nuevos[t] = r
    guardar_resumenes(nuevos)

    # si solo cambiaría la fecha, se deja el archivo como está en git (así no hay commits vacíos)
    try:
        head = subprocess.run(["git", "show", "HEAD:datos-auto.js"], cwd=ROOT, capture_output=True, text=True).stdout
        _, dh = leer(head, True)
        if cuerpo(dh) == cuerpo(d):
            open(OUT, "w", encoding="utf-8").write(head)
            print("Oficial: avisos sin cambios.")
            return
    except Exception:
        pass
    d["asOf"] = today.isoformat()
    nuevo = s[:s.index("/*DATA*/") + 8] + json.dumps(d, ensure_ascii=False) + s[s.index("/*END*/"):]
    open(OUT, "w", encoding="utf-8").write(nuevo)
    print(f"Oficial: {len(of)} avisos oficiales en la página.")


if __name__ == "__main__":
    main()
