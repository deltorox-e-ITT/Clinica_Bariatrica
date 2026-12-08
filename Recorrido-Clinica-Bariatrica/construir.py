"""Une src/plantilla.html + src/datos.js + src/app.js + assets/plano.jpg en un solo index.html.

Uso:  python construir.py
El resultado (index.html) funciona sin internet: se abre con doble clic en cualquier navegador.
"""
import base64
from pathlib import Path

raiz = Path(__file__).parent
plantilla = (raiz / "src" / "plantilla.html").read_text(encoding="utf-8")
datos = (raiz / "src" / "datos.js").read_text(encoding="utf-8")
app = (raiz / "src" / "app.js").read_text(encoding="utf-8")
plano = base64.b64encode((raiz / "assets" / "plano.jpg").read_bytes()).decode("ascii")

html = (plantilla
        .replace("{{DATOS}}", datos)
        .replace("{{APP}}", app)
        .replace("{{PLANO}}", "data:image/jpeg;base64," + plano))
(raiz / "index.html").write_text(html, encoding="utf-8")
print(f"index.html generado ({len(html) / 1024:.0f} KB)")
