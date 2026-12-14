#!/usr/bin/env python3
"""Revisor de seguridad y orden del front. Úsalo antes de subir cambios:

    python3 tools/revisar.py

No reemplaza una auditoría, pero atrapa los errores más comunes al editar:
código que abre la puerta a XSS, claves o datos sensibles en el front, recursos externos,
y archivos que no están enlazados en el index.html. Termina con error (código 1) si algo falla.
"""
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
errores, avisos = [], []


def leer(ruta):
    return ruta.read_text(encoding="utf-8")


def falla(ruta, n, texto):
    errores.append(f"{ruta.relative_to(RAIZ)}:{n}: {texto}")


def lineas(ruta):
    for n, linea in enumerate(leer(ruta).splitlines(), 1):
        yield n, linea


# --- JavaScript: nada que ejecute texto ni lo convierta en HTML ---
PROHIBIDO_JS = [
    (r"\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML", "usa el() de util.js o textContent: innerHTML abre la puerta a XSS"),
    (r"document\.write", "document.write está prohibido"),
    (r"\beval\s*\(|new\s+Function\s*\(", "eval / new Function están prohibidos"),
    (r"set(Timeout|Interval)\s*\(\s*['\"`]", "setTimeout/setInterval con texto equivale a eval"),
    (r"javascript\s*:", "enlaces javascript: prohibidos"),
    (r"\.srcdoc\b|\.insertAdjacentElement\s*\(\s*['\"]\w+['\"]\s*,\s*document\.createElement\(['\"]script", "no se crean scripts ni iframes desde el código"),
    (r"document\.cookie", "las cookies de sesión las maneja el servidor (HttpOnly): el front nunca las toca"),
]
SECRETOS = [
    (r"(api[_-]?key|secret|passw(or)?d|private[_-]?key|authorization|bearer|client[_-]?secret)\s*[:=]\s*['\"][^'\"]{6,}", "parece una clave o secreto escrito en el código"),
    (r"AKIA[0-9A-Z]{16}|sk_(live|test)_[0-9A-Za-z]+|AIza[0-9A-Za-z_\-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY", "parece una credencial real"),
    (r"\b\d{13,19}\b", "número largo (¿tarjeta?): nunca van datos de pago en el front"),
]
ALMACENAMIENTO = re.compile(r"\b(localStorage|sessionStorage|indexedDB)\b")
HOST_PERMITIDOS = ("http://www.w3.org/2000/svg", "https://wa.me/")

for js in sorted((RAIZ / "js").rglob("*.js")):
    for n, linea in lineas(js):
        codigo = linea.split("//")[0] if not re.search(r"['\"`].*//.*['\"`]", linea) else linea
        for patron, mensaje in PROHIBIDO_JS + SECRETOS:
            if re.search(patron, codigo, re.I if "key" in patron else 0):
                falla(js, n, mensaje)
        if ALMACENAMIENTO.search(codigo) and js.name != "util.js":
            falla(js, n, "el almacenamiento del navegador solo se usa desde nucleo/util.js (guardado.leer/poner)")
        for url in re.findall(r"https?://[^\s'\"`)]+", linea):
            if not url.startswith(HOST_PERMITIDOS):
                falla(js, n, f"dirección externa sin aprobar: {url}")

# --- index.html ---
html = leer(RAIZ / "index.html")
for n, linea in enumerate(html.splitlines(), 1):
    if re.search(r"\son[a-z]+\s*=", linea):
        falla(RAIZ / "index.html", n, "atributos on...= (JavaScript en línea) no se permiten")
    if re.search(r"\sstyle\s*=", linea):
        falla(RAIZ / "index.html", n, "style= en línea no se permite (la política de seguridad lo bloquea): usa una clase en css/")
    if re.search(r"<script(?![^>]*\ssrc=)", linea) or re.search(r"<(iframe|object|embed)\b", linea, re.I):
        falla(RAIZ / "index.html", n, "scripts en línea, iframes u objetos no permitidos")
    for url in re.findall(r"https?://[^\s'\"<>)]+", linea):
        if not url.startswith(HOST_PERMITIDOS):
            falla(RAIZ / "index.html", n, f"recurso externo sin aprobar: {url}")
    if re.search(r'target\s*=\s*["\']_blank', linea) and "noopener" not in linea:
        falla(RAIZ / "index.html", n, 'target="_blank" debe llevar rel="noopener noreferrer"')

csp = re.search(r'http-equiv="Content-Security-Policy"\s+content="([^"]+)"', html)
if not csp:
    errores.append("index.html: falta la política de seguridad de contenido (Content-Security-Policy)")
elif "'self'" not in csp.group(1) or "unsafe-" in csp.group(1):
    errores.append("index.html: la política de seguridad no puede incluir 'unsafe-inline' ni 'unsafe-eval'")

# --- CSS: nada externo ---
for css in sorted((RAIZ / "css").glob("*.css")):
    for n, linea in lineas(css):
        for url in re.findall(r"url\(\s*['\"]?([^)'\"]+)", linea):
            if re.match(r"(https?:)?//|data:", url):
                falla(css, n, f"recurso externo o data: en CSS: {url}")

# --- Archivos y enlaces ---
enlazados = set(re.findall(r'(?:src|href)="((?:js|css)/[^"]+)"', html))
for ruta in sorted(enlazados):
    if not (RAIZ / ruta).exists():
        errores.append(f"index.html enlaza {ruta}, que no existe")
for carpeta in ("js", "css"):
    for archivo in (RAIZ / carpeta).rglob("*"):
        if archivo.is_file() and str(archivo.relative_to(RAIZ)) not in enlazados:
            avisos.append(f"{archivo.relative_to(RAIZ)} no está enlazado en index.html (¿sobra o falta?)")

for a in avisos:
    print("AVISO ", a)
for e in errores:
    print("ERROR ", e)
if errores:
    print(f"\n{len(errores)} problema(s). Corrígelos antes de subir cambios.")
    sys.exit(1)
print("Todo en orden: sin innerHTML, sin claves, sin recursos externos, todo enlazado.")
