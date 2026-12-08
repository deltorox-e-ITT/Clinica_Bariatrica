// =====================================================================
//  DATOS DE LA CLÍNICA — todo lo editable vive aquí.
//  Coordenadas en PÍXELES de la imagen del plano (assets/plano.jpg, 1376 × 768).
//  Escala aproximada: 40 px = 1 m (una puerta de 1.20 m mide ~48 px).
// =====================================================================

const ESCALA_PX_M = 40;

// ---------------------------------------------------------------------
// MUROS: muro(x1, y1, x2, y2, huecos)
//   Solo muros horizontales (y1 == y2) o verticales (x1 == x2).
//   "huecos" = lista de [desde, hasta] sobre el eje del muro (puertas).
// ---------------------------------------------------------------------
const MUROS_DEF = [
  // --- Perímetro exterior ---
  [22, 22, 1360, 22],
  [22, 22, 22, 700],
  [22, 700, 178, 700, [[48, 78], [123, 152]]],      // salida almacén RPBI y central de gases
  [178, 700, 178, 768, [[712, 762]]],                // acceso exterior a suministro eléctrico
  [178, 768, 725, 768],
  [725, 650, 725, 768],
  [725, 740, 850, 740, [[763, 812]]],                // entrada principal (vestíbulo)
  [850, 650, 850, 740],
  [850, 668, 1050, 668],
  [1050, 400, 1050, 668],
  [1050, 400, 1360, 400],
  [1360, 22, 1360, 400],

  // --- Quirófano (techo 3.00 m) ---
  [100, 62, 408, 62],
  [100, 62, 100, 292],
  [408, 62, 408, 292, [[188, 248]]],                 // puerta de quirófano 1.20 × 3.00 m

  // --- Franja y = 292 (debajo de Qx y Recuperación) ---
  [22, 292, 700, 292, [[50, 85], [125, 160], [555, 625]]],

  // --- Columna izquierda ---
  [100, 292, 100, 700],
  [22, 565, 100, 565, [[50, 80]]],
  [100, 565, 178, 565],
  [178, 292, 178, 700, [[440, 476]]],                // transfer sala de médicos ↔ conexión Qx

  // --- CEyE, Sala de médicos, Consultorio ---
  [178, 425, 480, 425],
  [178, 565, 480, 565],
  [178, 700, 480, 700],
  [480, 292, 480, 700, [[380, 410], [455, 495], [605, 640]]],
  [405, 500, 480, 500],
  [405, 500, 405, 565, [[515, 545]]],

  // --- Recuperación / Ropería / Almacén ---
  [700, 22, 700, 292],
  [700, 165, 935, 165, [[745, 780], [858, 893]]],
  [818, 22, 818, 165],

  // --- Cuarto #1 y su baño ---
  [700, 230, 875, 230],
  [700, 297, 875, 297, [[815, 842]]],
  [875, 230, 875, 430, [[352, 392]]],
  [700, 292, 700, 430],
  [700, 430, 875, 430],

  // --- Cuarto #2, #3 y baños ---
  [935, 22, 935, 215],
  [935, 215, 1360, 215, [[1008, 1045]]],
  [1245, 80, 1245, 215, [[155, 185]]],
  [1245, 80, 1360, 80],
  [1160, 215, 1160, 400, [[245, 290]]],
  [1290, 215, 1290, 400, [[245, 290]]],

  // --- Pasillo inferior, recepción, farmacia y baños ---
  [480, 503, 1050, 503, [[595, 630], [935, 970]]],
  [700, 503, 700, 560],
  [480, 660, 725, 660, [[508, 542], [600, 632], [678, 702]]],
  [585, 660, 585, 768],
  [655, 660, 655, 768],
  [725, 650, 850, 650, [[755, 815]]],                // doble puerta recepción ↔ vestíbulo
];

// ---------------------------------------------------------------------
// SALAS: [nombre, x1, y1, x2, y2, color, id de ficha (opcional)]
//   Se revisan en orden: las salas pequeñas van antes que las grandes.
// ---------------------------------------------------------------------
const SALAS = [
  ["Quirófano (Qx)", 100, 62, 408, 292, "#7fc8b5", "qx"],
  ["Baño (Cuarto #1)", 700, 230, 875, 297, "#dfe7ec"],
  ["Cuarto #1", 700, 297, 875, 430, "#c8e0b4", "hosp"],
  ["Cuarto #2", 935, 22, 1245, 215, "#c8e0b4", "hosp"],
  ["Baño (Cuarto #2)", 1245, 80, 1360, 215, "#dfe7ec"],
  ["Cuarto #3", 1160, 215, 1290, 400, "#c8e0b4", "hosp"],
  ["Baño (Cuarto #3)", 1290, 215, 1360, 400, "#dfe7ec"],
  ["Ropería", 700, 22, 818, 165, "#e5ddd0"],
  ["Almacén de intendencia", 818, 22, 935, 165, "#e5ddd0"],
  ["Recuperación (UCPA)", 408, 22, 700, 292, "#9cc3e6", "rec"],
  ["Circulación de servicio (ruta RPBI)", 22, 22, 408, 62, "#eadada", "rpbi"],
  ["Circulación de servicio (ruta RPBI)", 22, 62, 100, 292, "#eadada", "rpbi"],
  ["Área de equipamiento para recolección", 22, 292, 100, 565, "#e6b3b3", "rpbi"],
  ["Almacén temporal de RPBI", 22, 565, 100, 700, "#e6a3a3", "rpbi"],
  ["Conexión Qx – Sala de médicos", 100, 292, 178, 565, "#e2dcf3", "limpio"],
  ["Central de gases medicinales", 100, 565, 178, 700, "#a8d8e0", "gases"],
  ["CEyE", 178, 292, 480, 425, "#d6c6ef", "ceye"],
  ["Baño (Sala de médicos)", 405, 500, 480, 565, "#dfe7ec"],
  ["Sala de médicos", 178, 425, 480, 565, "#e8d9b0", "limpio"],
  ["Consultorio de valoración", 178, 565, 480, 700, "#f2c9a0", "consultorio"],
  ["Suministro eléctrico (planta de respaldo)", 178, 700, 480, 768, "#f0e08c", "electrico"],
  ["Farmacia", 480, 660, 585, 768, "#cfe3f0", "farmacia"],
  ["Baño mujeres", 585, 660, 655, 768, "#dfe7ec"],
  ["Baño hombres", 655, 660, 725, 768, "#dfe7ec"],
  ["Vestíbulo", 725, 650, 850, 740, "#f3e3c7"],
  ["Pasillo de ropería", 700, 165, 935, 230, "#e9e4d8"],
  ["Hospitalización – Centro de enfermeras #1", 875, 215, 1160, 503, "#b9d7a8", "hosp"],
  ["Conexión Qx – Hospitalización", 480, 292, 875, 503, "#e9e4d8"],
  ["Recepción y sala de espera", 700, 503, 1050, 668, "#f3d6c4", "recepcion"],
  ["Vestíbulo de distribución", 480, 503, 700, 660, "#efe9dc"],
  ["Acceso exterior", 22, 700, 178, 768, "#c9d4c0"],
  ["Exterior", 725, 740, 850, 768, "#c9d4c0"],
];

// ---------------------------------------------------------------------
// EQUIPOS VISIBLES EN 3D: [x, y, icono, texto, altura en m (centro)]
// ---------------------------------------------------------------------
const EQUIPOS_3D = [
  // Quirófano
  [235, 185, "🛏️", "Mesa Skytron 6701", 1.0],
  [245, 165, "💡", "Lámpara Visum LED II", 2.55],
  [150, 120, "🫁", "Anestesia Mindray A7", 1.3],
  [150, 245, "📈", "Monitor BeneVision N15", 1.5],
  [350, 100, "🎥", "Torre Stryker 1788 + L11", 1.4],
  [365, 150, "💨", "Insuflador PneumoSure", 1.2],
  [350, 260, "⚡", "Valleylab FT10", 1.2],
  [290, 265, "〰️", "Armónico GEN11", 1.2],
  // Recuperación
  [480, 70, "🛏️", "Cama Tri-Flex II", 0.9],
  [620, 70, "🛏️", "Cama Tri-Flex II", 0.9],
  [535, 110, "📟", "Propaq LT", 1.5],
  [670, 110, "📟", "Propaq LT", 1.5],
  [575, 140, "😮‍💨", "CPAP AirSense 11", 1.1],
  [665, 235, "❤️", "Zoll M + Carro rojo", 1.2],
  [445, 275, "🚰", "Tarja de lavado quirúrgico", 1.1],
  [455, 245, "↔️", "Transfer a Qx", 1.6],
  // Consultorio
  [250, 630, "🪑", "Mesa Midmark 626", 1.0],
  [430, 595, "⚖️", "Báscula Detecto 6857DHR", 1.2],
  [430, 670, "🧍", "InBody 270S", 1.3],
  [330, 600, "💓", "ECG Edan SE-1201", 1.2],
  [300, 675, "🔦", "Lámpara GS300", 1.5],
  // Hospitalización
  [760, 395, "🛏️", "Cama Tri-Flex II", 0.9],
  [1000, 65, "🛏️", "Cama Tri-Flex II", 0.9],
  [1150, 65, "🛏️", "Cama Tri-Flex II", 0.9],
  [1225, 365, "🛏️", "Cama Tri-Flex II", 0.9],
  [1100, 340, "🔔", "Centro de enfermeras #1", 1.2],
  [960, 300, "🏗️", "Grúa bariátrica", 1.3],
  // Apoyo
  [190, 357, "🪟", "Ventanilla transfer CEyE", 1.3],
  [330, 360, "🧪", "CEyE", 1.6],
  [140, 640, "🧯", "Manifolds O₂ / CO₂", 1.3],
  [330, 740, "🔌", "Planta 15 kVA + UPS", 1.3],
  [60, 640, "☣️", "Contenedores RPBI", 1.0],
  [530, 725, "💊", "Farmacia", 1.4],
  [800, 580, "🧑‍💼", "Recepción", 1.4],
];

// ---------------------------------------------------------------------
// RUTAS: puntos [x, y, "nota opcional que aparece al pasar"]
// ---------------------------------------------------------------------
const RUTAS = [
  {
    id: "consulta", nombre: "Paciente nuevo → Consulta", color: "#e0a100",
    desc: "Llegada del paciente ambulatorio a su valoración.",
    puntos: [
      [787, 760, "Entrada principal por el vestíbulo. Todas las puertas miden 1.20 × 2.70 m para sillas y camillas bariátricas."],
      [787, 700], [785, 655, "Doble puerta hacia recepción."],
      [770, 610, "Recepción y sala de espera con mobiliario bariátrico (NOM-030-SSA3-2013)."],
      [640, 595], [520, 622], [480, 622, "Puerta del consultorio de valoración."],
      [400, 622], [330, 625, "Consultorio: somatometría, composición corporal, ECG preoperatorio y valoración preanestésica."],
    ],
  },
  {
    id: "qx", nombre: "Paciente hospitalizado → Quirófano", color: "#1e88e5",
    desc: "Traslado de cama a quirófano sin pasar por la sala de espera.",
    puntos: [
      [1080, 140, "Cuarto #2 de hospitalización (estancia de 24 a 72 h)."],
      [1026, 185], [1026, 232, "Puerta del cuarto: 1.20 × 2.70 m."],
      [985, 300, "Hospitalización y Centro de enfermeras #1."],
      [960, 455], [800, 468, "Corredor Conexión Qx – Hospitalización."],
      [612, 468], [590, 380], [590, 300, "Doble puerta hacia el área quirúrgica."],
      [585, 250, "Recuperación (UCPA), contigua al quirófano."],
      [500, 222], [440, 218, "Transfer de pacientes hacia Qx."],
      [408, 218, "Puerta de quirófano: 1.20 × 3.00 m. Techo de Qx: 3.00 m para la lámpara de techo."],
      [340, 215], [280, 200, "Quirófano: mesa bariátrica Skytron 6701 (hasta 454 kg en articulación)."],
    ],
  },
  {
    id: "rpbi", nombre: "Ruta RPBI (residuos)", color: "#e53935",
    desc: "Salida de residuos peligrosos biológico-infecciosos (NOM-087-SEMARNAT-SSA1-2002).",
    puntos: [
      [290, 205, "Los RPBI se generan en el quirófano."],
      [408, 218], [445, 210, "Salen por la puerta de Qx hacia la circulación posterior."],
      [445, 45], [300, 42, "Circulación de servicio: no cruza CEyE, áreas limpias ni sala de espera."],
      [62, 42], [62, 240], [67, 292, "Área de equipamiento para el servicio de recolección."],
      [62, 430], [65, 565], [62, 630, "Almacén temporal de RPBI."],
      [63, 700, "Salida directa al exterior para la empresa recolectora."],
      [70, 735], [140, 740],
    ],
  },
  {
    id: "limpio", nombre: "Personal y material limpio", color: "#8e44ad",
    desc: "Flujo del personal médico y del material estéril hacia el quirófano.",
    puntos: [
      [330, 500, "Sala de médicos: vestidor y descanso del personal."],
      [230, 460], [178, 458, "Transfer hacia el corredor Conexión Qx – Sala de médicos."],
      [140, 455], [140, 360, "Ventanilla transfer de la CEyE: el material estéril pasa sin salir al pasillo general."],
      [142, 310], [142, 292, "Acceso restringido al quirófano."],
      [170, 245], [230, 215, "Llega al campo quirúrgico sin cruzar la ruta de RPBI."],
    ],
  },
  {
    id: "evac", nombre: "Evacuación desde Recuperación", color: "#2e9d47",
    desc: "Ruta de salida de emergencia hacia la entrada principal.",
    puntos: [
      [540, 170, "Recuperación (UCPA)."],
      [590, 262], [590, 300], [592, 400, "Pasillo principal hacia la salida."],
      [612, 480], [612, 503], [650, 590], [785, 600], [785, 650, "Salida por la doble puerta del vestíbulo."],
      [787, 700], [787, 762, "Punto de reunión exterior."],
    ],
  },
  {
    id: "evac2", nombre: "Evacuación desde Cuarto #3", color: "#43a047",
    desc: "Salida de emergencia desde el fondo de hospitalización.",
    puntos: [
      [1225, 330, "Cuarto #3."],
      [1190, 268], [1160, 268], [1080, 290], [985, 320, "Señalética de salida en Hospitalización."],
      [960, 455], [952, 503], [905, 560], [800, 612], [785, 650],
      [787, 700], [787, 762, "Punto de reunión exterior."],
    ],
  },
];

// ---------------------------------------------------------------------
// FICHAS DE INFORMACIÓN (datos tomados del documento final)
// ---------------------------------------------------------------------
const FICHAS = {
  consultorio: {
    titulo: "Consultorio de valoración", total: 643791.07, tabla: "Tabla I",
    texto: "Valoración clínica, somatometría y composición corporal, ECG preoperatorio y valoración preanestésica.",
    equipos: [
      ["Lámpara de exploración Welch Allyn GS300", "Nuevo", 1, 14661.48],
      ["Baumanómetro Welch Allyn Connex Spot", "Nuevo", 1, 58837.90],
      ["Mesa bariátrica eléctrica Midmark 626", "Nuevo", 1, 256588.63],
      ["Báscula bariátrica Detecto 6857DHR", "Nuevo", 1, 70705.74],
      ["Analizador InBody 270S", "Nuevo", 1, 154057.75],
      ["Electrocardiógrafo Edan SE-1201", "Nuevo", 1, 80882.57],
      ["Oxímetro Masimo MightySat Rx", "Nuevo", 1, 8057.00],
    ],
  },
  qx: {
    titulo: "Quirófano", total: 2216270.66, tabla: "Tabla II",
    texto: "Cirugía bariátrica laparoscópica (manga y bypass) bajo anestesia general, NOM-006-SSA3-2011. Techo de 3.00 m y puerta de 1.20 × 3.00 m.",
    equipos: [
      ["Mesa quirúrgica Skytron 6701 Hercules", "Reacond.", 1, 225448.00],
      ["Fuente de luz LED Stryker L11", "Nuevo", 1, 152487.84],
      ["Torre de laparoscopia Stryker 1788", "Reacond.", 1, 686444.50],
      ["Máquina de anestesia Mindray A7", "Reacond.", 1, 427556.86],
      ["Monitor Mindray BeneVision N15 (con capnografía)", "Nuevo", 1, 194258.77],
      ["Insuflador Stryker PneumoSure 45 L", "Reacond.", 1, 13275.00],
      ["Generador Valleylab FT10", "Nuevo", 1, 176494.69],
      ["Grabador Stryker SDC3/SDC4", "Reacond.", 1, 7965.00],
      ["Bisturí armónico Ethicon GEN11", "Reacond.", 1, 158340.00],
      ["Lámpara de techo Stryker Visum LED II", "Reacond.", 1, 174000.00],
    ],
  },
  rec: {
    titulo: "Recuperación (UCPA)", total: 744085.33, tabla: "Tabla III",
    texto: "Monitoreo postanestésico inmediato, contigua al quirófano. CPAP para pacientes con apnea obstructiva del sueño.",
    equipos: [
      ["Camilla bariátrica Graham-Field G119", "Nuevo", 1, 133895.90],
      ["Cama bariátrica Hill-Rom Tri-Flex II", "Reacond.", 2, 120814.23],
      ["Monitor Welch Allyn Propaq LT", "Reacond.", 2, 50590.95],
      ["Desfibrilador Zoll M Series", "Reacond.", 1, 35204.79],
      ["Carro rojo Harloff A-Series", "Nuevo", 1, 76685.46],
      ["Aspirador Drive Vacu-Aide 7325P-D", "Nuevo", 2, 7062.70],
      ["Bomba de infusión Baxter Sigma Spectrum", "Reacond.", 2, 19593.08],
      ["CPAP ResMed AirSense 11 AutoSet", "Nuevo", 2, 19691.15],
      ["Flujómetro de O₂ Precision Medical", "Nuevo", 2, 1197.74],
      ["Oxímetro Masimo MightySat Rx", "Nuevo", 2, 8057.00],
      ["Laptop Dell Latitude 7455 (registro)", "Nuevo", 1, 44285.47],
    ],
  },
  hosp: {
    titulo: "Hospitalización (3 cuartos, 4 camas)", total: 1150646.04, tabla: "Tabla IV",
    texto: "Estancia postquirúrgica de 24 a 72 h. Movilización temprana para prevenir trombosis.",
    equipos: [
      ["Cama bariátrica Hill-Rom Tri-Flex II", "Reacond.", 4, 120814.23],
      ["Monitor Welch Allyn Propaq LT", "Reacond.", 4, 50590.95],
      ["Sillón/mesa Midmark 626", "Nuevo", 1, 256588.63],
      ["Bomba de infusión Baxter Sigma Spectrum", "Reacond.", 4, 19593.08],
      ["Llamado de enfermería Smart Caregiver", "Nuevo", 1, 3843.10],
      ["Grúa Drive Medical bariátrica", "Nuevo", 1, 97970.33],
      ["Aspirador Drive Vacu-Aide 7325P-D", "Nuevo", 4, 7062.70],
    ],
  },
  rpbi: {
    titulo: "Manejo de RPBI",
    texto: "Circulación de servicio independiente: los residuos salen del quirófano por la parte posterior hacia el área de recolección y el almacén temporal, con salida directa al exterior. No cruza CEyE, áreas limpias ni sala de espera (NOM-087-SEMARNAT-SSA1-2002).",
  },
  limpio: {
    titulo: "Personal y material limpio",
    texto: "El personal entra desde la Sala de médicos por el corredor Conexión Qx – Sala de médicos. La CEyE entrega el material estéril por ventanillas transfer, sin salir al pasillo general.",
  },
  ceye: {
    titulo: "CEyE",
    texto: "Central de equipos y esterilización con ventanillas transfer hacia el corredor del quirófano. Su equipamiento (autoclave) se plantea para una etapa futura (Anexo 3 del documento).",
  },
  gases: {
    titulo: "Central de gases medicinales",
    texto: "Abastece O₂, CO₂ (laparoscopia), aire medicinal y vacío a quirófano, recuperación y hospitalización mediante tomas murales con conexión DISS.",
  },
  electrico: {
    titulo: "Suministro eléctrico",
    texto: "Cargas críticas: 6.2 a 8.5 kW (≈ 7.8 a 10.6 kVA con FP 0.8). Con 30–35 % de margen → planta de emergencia de 15 kVA con transferencia automática, más UPS para anestesia, monitoreo y torre de video (NOM-001-SEDE-2012, Art. 517). Acceso desde el exterior.",
  },
  farmacia: {
    titulo: "Farmacia",
    texto: "Control y suministro de medicamentos, junto al área de consulta y sanitarios.",
  },
  recepcion: {
    titulo: "Recepción y sala de espera",
    texto: "Control de ingreso de pacientes y acompañantes, con mobiliario dimensionado para obesidad grado III. A la derecha se proyecta el área de crecimiento: ala de injerto capilar.",
  },
};

const RESUMEN = {
  inversion: [
    ["Consultorio de valoración", 643791.07],
    ["Quirófano", 2216270.66],
    ["Recuperación (UCPA)", 744085.33],
    ["Hospitalización", 1150646.04],
  ],
  mantenimiento: 1476414.45,
  mixto: 455023.86,
  tipoCambio: "19.6127 MXN/USD (Banxico, 4 dic 2026)",
};
