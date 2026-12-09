"use strict";
// =====================================================================
//  MOTOR DEL RECORRIDO
//  - Vista cenital (canvas #mapa): plano + rutas + persona con cono de visión.
//  - Vista en primera persona (canvas #pov): raycasting sobre los muros de datos.js.
// =====================================================================
const $ = (id) => document.getElementById(id);
const IMG_W = 1376, IMG_H = 768;
const M = ESCALA_PX_M;                 // px de imagen por metro
const OJO = 1.6 * M;                   // altura de los ojos
const FOV = 70 * Math.PI / 180;        // campo de visión
const PASO_COL = 2;                    // ancho de cada columna del raycaster (px)
const RADIO = 9;                       // radio de colisión de la persona

// ---------- Construcción de muros a partir de MUROS_DEF ----------
const MUROS = [];
for (const def of MUROS_DEF) {
  const [x1, y1, x2, y2, huecos = []] = def;
  const horiz = y1 === y2;
  const a = horiz ? Math.min(x1, x2) : Math.min(y1, y2);
  const b = horiz ? Math.max(x1, x2) : Math.max(y1, y2);
  const hs = huecos.slice().sort((p, q) => p[0] - q[0]);
  let cur = a;
  const agrega = (s, e) => {
    if (e - s < 0.5) return;
    MUROS.push(horiz ? { x1: s, y1, x2: e, y2: y1 } : { x1, y1: s, x2: x1, y2: e });
  };
  for (const [g0, g1] of hs) { agrega(cur, Math.min(g0, b)); cur = Math.max(cur, g1); }
  agrega(cur, b);
}
for (const m of MUROS) m.len = Math.hypot(m.x2 - m.x1, m.y2 - m.y1);

// ---------- Salas ----------
const SALAS_OBJ = SALAS.map(([nombre, x1, y1, x2, y2, color, ficha]) =>
  ({ nombre, x1, y1, x2, y2, color, ficha, rgb: hexRgb(color) }));
const FUERA = { nombre: "Exterior", color: "#c9d4c0", rgb: hexRgb("#c9d4c0") };
function salaEn(x, y) {
  for (const s of SALAS_OBJ) if (x >= s.x1 && x <= s.x2 && y >= s.y1 && y <= s.y2) return s;
  return FUERA;
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

// ---------- Rutas: longitudes acumuladas ----------
for (const r of RUTAS) {
  r.acum = [0];
  for (let i = 1; i < r.puntos.length; i++) {
    const [ax, ay] = r.puntos[i - 1], [bx, by] = r.puntos[i];
    r.acum.push(r.acum[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  r.largo = r.acum[r.acum.length - 1];
}

// ---------- Estado ----------
const P = { x: 787, y: 735, ang: -Math.PI / 2 };   // persona
const E = {
  modo: "inicio",       // inicio | ruta | libre
  ruta: null, i: 0, espera: 0, recorrido: 0,
  pausa: false, tour: false, tourIdx: 0,
  planoOriginal: true, salaSel: null, vel: 1,
};
const teclas = new Set();

// ---------- Canvas ----------
const cvMapa = $("mapa"), cxMapa = cvMapa.getContext("2d");
const cvPov = $("pov"), cxPov = cvPov.getContext("2d");
const img = $("planoImg");
let mapaT = { s: 1, ox: 0, oy: 0 };

function ajustaTam() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (const [cv, wrap, f] of [[cvMapa, $("mapaWrap"), dpr], [cvPov, $("povWrap"), 1]]) {
    const r = wrap.getBoundingClientRect();
    cv.width = Math.max(50, Math.floor(r.width * f));
    cv.height = Math.max(50, Math.floor(r.height * f));
  }
  const s = Math.min(cvMapa.width / IMG_W, cvMapa.height / IMG_H);
  mapaT = { s, ox: (cvMapa.width - IMG_W * s) / 2, oy: (cvMapa.height - IMG_H * s) / 2 };
}
window.addEventListener("resize", ajustaTam);

// =====================================================================
//  VISTA CENITAL
// =====================================================================
function dibujaMapa() {
  const c = cxMapa, { s, ox, oy } = mapaT;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#f6f8f8"; c.fillRect(0, 0, cvMapa.width, cvMapa.height);
  c.setTransform(s, 0, 0, s, ox, oy);

  if (E.planoOriginal && img.complete && img.naturalWidth) {
    c.drawImage(img, 0, 0, IMG_W, IMG_H);
  } else {
    // Plano "limpio": salas de color, muros y nombres
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, IMG_W, IMG_H);
    for (const sa of [...SALAS_OBJ].reverse()) { c.fillStyle = sa.color; c.fillRect(sa.x1, sa.y1, sa.x2 - sa.x1, sa.y2 - sa.y1); }
    c.strokeStyle = "#2f3b40"; c.lineWidth = 5; c.lineCap = "square";
    c.beginPath(); for (const m of MUROS) { c.moveTo(m.x1, m.y1); c.lineTo(m.x2, m.y2); } c.stroke();
    c.fillStyle = "#1d2a36"; c.textAlign = "center"; c.textBaseline = "middle";
    const vistos = new Set();
    for (const sa of SALAS_OBJ) {
      const w = sa.x2 - sa.x1, h = sa.y2 - sa.y1;
      if (w < 60 && h < 60) continue;
      const clave = sa.nombre + "|" + Math.round(sa.x1);
      if (vistos.has(clave)) continue; vistos.add(clave);
      c.save(); c.translate(sa.x1 + w / 2, sa.y1 + h / 2);
      if (h > w * 1.6) c.rotate(-Math.PI / 2);
      c.font = "600 15px Segoe UI, sans-serif";
      partirTexto(c, sa.nombre, (h > w * 1.6 ? h : w) - 10, 17);
      c.restore();
    }
    c.font = "18px Segoe UI Emoji, Apple Color Emoji, sans-serif";
    for (const [x, y, ic] of EQUIPOS_3D) c.fillText(ic, x, y);
  }

  // Sala seleccionada
  if (E.salaSel) {
    const sa = E.salaSel; c.strokeStyle = "#0f8a7a"; c.lineWidth = 5; c.setLineDash([12, 8]);
    for (const o of SALAS_OBJ) if (o.ficha && o.ficha === sa.ficha) c.strokeRect(o.x1 + 3, o.y1 + 3, o.x2 - o.x1 - 6, o.y2 - o.y1 - 6);
    c.setLineDash([]);
  }

  // Ruta activa
  if (E.ruta) {
    const r = E.ruta, pts = r.puntos;
    c.lineJoin = "round"; c.lineCap = "round";
    c.strokeStyle = r.color + "66"; c.lineWidth = 10;
    c.beginPath(); pts.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    // tramo recorrido
    c.strokeStyle = r.color; c.lineWidth = 7;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k <= E.i && k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]);
    c.lineTo(P.x, P.y); c.stroke();
    // flechas de dirección
    c.fillStyle = r.color;
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], L = Math.hypot(bx - ax, by - ay);
      const a = Math.atan2(by - ay, bx - ax);
      for (let d = 30; d < L; d += 70) flecha(c, ax + (bx - ax) * d / L, ay + (by - ay) * d / L, a, 9);
    }
    // inicio y fin
    marca(c, pts[0][0], pts[0][1], "#fff", r.color);
    marca(c, pts[pts.length - 1][0], pts[pts.length - 1][1], r.color, "#fff");
  }

  // Persona con cono de visión
  c.fillStyle = "rgba(255, 214, 0, 0.28)";
  c.beginPath(); c.moveTo(P.x, P.y);
  c.arc(P.x, P.y, 95, P.ang - FOV / 2, P.ang + FOV / 2); c.closePath(); c.fill();
  c.fillStyle = "#ffd600"; c.strokeStyle = "#1b1b1b"; c.lineWidth = 3;
  c.beginPath(); c.arc(P.x, P.y, 11, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = "#1b1b1b";
  flecha(c, P.x + Math.cos(P.ang) * 6, P.y + Math.sin(P.ang) * 6, P.ang, 6);
}
function partirTexto(c, t, maxW, lh) {
  const pal = t.split(" "), lineas = []; let l = "";
  for (const p of pal) { const prueba = l ? l + " " + p : p; if (c.measureText(prueba).width > maxW && l) { lineas.push(l); l = p; } else l = prueba; }
  lineas.push(l);
  lineas.forEach((ln, k) => c.fillText(ln, 0, (k - (lineas.length - 1) / 2) * lh));
}
function flecha(c, x, y, a, t) {
  c.beginPath();
  c.moveTo(x + Math.cos(a) * t, y + Math.sin(a) * t);
  c.lineTo(x + Math.cos(a + 2.5) * t, y + Math.sin(a + 2.5) * t);
  c.lineTo(x + Math.cos(a - 2.5) * t, y + Math.sin(a - 2.5) * t);
  c.closePath(); c.fill();
}
function marca(c, x, y, relleno, borde) {
  c.fillStyle = relleno; c.strokeStyle = borde; c.lineWidth = 4;
  c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); c.stroke();
}

// =====================================================================
//  VISTA EN PRIMERA PERSONA (raycasting)
// =====================================================================
let zbuf = new Float32Array(0);
function dibujaPov() {
  const c = cxPov, W = cvPov.width, H = cvPov.height, hz = H / 2;
  const k = (W / 2) / Math.tan(FOV / 2);
  const sala = salaEn(P.x, P.y);

  // techo y piso
  let g = c.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, "#c9ced3"); g.addColorStop(1, "#eef0f1");
  c.fillStyle = g; c.fillRect(0, 0, W, hz);
  const [fr, fg, fb] = sala.rgb;
  g = c.createLinearGradient(0, hz, 0, H);
  g.addColorStop(0, `rgb(${fr * .55 | 0},${fg * .55 | 0},${fb * .55 | 0})`);
  g.addColorStop(1, `rgb(${Math.min(255, fr * 1.0) | 0},${Math.min(255, fg * 1.0) | 0},${Math.min(255, fb * 1.0) | 0})`);
  c.fillStyle = g; c.fillRect(0, hz, W, H - hz);

  const cols = Math.ceil(W / PASO_COL);
  if (zbuf.length !== cols) zbuf = new Float32Array(cols);
  const cosA = Math.cos(P.ang), sinA = Math.sin(P.ang);

  for (let col = 0; col < cols; col++) {
    const sx = col * PASO_COL + PASO_COL / 2;
    const camX = (sx - W / 2) / k;
    // dirección del rayo = dir + camX * plano
    let dx = cosA - sinA * camX, dy = sinA + cosA * camX;
    const n = Math.hypot(dx, dy); dx /= n; dy /= n;
    let mejor = 1e9, seg = null, uHit = 0;
    for (const m of MUROS) {
      const sxm = m.x2 - m.x1, sym = m.y2 - m.y1;
      const den = dx * sym - dy * sxm;
      if (den > -1e-9 && den < 1e-9) continue;
      const ax = m.x1 - P.x, ay = m.y1 - P.y;
      const t = (ax * sym - ay * sxm) / den;
      if (t <= 0.5 || t >= mejor) continue;
      const u = (ax * dy - ay * dx) / den;
      if (u < 0 || u > 1) continue;
      mejor = t; seg = m; uHit = u;
    }
    if (!seg) { zbuf[col] = 1e9; continue; }
    const perp = mejor * (dx * cosA + dy * sinA);
    zbuf[col] = perp;
    const hx = P.x + dx * mejor, hy = P.y + dy * mejor;
    const s = salaEn(hx - dx * 3, hy - dy * 3);
    const alto = (s.ficha === "qx" ? 3.0 : 2.7) * M;
    const top = hz - (alto - OJO) * k / perp, bot = hz + OJO * k / perp;
    const lado = seg.y1 === seg.y2 ? 0.86 : 1.0;
    const niebla = Math.max(0.35, Math.min(1, 1 - perp / 1100));
    const [r, gg, b] = s.rgb;
    const mez = (v) => (v * lado * niebla + 205 * (1 - niebla)) | 0;
    c.fillStyle = `rgb(${mez(r)},${mez(gg)},${mez(b)})`;
    c.fillRect(col * PASO_COL, top, PASO_COL, bot - top);
    // zoclo
    const z = 0.12 * M * k / perp;
    c.fillStyle = `rgba(40,50,60,${0.35 * niebla})`;
    c.fillRect(col * PASO_COL, bot - z, PASO_COL, z);
    // juntas cada metro y bordes de vano (puertas)
    const a = uHit * seg.len;
    if ((a % M) < 1.1 * (perp / 300 + 0.5) || a < 2.5 || seg.len - a < 2.5) {
      c.fillStyle = `rgba(0,0,0,${(a < 2.5 || seg.len - a < 2.5) ? 0.45 : 0.08})`;
      c.fillRect(col * PASO_COL, top, PASO_COL, bot - top);
    }
  }

  // Ruta pintada en el piso
  if (E.ruta) dibujaRutaPiso(c, W, H, k, cosA, sinA);
  // Equipos
  dibujaEquipos(c, W, H, k, cosA, sinA);
  // Brújula/indicador de siguiente punto
  if (E.ruta && E.modo === "ruta") indicador(c, W, H);
}

function proyecta(x, y, W, H, k, cosA, sinA) {
  const rx = x - P.x, ry = y - P.y;
  const dz = rx * cosA + ry * sinA;
  const lat = -rx * sinA + ry * cosA;
  return { dz, sx: W / 2 + (lat / dz) * k };
}

function dibujaRutaPiso(c, W, H, k, cosA, sinA) {
  const r = E.ruta, pts = r.puntos, hz = H / 2;
  c.fillStyle = r.color;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const L = Math.hypot(bx - ax, by - ay);
    for (let d = 0; d < L; d += 16) {
      const x = ax + (bx - ax) * d / L, y = ay + (by - ay) * d / L;
      const pr = proyecta(x, y, W, H, k, cosA, sinA);
      if (pr.dz < 10 || pr.sx < 0 || pr.sx >= W) continue;
      const col = Math.floor(pr.sx / PASO_COL);
      if (zbuf[col] < pr.dz) continue;
      const sy = hz + OJO * k / pr.dz;
      const rad = Math.max(1.5, 4.5 * k / pr.dz);
      c.globalAlpha = Math.max(0.25, Math.min(0.95, 1 - pr.dz / 900));
      c.beginPath(); c.ellipse(pr.sx, sy, rad * 1.6, rad * 0.55, 0, 0, Math.PI * 2); c.fill();
    }
  }
  c.globalAlpha = 1;
}

function dibujaEquipos(c, W, H, k, cosA, sinA) {
  const hz = H / 2;
  const lista = [];
  for (const [x, y, ic, txt, hm] of EQUIPOS_3D) {
    const pr = proyecta(x, y, W, H, k, cosA, sinA);
    if (pr.dz < 14 || pr.dz > 900) continue;
    lista.push({ ...pr, ic, txt, hm });
  }
  lista.sort((a, b) => b.dz - a.dz);
  for (const e of lista) {
    const ancho = 40 * k / e.dz, alto = 30 * k / e.dz;
    if (e.sx + ancho < 0 || e.sx - ancho > W) continue;
    const col = Math.max(0, Math.min(zbuf.length - 1, Math.floor(e.sx / PASO_COL)));
    if (zbuf[col] < e.dz) continue;
    const cy = hz - (e.hm * M - OJO) * k / e.dz;
    const a = Math.max(0.35, Math.min(1, 1 - e.dz / 900));
    c.globalAlpha = a;
    c.fillStyle = "rgba(255,255,255,0.92)"; c.strokeStyle = "rgba(20,40,60,0.6)"; c.lineWidth = 1.5;
    redondeado(c, e.sx - ancho / 2, cy - alto / 2, ancho, alto, Math.min(10, alto * 0.2)); c.fill(); c.stroke();
    c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `${Math.max(8, alto * 0.5) | 0}px Segoe UI Emoji, Apple Color Emoji, sans-serif`;
    c.fillStyle = "#000";
    c.fillText(e.ic, e.sx, cy - alto * 0.08);
    // etiqueta
    const fs = Math.max(10, Math.min(18, alto * 0.22));
    c.font = `600 ${fs | 0}px Segoe UI, sans-serif`;
    const tw = c.measureText(e.txt).width + 10;
    c.fillStyle = "rgba(15,138,122,0.92)";
    redondeado(c, e.sx - tw / 2, cy + alto / 2 + 3, tw, fs + 8, 5); c.fill();
    c.fillStyle = "#fff"; c.fillText(e.txt, e.sx, cy + alto / 2 + 3 + (fs + 8) / 2);
  }
  c.globalAlpha = 1;
}
function redondeado(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function indicador(c, W, H) {
  const r = E.ruta;
  // barra de color de la ruta y texto inferior
  c.fillStyle = r.color; c.fillRect(0, H - 6, W * (E.recorrido / r.largo), 6);
}

// =====================================================================
//  LÓGICA DE RUTAS
// =====================================================================
function iniciaRuta(r) {
  E.modo = "ruta"; E.ruta = r; E.i = 0; E.espera = 0; E.recorrido = 0; E.pausa = false;
  const [x0, y0] = r.puntos[0], [x1, y1] = r.puntos[1];
  P.x = x0; P.y = y0; P.ang = Math.atan2(y1 - y0, x1 - x0);
  cierraFicha();
  narrar(r, r.puntos[0][2] || r.desc);
  if (r.puntos[0][2]) E.espera = 1.6;
  marcaBotones();
}
function narrar(r, txt) {
  $("nTit").textContent = r ? r.nombre : "Caminar libre";
  $("nDot").style.background = r ? r.color : "#ffd600";
  $("nTxt").textContent = txt;
}
function actualizaRuta(dt) {
  const r = E.ruta;
  if (E.espera > 0) { E.espera -= dt; return; }
  if (E.i >= r.puntos.length - 1) return terminaRuta();
  const [tx, ty, nota] = r.puntos[E.i + 1];
  const d = Math.hypot(tx - P.x, ty - P.y);
  // Cerca de una esquina, la mirada se adelanta al siguiente tramo (giro más natural)
  const sig = r.puntos[E.i + 2];
  const adelanta = sig && d < 34 && !nota;
  const deseado = adelanta ? Math.atan2(sig[1] - P.y, sig[0] - P.x) : Math.atan2(ty - P.y, tx - P.x);
  let dif = normaliza(deseado - P.ang);
  const giro = 3.2 * E.vel * dt;
  P.ang += Math.max(-giro, Math.min(giro, dif));
  if (!adelanta && Math.abs(dif) > 1.1) return;          // gira en su lugar antes de avanzar
  const v = 80 * E.vel * dt;
  if (d <= v) {
    P.x = tx; P.y = ty; E.i++;
    E.recorrido = r.acum[E.i];
    if (nota) { narrar(r, nota); E.espera = 1.8 / Math.max(0.6, E.vel); }
  } else {
    P.x += (tx - P.x) / d * v; P.y += (ty - P.y) / d * v;
    E.recorrido = r.acum[E.i] + Math.hypot(P.x - r.puntos[E.i][0], P.y - r.puntos[E.i][1]);
  }
  $("nBar").style.width = (100 * E.recorrido / r.largo).toFixed(1) + "%";
}
function terminaRuta() {
  if (E.tour) {
    E.tourIdx++;
    if (E.tourIdx < ORDEN_TOUR.length) { iniciaRuta(RUTAS.find(r => r.id === ORDEN_TOUR[E.tourIdx])); return; }
    E.tour = false;
    narrar(null, "Fin del recorrido completo. Presiona 📊 Resumen para ver la inversión y el análisis de mantenimiento.");
  }
  E.modo = "fin";
  marcaBotones();
}
function normaliza(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
const ORDEN_TOUR = ["consulta", "qx", "limpio", "rpbi", "evac"];

// ---------- Caminar libre ----------
function libre(dt) {
  const giro = 2.3 * dt, v = 120 * dt;
  if (teclas.has("ArrowLeft") || teclas.has("a")) P.ang -= giro;
  if (teclas.has("ArrowRight") || teclas.has("d")) P.ang += giro;
  let f = 0, l = 0;
  if (teclas.has("ArrowUp") || teclas.has("w")) f += 1;
  if (teclas.has("ArrowDown") || teclas.has("s")) f -= 1;
  if (teclas.has("q")) l -= 1;
  if (teclas.has("e")) l += 1;
  if (!f && !l) return;
  const nx = P.x + (Math.cos(P.ang) * f - Math.sin(P.ang) * l) * v;
  const ny = P.y + (Math.sin(P.ang) * f + Math.cos(P.ang) * l) * v;
  if (libreDe(nx, ny)) { P.x = nx; P.y = ny; }
  else if (libreDe(nx, P.y)) P.x = nx;
  else if (libreDe(P.x, ny)) P.y = ny;
}
function libreDe(x, y) {
  if (x < 25 || x > 1357 || y < 25 || y > 766) return false;
  for (const m of MUROS) {
    const vx = m.x2 - m.x1, vy = m.y2 - m.y1;
    let t = ((x - m.x1) * vx + (y - m.y1) * vy) / (m.len * m.len);
    t = Math.max(0, Math.min(1, t));
    if (Math.hypot(x - (m.x1 + vx * t), y - (m.y1 + vy * t)) < RADIO) return false;
  }
  return true;
}
function modoLibre() {
  E.tour = false; E.modo = "libre"; E.ruta = null;
  narrar(null, "Usa W/S o ↑/↓ para avanzar, A/D o ←/→ para girar (Q/E de lado). También puedes hacer clic en el plano para teletransportarte.");
  $("nBar").style.width = "0";
  marcaBotones();
}

// =====================================================================
//  FICHAS, RESUMEN Y BOTONES
// =====================================================================
const mxn = (v) => v.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
function abreFicha(sa) {
  const f = FICHAS[sa.ficha]; if (!f) return cierraFicha();
  E.salaSel = sa;
  let h = `<button class="x" onclick="cierraFicha()">✕</button><h3>${f.titulo}</h3><p>${f.texto}</p>`;
  if (f.equipos) {
    h += `<table><tr><th>Equipo</th><th>Cond.</th><th class="n">Cant.</th><th class="n">Subtotal</th></tr>`;
    for (const [n, co, q, pu] of f.equipos) h += `<tr><td>${n}</td><td>${co}</td><td class="n">${q}</td><td class="n">${mxn(q * pu)}</td></tr>`;
    h += `<tr><th colspan="3">Total del área (${f.tabla})</th><th class="n">${mxn(f.total)}</th></tr></table>`;
  }
  const el = $("ficha"); el.innerHTML = h; el.style.display = "block";
}
function cierraFicha() { $("ficha").style.display = "none"; E.salaSel = null; }
window.cierraFicha = cierraFicha;

function abreResumen() {
  const tot = RESUMEN.inversion.reduce((a, [, v]) => a + v, 0);
  const pct = (100 * RESUMEN.mixto / RESUMEN.mantenimiento).toFixed(0);
  let h = `<button class="btn" style="float:right" onclick="document.getElementById('modal').style.display='none'">Cerrar ✕</button>
  <h2>Resumen del proyecto</h2>
  <div class="grid2">
    <div class="kpi"><div class="v">${mxn(tot)}</div><div class="l">Equipamiento de salas clínicas (Tablas I–IV)</div></div>
    <div class="kpi"><div class="v">${mxn(RESUMEN.mantenimiento)}</div><div class="l">Equipo de prueba para mantenimiento interno (Tabla V)</div></div>
    <div class="kpi"><div class="v">15 kVA</div><div class="l">Planta de emergencia (cargas críticas 6.2–8.5 kW, FP 0.8, margen 30–35 %) + UPS</div></div>
    <div class="kpi"><div class="v">${mxn(RESUMEN.mixto)}</div><div class="l">Esquema mixto recomendado: ESA615 + ProSim 8 (≈ ${pct} % de la inversión en analizadores)</div></div>
  </div>
  <div class="grid2" style="margin-top:14px">
    <div><b>Inversión por área</b><table>`;
  for (const [n, v] of RESUMEN.inversion) h += `<tr><td>${n}</td><td class="n">${mxn(v)}</td></tr>`;
  h += `<tr><td><b>Total</b></td><td class="n"><b>${mxn(tot)}</b></td></tr></table>
      <p style="font-size:12px;color:var(--muted)">Tipo de cambio: ${RESUMEN.tipoCambio}</p></div>
    <div><b>Dimensiones críticas</b><ul>
      <li>Puertas estándar: 1.20 m × 2.70 m</li><li>Puerta de quirófano: 1.20 m × 3.00 m</li>
      <li>Techo general: 2.70 m · Quirófano: 3.00 m</li></ul>
      <b>Normas aplicadas</b><ul>
      <li>NOM-016-SSA3-2012 · NOM-030-SSA3-2013</li><li>NOM-006-SSA3-2011 (anestesiología)</li>
      <li>NOM-087-SEMARNAT-SSA1-2002 (RPBI)</li><li>NOM-001-SEDE-2012, Art. 517</li></ul></div>
  </div>`;
  $("modalIn").innerHTML = h; $("modal").style.display = "flex";
}

function marcaBotones() {
  document.querySelectorAll("[data-ruta]").forEach(b => b.classList.toggle("on", E.ruta && b.dataset.ruta === E.ruta.id));
  $("bLibre").classList.toggle("on", E.modo === "libre");
  $("bTour").classList.toggle("on", E.tour);
  $("bPausa").textContent = E.pausa ? "▶ Continuar" : "⏸ Pausa";
}

function armaUI() {
  const cont = $("rutas");
  for (const r of RUTAS) {
    const b = document.createElement("button");
    b.className = "btn ruta"; b.dataset.ruta = r.id; b.title = r.desc;
    b.innerHTML = `<span class="dot" style="background:${r.color}"></span>${r.nombre}`;
    b.onclick = () => { E.tour = false; iniciaRuta(r); };
    cont.appendChild(b);
  }
  $("bTour").onclick = () => { E.tour = true; E.tourIdx = 0; iniciaRuta(RUTAS.find(r => r.id === ORDEN_TOUR[0])); };
  $("bLibre").onclick = modoLibre;
  $("bPausa").onclick = () => { E.pausa = !E.pausa; marcaBotones(); };
  $("bResumen").onclick = abreResumen;
  $("bPlanoRutas").onclick = () => {
    E.planoOriginal = !E.planoOriginal;
    $("bPlanoRutas").textContent = E.planoOriginal ? "Plano: original" : "Plano: limpio";
  };
  $("bPlanoRutas").textContent = "Plano: original";
  $("vel").oninput = (e) => { E.vel = parseFloat(e.target.value); };
  $("modal").onclick = (e) => { if (e.target.id === "modal") $("modal").style.display = "none"; };

  cvMapa.addEventListener("click", (ev) => {
    const r = cvMapa.getBoundingClientRect();
    const fx = cvMapa.width / r.width, fy = cvMapa.height / r.height;
    const x = ((ev.clientX - r.left) * fx - mapaT.ox) / mapaT.s;
    const y = ((ev.clientY - r.top) * fy - mapaT.oy) / mapaT.s;
    const sa = salaEn(x, y);
    if (sa.ficha) abreFicha(sa); else cierraFicha();
    if ((E.modo === "libre" || E.modo === "inicio" || E.modo === "fin") && libreDe(x, y)) {
      P.x = x; P.y = y; if (E.modo !== "libre") modoLibre();
    }
  });

  window.addEventListener("keydown", (ev) => {
    const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (k === " ") { E.pausa = !E.pausa; marcaBotones(); ev.preventDefault(); return; }
    if (k === "r") { abreResumen(); return; }
    if (k === "Escape") { $("modal").style.display = "none"; cierraFicha(); return; }
    if (["w", "a", "s", "d", "q", "e", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) {
      if (E.modo !== "libre") modoLibre();
      teclas.add(k); ev.preventDefault();
    }
  });
  window.addEventListener("keyup", (ev) => teclas.delete(ev.key.length === 1 ? ev.key.toLowerCase() : ev.key));
}

// =====================================================================
//  CICLO PRINCIPAL
// =====================================================================
let tPrev = performance.now();
function ciclo(t) {
  const dt = Math.min(0.05, (t - tPrev) / 1000); tPrev = t;
  if (!E.pausa) {
    if (E.modo === "ruta") actualizaRuta(dt);
    else if (E.modo === "libre") libre(dt);
  }
  const sa = salaEn(P.x, P.y);
  const hud = $("hudSala");
  if (hud.textContent !== sa.nombre) { hud.textContent = sa.nombre; hud.style.borderLeftColor = sa.color; }
  dibujaMapa();
  dibujaPov();
  requestAnimationFrame(ciclo);
}

armaUI();
ajustaTam();
requestAnimationFrame(ciclo);
