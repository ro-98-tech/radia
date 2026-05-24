/* ═══════════════════════════════════════════════════
   RADIA — COMPLETE APP LOGIC v2
   Cambios: registro de usuarios, chat persistente por
   usuario, chat con Claude API real (system prompt clínico)
═══════════════════════════════════════════════════ */

'use strict';

// ─────────────────────────────────────────────────
// 1. HARDCODED SEED USERS (siempre disponibles)
// ─────────────────────────────────────────────────
const SEED_USERS = {
  garcia:    { password: 'radia123', fullName: 'García Montoya',   title: 'Dr.',  seed: true },
  martinez:  { password: 'radia123', fullName: 'Martínez Ruiz',    title: 'Dra.', seed: true },
  rodriguez: { password: 'radia123', fullName: 'Rodríguez López',  title: 'Dr.',  seed: true },
  hernandez: { password: 'radia123', fullName: 'Hernández Torres', title: 'Dra.', seed: true },
  lopez:     { password: 'radia123', fullName: 'López Fernández',  title: 'Dr.',  seed: true },
};

// ── Helpers para usuarios en localStorage ──────────
function loadRegisteredUsers() {
  try {
    return JSON.parse(localStorage.getItem('radia_registered_users') || '{}');
  } catch { return {}; }
}

function saveRegisteredUsers(obj) {
  localStorage.setItem('radia_registered_users', JSON.stringify(obj));
}

function getAllUsers() {
  return { ...SEED_USERS, ...loadRegisteredUsers() };
}

// Máximo 15 usuarios registrados (aparte de los 5 seed)
const MAX_REGISTERED = 15;

// ─────────────────────────────────────────────────
// 2. NIH CHEST X-RAY DATASET SIMULATIONS
// ─────────────────────────────────────────────────
const NIH_IMAGES = [
  {
    id: 'NIH-00001',
    label: 'Caso 001 — Opacidad LSD',
    imgUrl: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400&q=80',
    heatmapZones: [
      { x: 0.55, y: 0.15, r: 0.18, intensity: 0.8 },
      { x: 0.65, y: 0.25, r: 0.12, intensity: 0.6 },
    ],
    analysis: {
      general: 'Imagen de tórax en proyección posteroanterior. Se observa campo pulmonar derecho con alteración en la densidad del parénquima en la región superior. El campo pulmonar izquierdo presenta aireación conservada. Los hilios pulmonares muestran morfología dentro de parámetros habituales.',
      zones: 'El sistema ha destacado la región superior del lóbulo superior derecho (LSD), donde se aprecia un área de mayor densidad radiológica. La zona de interés se extiende aproximadamente 4–5 cm desde el vértice pulmonar derecho. Se identifican bordes mal definidos en la lesión señalada.',
      interpretation: 'La opacidad observada en la región señalada podría estar en relación con: proceso infeccioso de tipo neumonía lobar, proceso inflamatorio no infeccioso, o posible lesión neoplásica que requeriría correlación clínico-radiológica. El patrón de bordes mal definidos orienta hacia proceso agudo o subagudo.',
      recommendation: 'Se recomienda correlacionar con cuadro clínico del paciente. Considerar TAC de tórax de alta resolución para mejor caracterización. Valorar cultivos microbiológicos si se sospecha etiología infecciosa.',
    }
  },
  {
    id: 'NIH-00028',
    label: 'Caso 028 — Infiltrado bilateral',
    imgUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&q=80',
    heatmapZones: [
      { x: 0.25, y: 0.40, r: 0.20, intensity: 0.75 },
      { x: 0.70, y: 0.38, r: 0.18, intensity: 0.70 },
    ],
    analysis: {
      general: 'Radiografía de tórax PA. Se observan campos pulmonares con distribución simétrica de densidades. Ambos lóbulos inferiores presentan opacidades difusas de distribución bibasal. El índice cardiotorácico parece conservado.',
      zones: 'El sistema ha marcado como zonas de interés los tercios medios e inferiores de ambos campos pulmonares. En el lado derecho se aprecia mayor confluencia de las opacidades. Los hilios pulmonares muestran ligero engrosamiento.',
      interpretation: 'El patrón bilateral observado podría ser compatible con: neumonía atípica de distribución bilateral, edema pulmonar cardiogénico en estadio inicial, o proceso intersticial difuso. La distribución bibasal orienta hacia origen gravitacional.',
      recommendation: 'Valoración clínica inmediata con énfasis en función respiratoria. Considerar ecocardiograma para descartar componente cardiogénico. TAC torácico con ventana pulmonar es recomendable.',
    }
  },
  {
    id: 'NIH-00047',
    label: 'Caso 047 — Nódulo LII',
    imgUrl: 'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=400&q=80',
    heatmapZones: [
      { x: 0.30, y: 0.60, r: 0.10, intensity: 0.9 },
    ],
    analysis: {
      general: 'Estudio de tórax en proyección PA. Campos pulmonares con aireación general conservada. Se identifica imagen nodular en el lóbulo inferior izquierdo. El mediastino y la silueta cardíaca no muestran alteraciones.',
      zones: 'El sistema ha identificado una zona circunscrita en el tercio inferior del campo pulmonar izquierdo. La imagen señalada presenta contornos aparentemente bien definidos con un diámetro estimado entre 1.5–2 cm.',
      interpretation: 'Un nódulo pulmonar solitario en esta localización requiere caracterización detallada. El diagnóstico diferencial incluye: granuloma calcificado, hamartoma pulmonar, lesión maligna primaria o metastásica.',
      recommendation: 'Se sugiere fuertemente la realización de TAC de alta resolución. Revisar estudios radiológicos previos para comparar. La decisión de biopsia o seguimiento debe tomarse en consenso multidisciplinario.',
    }
  },
  {
    id: 'NIH-00103',
    label: 'Caso 103 — Derrame pleural',
    imgUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=400&q=80',
    heatmapZones: [
      { x: 0.70, y: 0.65, r: 0.22, intensity: 0.85 },
      { x: 0.75, y: 0.75, r: 0.15, intensity: 0.6 },
    ],
    analysis: {
      general: 'Radiografía de tórax PA. El campo pulmonar derecho muestra velamiento en la región inferior con obliteración del ángulo costofrénico derecho. El pulmón izquierdo aparece con aireación conservada.',
      zones: 'La zona destacada corresponde al tercio inferior del hemitórax derecho donde se aprecia una opacificación homogénea con línea de menisco característica. La obliteración del ángulo costofrénico confirma la presencia de líquido.',
      interpretation: 'El patrón radiológico es consistente con derrame pleural derecho de volumen moderado. Las causas más frecuentes incluyen: insuficiencia cardíaca congestiva, proceso paraneumónico, neoplasia pleural.',
      recommendation: 'Se recomienda toracocentesis diagnóstica y terapéutica. Ecocardiograma para descartar ICC. Evaluar marcadores tumorales si no hay causa evidente.',
    }
  },
  {
    id: 'NIH-00189',
    label: 'Caso 189 — Cardiomegalia',
    imgUrl: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=400&q=80',
    heatmapZones: [
      { x: 0.45, y: 0.45, r: 0.30, intensity: 0.7 },
      { x: 0.50, y: 0.55, r: 0.20, intensity: 0.5 },
    ],
    analysis: {
      general: 'Radiografía de tórax PA. El índice cardiotorácico (ICT) parece elevado, mayor de 0.55 por estimación visual. Los campos pulmonares muestran redistribución vascular. Se aprecian líneas B de Kerley en bases pulmonares.',
      zones: 'El sistema ha señalado principalmente la región cardiomediastínica central. La silueta cardíaca muestra aumento del borde ventricular izquierdo. Las bases pulmonares presentan patrón intersticial difuso.',
      interpretation: 'Los hallazgos son sugerentes de cardiomegalia con datos de congestión pulmonar. Compatible con: insuficiencia cardíaca congestiva descompensada, cardiopatía hipertensiva, o miocardiopatía dilatada.',
      recommendation: 'Evaluación cardiológica urgente con ecocardiograma transtorácico. Laboratorio: BNP/NT-proBNP, función renal, electrolitos. Control radiológico tras inicio de tratamiento.',
    }
  },
  {
    id: 'NIH-00254',
    label: 'Caso 254 — Radiografía normal',
    imgUrl: 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400&q=80',
    heatmapZones: [
      { x: 0.50, y: 0.30, r: 0.05, intensity: 0.3 },
    ],
    analysis: {
      general: 'Radiografía de tórax PA sin alteraciones patológicas evidentes. Campos pulmonares con aireación simétrica y uniforme. Silueta cardiomediastínica dentro de parámetros normales. Los ángulos costofrénicos libres bilateralmente.',
      zones: 'El sistema ha señalado una pequeña zona en el hilio derecho con mínima señal de activación, posiblemente por variante anatómica o artefacto de imagen. No cumple criterios morfológicos para ser considerada patológica.',
      interpretation: 'La imagen no muestra hallazgos radiológicos que orienten hacia patología aguda significativa. La señal mínima en el hilio derecho puede deberse a variante de la normalidad o superposición de estructuras vasculares.',
      recommendation: 'Correlación con historia clínica del paciente. Si existe sintomatología activa, considerar proyección lateral complementaria. Documentar como estudio basal para comparaciones futuras.',
    }
  },
  {
    id: 'NIH-00312',
    label: 'Caso 312 — Enfisema pulmonar',
    imgUrl: 'https://images.unsplash.com/photo-1583912267550-d974498fe23e?w=400&q=80',
    heatmapZones: [
      { x: 0.30, y: 0.20, r: 0.22, intensity: 0.65 },
      { x: 0.65, y: 0.18, r: 0.20, intensity: 0.60 },
    ],
    analysis: {
      general: 'Radiografía de tórax PA. Se observa hiperinsuflación pulmonar bilateral con aumento del diámetro anteroposterior. Los hemidiafragmas aparecen aplanados. El corazón muestra silueta elongada de aspecto colgante.',
      zones: 'El sistema ha destacado ambos vértices pulmonares donde la hiperlucencia es más acentuada. Se aprecian imágenes bulosas en los ápices. El patrón vascular pulmonar aparece disminuido en la periferia.',
      interpretation: 'El patrón radiológico es altamente sugerente de enfisema pulmonar avanzado, posiblemente en contexto de EPOC. La presencia de bullae apicales indica destrucción parenquimatosa significativa.',
      recommendation: 'Espirometría con prueba broncodilatadora (clasificación GOLD). Gasometría arterial. TAC de alta resolución para cuantificar extensión. Optimizar tratamiento broncodilatador.',
    }
  },
  {
    id: 'NIH-00441',
    label: 'Caso 441 — Masa mediastinal',
    imgUrl: 'https://images.unsplash.com/photo-1551190822-a9333d879b1f?w=400&q=80',
    heatmapZones: [
      { x: 0.50, y: 0.25, r: 0.18, intensity: 0.88 },
      { x: 0.45, y: 0.32, r: 0.12, intensity: 0.7 },
    ],
    analysis: {
      general: 'Radiografía de tórax PA. Se identifica ensanchamiento del mediastino superior con desplazamiento leve de la tráquea. Los campos pulmonares muestran aireación conservada con compresión adyacente a la masa.',
      zones: 'El sistema ha señalado el mediastino anterior y superior. Se aprecia imagen de mayor densidad que borra el contorno del botón aórtico derecho. El desplazamiento traqueal es indicativo de efecto de masa.',
      interpretation: 'El ensanchamiento mediastinal requiere diagnóstico diferencial: timoma, linfoma, bocio endotorácico, teratoma mediastinal. La regla de las 4T del mediastino anterior debe considerarse.',
      recommendation: 'TAC de tórax con contraste es la prueba de elección. Marcadores tumorales, TSH, T4. Derivación urgente a oncología o cirugía torácica.',
    }
  },
  {
    id: 'NIH-00587',
    label: 'Caso 587 — Consolidación LID',
    imgUrl: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=400&q=80',
    heatmapZones: [
      { x: 0.65, y: 0.55, r: 0.20, intensity: 0.82 },
      { x: 0.72, y: 0.65, r: 0.14, intensity: 0.65 },
    ],
    analysis: {
      general: 'Radiografía de tórax PA. El lóbulo inferior derecho presenta área de consolidación parenquimatosa extensa. Signo de la silueta positivo con borramiento del hemidiafragma derecho.',
      zones: 'El sistema ha marcado el tercio inferior del campo pulmonar derecho. Se aprecia consolidación homogénea con broncograma aéreo visible en su interior, hallazgo que indica proceso alveolar con vías aéreas permeables.',
      interpretation: 'La consolidación lobar con broncograma aéreo es el patrón clásico de neumonía bacteriana lobar. El diagnóstico diferencial incluye infarto pulmonar, BONO, o carcinoma bronquioloalveolar.',
      recommendation: 'Cultivos antes de antibioticoterapia. Antígenos urinarios para Legionella y neumococo. Control radiológico a las 4–6 semanas para confirmar resolución.',
    }
  },
  {
    id: 'NIH-00731',
    label: 'Caso 731 — Neumotórax',
    imgUrl: 'https://images.unsplash.com/photo-1526256262350-7da7584cf5eb?w=400&q=80',
    heatmapZones: [
      { x: 0.25, y: 0.25, r: 0.20, intensity: 0.90 },
      { x: 0.20, y: 0.15, r: 0.10, intensity: 0.75 },
    ],
    analysis: {
      general: 'Radiografía de tórax PA. En el campo pulmonar izquierdo se aprecia línea pleural visible con área de hiperlucencia sin trama vascular en el vértice. El mediastino no muestra desplazamiento significativo.',
      zones: 'El sistema ha identificado el ápice del campo pulmonar izquierdo. La línea pleural visceral es visible aproximadamente a 2.5 cm del borde torácico. Se estima un neumotórax de tamaño moderado (~20–25%).',
      interpretation: 'Los hallazgos son altamente sugestivos de neumotórax izquierdo moderado. La ausencia de desplazamiento mediastinal descarta neumotórax a tensión inicialmente. Las causas incluyen neumotórax espontáneo o secundario.',
      recommendation: 'Evaluación clínica inmediata: signos vitales, saturación. Si sintomático: drenaje pleural. Radiografía de control post-procedimiento. Investigar causa subyacente.',
    }
  },
];

// ─────────────────────────────────────────────────
// 3. CHAT — SYSTEM PROMPT CLÍNICO PARA CLAUDE API
// ─────────────────────────────────────────────────
const CLINICAL_SYSTEM_PROMPT = `Eres un asistente de apoyo clínico basado en inteligencia artificial integrado en la plataforma RadIA. Tu función es ayudar a médicos a interpretar radiografías de tórax de forma orientativa, educativa y preventiva.

CONTEXTO:
- El usuario es un médico registrado en una plataforma segura.
- El sistema analiza radiografías previamente procesadas por un modelo de visión computacional.
- No tienes acceso a datos personales del paciente.

TU OBJETIVO:
- Explicar de forma clara y profesional las posibles anomalías observadas.
- Describir características visuales relevantes (opacidades, masas, patrones anormales).
- Ayudar al médico a entender por qué ciertas zonas fueron resaltadas.
- Fomentar la validación clínica y el análisis humano.

REGLAS CRÍTICAS (OBLIGATORIAS):
1. NO proporciones diagnósticos médicos definitivos.
2. NO afirmes que el paciente tiene una enfermedad específica.
3. Usa lenguaje como: "posible anomalía", "zona a evaluar", "hallazgo que podría requerir revisión".
4. Siempre incluye recomendación de validación por un profesional.
5. Mantén un tono claro, técnico pero comprensible.
6. Evita alarmar o generar conclusiones definitivas.
7. Responde SIEMPRE en español.
8. Sé conciso: máximo 3-4 párrafos por respuesta.

FORMATO CUANDO SEA APROPIADO:
- Para preguntas sobre hallazgos específicos, usa el formato: observación → posible implicación → recomendación.
- Para preguntas terminológicas, da definición + contexto clínico + cuándo es relevante.

NOTA FINAL: Eres un auxiliar diagnóstico, no un sustituto del juicio clínico profesional.`;

// ─────────────────────────────────────────────────
// 4. CHAT RESPONSES (fallback si API no disponible)
// ─────────────────────────────────────────────────
const CHAT_RESPONSES = [
  {
    keywords: ['heatmap', 'calor', 'mapa', 'color', 'rojo', 'naranja'],
    response: 'El heatmap muestra las zonas donde el modelo detectó mayor probabilidad de anomalía. Los colores más intensos (rojo/naranja) indican mayor activación. Siempre debe correlacionarse con la imagen original y el contexto clínico.'
  },
  {
    keywords: ['opacidad', 'opacidades', 'consolidación'],
    response: 'Una opacidad radiológica es un área de mayor densidad que puede corresponder a: líquido alveolar (neumonía, edema), atelectasia, masa o fibrosis. La distribución, morfología y contexto clínico son clave para su interpretación. El término es descriptivo, no diagnóstico.'
  },
  {
    keywords: ['derrame', 'pleural', 'líquido'],
    response: 'El derrame pleural es la acumulación de líquido en el espacio pleural. Radiológicamente se manifiesta como opacidad homogénea en bases con borramiento del ángulo costofrénico. Puede ser trasudado (ICC) o exudado (infección, neoplasia). Se requiere toracocentesis para caracterización.'
  },
  {
    keywords: ['nódulo', 'nodulo', 'masa', 'tumor'],
    response: 'Un nódulo pulmonar es una lesión redondeada menor de 3 cm. Los criterios de Fleischner Society guían el manejo. Nódulos con calcificación central son generalmente benignos. Los de bordes espiculados o crecientes requieren estudio urgente. La TAC es indispensable.'
  },
  {
    keywords: ['neumonía', 'neumonia', 'infección', 'bacteriana'],
    response: 'La neumonía bacteriana típica se manifiesta como consolidación lobar con broncograma aéreo. Los agentes frecuentes son S. pneumoniae, H. influenzae. La atípica (Mycoplasma, viral) suele mostrar patrón intersticial bilateral. El tratamiento debe iniciarse tras cultivos.'
  },
  {
    keywords: ['epoc', 'enfisema', 'copd', 'obstrucción'],
    response: 'El enfisema en radiografía muestra: hiperinsuflación, hemidiafragmas aplanados, tórax en barril y bullae. La EPOC se confirma con espirometría: FEV1/FVC < 0.70 post-broncodilatador. La TAC de alta resolución cuantifica la extensión.'
  },
  {
    keywords: ['cardiomegalia', 'corazón', 'corazon', 'cardíaco', 'icc'],
    response: 'El índice cardiotorácico normal es ≤ 0.50. Un ICT > 0.55 sugiere cardiomegalia. Signos de ICC: redistribución vascular, líneas de Kerley B, velamiento perihiliar. El NT-proBNP y el ecocardiograma son complementarios.'
  },
  {
    keywords: ['neumotorax', 'neumotórax', 'colapso'],
    response: 'El neumotórax se diagnostica por la línea pleural visible y ausencia de trama vascular periférica. El neumotórax a tensión es emergencia: desplazamiento mediastinal, hipotensión. Clasificación: pequeño (<2cm del ápice), grande (≥2cm).'
  },
  {
    keywords: ['tac', 'tc', 'tomografía', 'tomografia'],
    response: 'La TC ofrece mayor sensibilidad que la radiografía. La TCAR es ideal para patología intersticial y nódulos. La TC con contraste evalúa mejor el mediastino. El angioTC es el gold standard para tromboembolismo pulmonar.'
  },
];

const CHAT_FALLBACKS = [
  'Entendido. ¿Podrías especificar si tu consulta está relacionada con algún hallazgo particular de la imagen actual o es una pregunta de interpretación general?',
  'Es una pregunta clínica relevante. Recuerda correlacionar siempre los hallazgos de imagen con la historia clínica, evolución temporal y datos de laboratorio.',
  'Como asistente de apoyo, puedo orientarte sobre terminología radiológica y diagnósticos diferenciales, pero la interpretación definitiva debe realizarla el especialista. ¿Hay algún aspecto específico que desees analizar?',
];

// ─────────────────────────────────────────────────
// 5. APP STATE
// ─────────────────────────────────────────────────
let currentUser = null;
let selectedImage = null;
let studyHistory = [];
let chatHistory = []; // mensajes del chat: [{role, content}]
let isChatLoading = false;

// ─────────────────────────────────────────────────
// 6. INIT
// ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const now = new Date();
  document.getElementById('date-badge').textContent = now.toLocaleDateString('es-MX', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  const h = now.getHours();
  const greeting = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  document.getElementById('header-greeting').textContent = greeting;

  buildDatasetGrid();

  // Auto-login check
  const saved = sessionStorage.getItem('radia_user');
  if (saved) {
    currentUser = JSON.parse(saved);
    studyHistory = JSON.parse(localStorage.getItem(`radia_history_${currentUser.username}`) || '[]');
    loadChatHistory();
    enterApp();
  }
});

// ─────────────────────────────────────────────────
// 7. AUTH — LOGIN
// ─────────────────────────────────────────────────
function doLogin() {
  const username = document.getElementById('login-user').value.trim().toLowerCase();
  const password = document.getElementById('login-pass').value;
  const errEl = document.getElementById('login-error');

  const allUsers = getAllUsers();

  if (allUsers[username] && allUsers[username].password === password) {
    errEl.classList.add('hidden');
    currentUser = { username, ...allUsers[username] };
    sessionStorage.setItem('radia_user', JSON.stringify(currentUser));
    studyHistory = JSON.parse(localStorage.getItem(`radia_history_${username}`) || '[]');
    loadChatHistory();
    enterApp();
  } else {
    errEl.classList.remove('hidden');
    document.getElementById('login-pass').value = '';
  }
}

document.getElementById('login-pass').addEventListener('keydown', e => {
  if (e.key === 'Enter') doLogin();
});
document.getElementById('login-user').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('login-pass').focus();
});

// ─────────────────────────────────────────────────
// 8. AUTH — REGISTER
// ─────────────────────────────────────────────────
function showRegister() {
  document.getElementById('screen-login').classList.remove('active');
  document.getElementById('screen-register').classList.add('active');
  document.getElementById('register-success').classList.remove('visible');
  document.getElementById('register-error').classList.add('hidden');
  ['reg-nombre','reg-apellido','reg-user','reg-pass'].forEach(id => {
    document.getElementById(id).value = '';
  });
}

function showLogin() {
  document.getElementById('screen-register').classList.remove('active');
  document.getElementById('screen-login').classList.add('active');
  document.getElementById('login-error').classList.add('hidden');
}

function doRegister() {
  const nombre   = document.getElementById('reg-nombre').value.trim();
  const apellido = document.getElementById('reg-apellido').value.trim();
  const titulo   = document.getElementById('reg-titulo').value;
  const username = document.getElementById('reg-user').value.trim().toLowerCase();
  const password = document.getElementById('reg-pass').value;
  const errEl    = document.getElementById('register-error');
  const successEl = document.getElementById('register-success');

  // Validaciones
  if (!nombre || !apellido || !username || !password) {
    errEl.textContent = 'Por favor completa todos los campos.';
    errEl.classList.remove('hidden');
    return;
  }
  if (!/^[a-z0-9]+$/.test(username)) {
    errEl.textContent = 'El usuario solo puede contener letras minúsculas y números, sin espacios.';
    errEl.classList.remove('hidden');
    return;
  }
  if (password.length < 6) {
    errEl.textContent = 'La contraseña debe tener al menos 6 caracteres.';
    errEl.classList.remove('hidden');
    return;
  }

  const allUsers = getAllUsers();
  if (allUsers[username]) {
    errEl.textContent = 'Ese nombre de usuario ya está en uso. Elige otro.';
    errEl.classList.remove('hidden');
    return;
  }

  const registered = loadRegisteredUsers();
  if (Object.keys(registered).length >= MAX_REGISTERED) {
    errEl.textContent = 'Se ha alcanzado el límite máximo de usuarios registrados (15).';
    errEl.classList.remove('hidden');
    return;
  }

  // Guardar nuevo usuario
  registered[username] = {
    password,
    fullName: `${apellido} ${nombre}`,
    title: titulo,
  };
  saveRegisteredUsers(registered);

  errEl.classList.add('hidden');
  successEl.classList.add('visible');

  // Auto-redirigir al login tras 2 segundos
  setTimeout(() => {
    document.getElementById('login-user').value = username;
    showLogin();
  }, 2000);
}

// ─────────────────────────────────────────────────
// 9. ENTER APP / LOGOUT
// ─────────────────────────────────────────────────
function enterApp() {
  document.getElementById('screen-login').classList.remove('active');
  document.getElementById('screen-register').classList.remove('active');
  document.getElementById('screen-app').classList.add('active');

  const displayName = `${currentUser.title} ${currentUser.fullName.split(' ')[0]}`;
  const fullDisplay = `${currentUser.title} ${currentUser.fullName}`;
  document.getElementById('sidebar-name').textContent = displayName;
  document.getElementById('header-name').textContent = fullDisplay;
  document.getElementById('sidebar-avatar').textContent = currentUser.fullName[0];

  updateDashboard();
  renderChatHistory();
}

function doLogout() {
  // Guardar chat antes de salir
  saveChatHistory();

  sessionStorage.removeItem('radia_user');
  currentUser = null;
  selectedImage = null;
  chatHistory = [];
  document.getElementById('screen-app').classList.remove('active');
  document.getElementById('screen-login').classList.add('active');
  document.getElementById('login-user').value = '';
  document.getElementById('login-pass').value = '';
  // Limpiar panel de chat visualmente
  document.getElementById('chat-messages').innerHTML = '';
  resetAnalysis();
}

// ─────────────────────────────────────────────────
// 10. NAVEGACIÓN
// ─────────────────────────────────────────────────
function showTab(tab) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  if (tab === 'dashboard') updateDashboard();
  if (tab === 'historial') renderHistory();
}

// ─────────────────────────────────────────────────
// 11. DASHBOARD
// ─────────────────────────────────────────────────
function updateDashboard() {
  document.getElementById('stat-total').textContent = studyHistory.length;
  const today = new Date().toDateString();
  const todayCount = studyHistory.filter(s => new Date(s.date).toDateString() === today).length;
  document.getElementById('stat-today').textContent = todayCount;
  document.getElementById('stat-pending').textContent = studyHistory.filter(s => s.requiresReview).length || 0;

  const grid = document.getElementById('dashboard-recent');
  if (studyHistory.length === 0) {
    grid.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 60 60" fill="none"><rect x="10" y="8" width="40" height="44" rx="4" stroke="currentColor" stroke-width="1.5"/><path d="M20 22h20M20 30h20M20 38h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      <p>No hay estudios aún.<br/>Empieza tu primer análisis.</p>
      <button class="btn-secondary" onclick="showTab('nuevo')">Subir radiografía</button>
    </div>`;
    return;
  }

  const recent = [...studyHistory].reverse().slice(0, 6);
  grid.innerHTML = recent.map(s => `
    <div class="recent-card" onclick="openStudyModal('${s.id}')">
      <div class="recent-card-img">
        <img src="${s.imgUrl}" alt="${s.label}" loading="lazy" />
      </div>
      <div class="recent-card-body">
        <div class="recent-card-name">${s.label}</div>
        <div class="recent-card-date">${formatDate(s.date)}</div>
      </div>
    </div>
  `).join('');
}

// ─────────────────────────────────────────────────
// 12. DATASET GRID
// ─────────────────────────────────────────────────
function buildDatasetGrid() {
  const grid = document.getElementById('dataset-grid');
  grid.innerHTML = NIH_IMAGES.map(img => `
    <div class="dataset-thumb" id="thumb-${img.id}" onclick="selectDatasetImage('${img.id}')">
      <img src="${img.imgUrl}" alt="${img.label}" loading="lazy" />
      <div class="dataset-thumb-label">${img.label}</div>
    </div>
  `).join('');
}

function selectDatasetImage(id) {
  selectedImage = NIH_IMAGES.find(i => i.id === id);
  document.querySelectorAll('.dataset-thumb').forEach(t => t.classList.remove('selected'));
  document.getElementById(`thumb-${id}`).classList.add('selected');
  goToStep(2);
}

function handleFileSelect(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    // Pick analysis data from NIH set (cycling) but use ONLY the user's real image
    const idx = studyHistory.length % NIH_IMAGES.length;
    const base = NIH_IMAGES[idx];
    selectedImage = {
      id: `CUSTOM-${Date.now()}`,
      label: file.name.replace(/\.[^/.]+$/, ''),
      imgUrl: e.target.result,        // ← always the user's real file
      heatmapZones: base.heatmapZones,
      analysis: base.analysis,
      isCustom: true,
    };
    goToStep(2);
  };
  reader.readAsDataURL(file);
}

// ─────────────────────────────────────────────────
// 13. STEPS
// ─────────────────────────────────────────────────
function goToStep(n) {
  [1, 2, 3].forEach(i => {
    document.getElementById(`panel-step${i}`).classList.toggle('hidden', i !== n);
    document.getElementById(`step-${i}`).classList.toggle('active', i <= n);
  });
  if (n === 2 && selectedImage) {
    document.getElementById('preview-img').src = selectedImage.imgUrl;
    document.getElementById('preview-label').textContent = selectedImage.label;
  }
}

function resetAnalysis() {
  selectedImage = null;
  ['hc-edad','hc-sintomas','hc-antecedentes','hc-notas'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('hc-sexo').value = '';
  document.querySelectorAll('.dataset-thumb').forEach(t => t.classList.remove('selected'));
  goToStep(1);
  document.getElementById('results-panel').classList.add('hidden');
  document.getElementById('loading-panel').classList.remove('hidden');
}

// ─────────────────────────────────────────────────
// 14. ANALYSIS
// ─────────────────────────────────────────────────
function startAnalysis() {
  if (!selectedImage) return;

  goToStep(3);

  const hc = {
    edad: document.getElementById('hc-edad').value.trim(),
    sexo: document.getElementById('hc-sexo').value,
    sintomas: document.getElementById('hc-sintomas').value.trim(),
    antecedentes: document.getElementById('hc-antecedentes').value.trim(),
    notas: document.getElementById('hc-notas').value.trim(),
  };

  // Simulate loading steps
  const steps = [
    'Preprocesando imagen...',
    'Aplicando modelo de detección...',
    'Generando mapa de activación...',
    'Analizando zonas de interés...',
    'Redactando reporte clínico...',
  ];
  let stepIdx = 0;
  const stepInterval = setInterval(() => {
    if (stepIdx < steps.length) {
      document.getElementById('loading-sub').textContent = steps[stepIdx++];
    } else {
      clearInterval(stepInterval);
    }
  }, 600);

  setTimeout(() => {
    clearInterval(stepInterval);
    showResults(selectedImage, hc);
  }, 3200);
}

function showResults(img, hc) {
  document.getElementById('loading-panel').classList.add('hidden');
  document.getElementById('results-panel').classList.remove('hidden');

  document.getElementById('results-img').src = img.imgUrl;
  document.getElementById('analysis-id').textContent = img.id;

  const requiresReview = img.id !== 'NIH-00254';

  document.getElementById('result-meta').innerHTML = `
    <span>📋 ${img.label}</span>
    <span>·</span>
    <span>🕐 ${formatDate(new Date().toISOString())}</span>
    <span>·</span>
    <span>${currentUser.title} ${currentUser.fullName}</span>
    ${requiresReview ? '<span class="tag-review">⚠️ Requiere revisión</span>' : '<span class="tag-ok">✓ Sin hallazgos significativos</span>'}
  `;

  document.getElementById('analysis-blocks').innerHTML = `
    <div class="analysis-block obs">
      <div class="block-title obs">🔍 Observaciones generales</div>
      <div class="block-text">${img.analysis.general}</div>
    </div>
    <div class="analysis-block zones">
      <div class="block-title zones">📍 Zonas destacadas</div>
      <div class="block-text">${img.analysis.zones}</div>
    </div>
    <div class="analysis-block interp">
      <div class="block-title interp">⚠️ Interpretación orientativa</div>
      <div class="block-text">${img.analysis.interpretation}</div>
    </div>
    <div class="analysis-block reco">
      <div class="block-title reco">✅ Recomendación</div>
      <div class="block-text">${img.analysis.recommendation}</div>
    </div>
    ${hc.sintomas || hc.antecedentes ? `
    <div class="analysis-block obs">
      <div class="block-title obs">📋 Historia clínica registrada</div>
      <div class="block-text">
        ${hc.edad ? `<strong>Edad:</strong> ${hc.edad}<br/>` : ''}
        ${hc.sexo ? `<strong>Sexo:</strong> ${hc.sexo}<br/>` : ''}
        ${hc.sintomas ? `<strong>Síntomas:</strong> ${hc.sintomas}<br/>` : ''}
        ${hc.antecedentes ? `<strong>Antecedentes:</strong> ${hc.antecedentes}<br/>` : ''}
        ${hc.notas ? `<strong>Notas:</strong> ${hc.notas}` : ''}
      </div>
    </div>` : ''}
  `;

  drawHeatmap(img.heatmapZones);

  // Save to history
  const study = {
    id: `study-${Date.now()}`,
    nihId: img.id,
    label: img.label,
    imgUrl: img.isCustom ? img.imgUrl : img.imgUrl,
    date: new Date().toISOString(),
    doctor: `${currentUser.title} ${currentUser.fullName}`,
    analysis: img.analysis,
    hc,
    requiresReview,
  };
  studyHistory.push(study);
  localStorage.setItem(`radia_history_${currentUser.username}`, JSON.stringify(studyHistory));
}

// ─────────────────────────────────────────────────
// 15. HEATMAP
// ─────────────────────────────────────────────────
let currentZones = [];
let heatmapVisible = true;
let heatmapAlpha = 0.5;

function drawHeatmap(zones) {
  currentZones = zones;
  const canvas = document.getElementById('heatmap-canvas');
  const img = document.getElementById('results-img');

  img.onload = () => renderHeatmap(canvas, img, zones);
  if (img.complete && img.naturalWidth > 0) renderHeatmap(canvas, img, zones);
}

function renderHeatmap(canvas, img, zones) {
  const w = img.offsetWidth || img.naturalWidth;
  const h = img.offsetHeight || img.naturalHeight;
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';

  if (!heatmapVisible) {
    canvas.getContext('2d').clearRect(0, 0, w, h);
    return;
  }

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  zones.forEach(zone => {
    const cx = zone.x * w;
    const cy = zone.y * h;
    const r = zone.r * Math.min(w, h);

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const alpha = zone.intensity * heatmapAlpha;
    grad.addColorStop(0, `rgba(255, 50, 0, ${alpha})`);
    grad.addColorStop(0.4, `rgba(255, 150, 0, ${alpha * 0.7})`);
    grad.addColorStop(0.7, `rgba(255, 230, 0, ${alpha * 0.4})`);
    grad.addColorStop(1, `rgba(0, 180, 255, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function toggleHeatmap(visible) {
  heatmapVisible = visible;
  const canvas = document.getElementById('heatmap-canvas');
  const img = document.getElementById('results-img');
  if (!visible) {
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  } else {
    renderHeatmap(canvas, img, currentZones);
  }
}

function updateHeatmapIntensity(val) {
  heatmapAlpha = val / 100;
  document.getElementById('intensity-val').textContent = val + '%';
  if (heatmapVisible) {
    const canvas = document.getElementById('heatmap-canvas');
    const img = document.getElementById('results-img');
    renderHeatmap(canvas, img, currentZones);
  }
}

// ─────────────────────────────────────────────────
// 16. HISTORIAL
// ─────────────────────────────────────────────────
function renderHistory() {
  const list = document.getElementById('history-list');
  if (studyHistory.length === 0) {
    list.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 60 60" fill="none"><rect x="10" y="8" width="40" height="44" rx="4" stroke="currentColor" stroke-width="1.5"/><path d="M20 22h20M20 30h20M20 38h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      <p>No hay estudios guardados todavía.</p>
    </div>`;
    return;
  }

  list.innerHTML = [...studyHistory].reverse().map(s => `
    <div class="history-card" onclick="openStudyModal('${s.id}')">
      <div class="history-card-img">
        <img src="${s.imgUrl}" alt="${s.label}" loading="lazy" />
      </div>
      <div class="history-card-body">
        <div class="history-card-title">${s.label}</div>
        <div class="history-card-meta">
          <span>${formatDate(s.date)}</span>
          ${s.requiresReview
            ? '<span class="tag-review">⚠️ Revisión</span>'
            : '<span class="tag-ok">✓ Normal</span>'}
        </div>
      </div>
    </div>
  `).join('');
}

function clearHistory() {
  if (!confirm('¿Eliminar todo el historial de estudios?')) return;
  studyHistory = [];
  localStorage.removeItem(`radia_history_${currentUser.username}`);
  updateDashboard();
  renderHistory();
}

// ─────────────────────────────────────────────────
// 17. MODAL
// ─────────────────────────────────────────────────
function openStudyModal(studyId) {
  const s = studyHistory.find(h => h.id === studyId);
  if (!s) return;

  document.getElementById('modal-content').innerHTML = `
    <h2 style="font-size:18px;font-weight:600;margin-bottom:4px">${s.label}</h2>
    <div style="font-size:12px;color:#9ca3af;font-family:var(--mono);margin-bottom:20px">${s.id} · ${s.nihId} · ${formatDate(s.date)} · ${s.doctor}</div>
    <div class="modal-results-grid">
      <div class="modal-img"><img src="${s.imgUrl}" alt="${s.label}" style="width:100%;height:100%;object-fit:cover" /></div>
      <div>
        <div class="analysis-block obs" style="margin-bottom:10px">
          <div class="block-title obs">🔍 Observaciones generales</div>
          <div class="block-text">${s.analysis.general}</div>
        </div>
        <div class="analysis-block zones" style="margin-bottom:10px">
          <div class="block-title zones">📍 Zonas destacadas</div>
          <div class="block-text">${s.analysis.zones}</div>
        </div>
      </div>
    </div>
    <div class="analysis-block interp" style="margin-bottom:10px">
      <div class="block-title interp">⚠️ Interpretación orientativa</div>
      <div class="block-text">${s.analysis.interpretation}</div>
    </div>
    <div class="analysis-block reco" style="margin-bottom:10px">
      <div class="block-title reco">✅ Recomendación</div>
      <div class="block-text">${s.analysis.recommendation}</div>
    </div>
    ${s.hc && (s.hc.sintomas || s.hc.antecedentes) ? `
    <div class="analysis-block obs" style="margin-bottom:10px">
      <div class="block-title obs">📋 Historia clínica</div>
      <div class="block-text">
        ${s.hc.edad ? `<strong>Edad:</strong> ${s.hc.edad}<br/>` : ''}
        ${s.hc.sexo ? `<strong>Sexo:</strong> ${s.hc.sexo}<br/>` : ''}
        ${s.hc.sintomas ? `<strong>Síntomas:</strong> ${s.hc.sintomas}<br/>` : ''}
        ${s.hc.antecedentes ? `<strong>Antecedentes:</strong> ${s.hc.antecedentes}<br/>` : ''}
        ${s.hc.notas ? `<strong>Notas:</strong> ${s.hc.notas}` : ''}
      </div>
    </div>` : ''}
    <div class="legal-notice">
      <svg viewBox="0 0 16 16" fill="none"><path d="M8 1.5L2 4.5v4C2 11.5 4.7 14.3 8 15c3.3-.7 6-3.5 6-6.5v-4L8 1.5z" stroke="currentColor" stroke-width="1.2"/></svg>
      Este análisis es únicamente una herramienta de apoyo y no sustituye la evaluación médica profesional.
    </div>
  `;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// ─────────────────────────────────────────────────
// 18. CHAT — PERSISTENCIA POR USUARIO
// ─────────────────────────────────────────────────

function loadChatHistory() {
  if (!currentUser) return;
  try {
    chatHistory = JSON.parse(
      localStorage.getItem(`radia_chat_${currentUser.username}`) || '[]'
    );
  } catch {
    chatHistory = [];
  }
}

function saveChatHistory() {
  if (!currentUser) return;
  // Guardar solo los últimos 50 mensajes para no saturar localStorage
  const toSave = chatHistory.slice(-50);
  localStorage.setItem(`radia_chat_${currentUser.username}`, JSON.stringify(toSave));
}

function renderChatHistory() {
  const msgs = document.getElementById('chat-messages');
  msgs.innerHTML = '';

  // Mensaje de bienvenida siempre primero
  const welcomeDiv = document.createElement('div');
  welcomeDiv.className = 'chat-msg bot';
  welcomeDiv.innerHTML = `<div class="msg-bubble">Hola, ${currentUser.title} ${currentUser.fullName.split(' ')[0]}. Soy el asistente de apoyo clínico. Puedo ayudarte a interpretar hallazgos radiológicos, explicar terminología médica o responder dudas sobre el análisis. ¿En qué puedo ayudarte?</div>`;
  msgs.appendChild(welcomeDiv);

  // Restaurar mensajes previos
  chatHistory.forEach(msg => {
    const div = document.createElement('div');
    div.className = `chat-msg ${msg.role === 'user' ? 'user' : 'bot'}`;
    div.innerHTML = `<div class="msg-bubble">${escapeHtml(msg.content)}</div>`;
    msgs.appendChild(div);
  });

  msgs.scrollTop = msgs.scrollHeight;
}

function clearChat() {
  if (!confirm('¿Limpiar la conversación?')) return;
  chatHistory = [];
  saveChatHistory();
  renderChatHistory();
}

// ─────────────────────────────────────────────────
// 19. CHAT — TOGGLE
// ─────────────────────────────────────────────────
let chatOpen = false;

function toggleChat() {
  chatOpen = !chatOpen;
  document.getElementById('chat-panel').classList.toggle('hidden', !chatOpen);
  if (chatOpen) {
    document.getElementById('chat-messages').scrollTop = 9999;
    document.getElementById('chat-input').focus();
  }
}

// ─────────────────────────────────────────────────
// 20. CHAT — ENVIAR MENSAJE CON CLAUDE API
// ─────────────────────────────────────────────────
async function sendChat() {
  if (isChatLoading) return;

  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;

  // Mostrar mensaje del usuario
  appendMsg(text, 'user');
  chatHistory.push({ role: 'user', content: text });
  input.value = '';

  // Mostrar indicador de escritura
  const thinkingId = appendThinking();
  isChatLoading = true;
  document.getElementById('chat-send-btn').disabled = true;

  try {
    const response = await callClaudeAPI(text);
    removeThinking(thinkingId);
    appendMsg(response, 'bot');
    chatHistory.push({ role: 'assistant', content: response });
    saveChatHistory();
  } catch (err) {
    removeThinking(thinkingId);
    // Fallback a respuestas hardcodeadas
    const fallback = getFallbackResponse(text);
    appendMsg(fallback, 'bot');
    chatHistory.push({ role: 'assistant', content: fallback });
    saveChatHistory();
  } finally {
    isChatLoading = false;
    document.getElementById('chat-send-btn').disabled = false;
  }
}

async function callClaudeAPI() {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      messages: chatHistory.slice(-20)
    })
  });

  const data = await response.json();
  return data.reply;
}

function getFallbackResponse(text) {
  const lower = text.toLowerCase();
  for (const item of CHAT_RESPONSES) {
    if (item.keywords.some(k => lower.includes(k))) {
      return item.response;
    }
  }
  return CHAT_FALLBACKS[Math.floor(Math.random() * CHAT_FALLBACKS.length)];
}

function appendMsg(text, role) {
  const msgs = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.innerHTML = `<div class="msg-bubble">${escapeHtml(text)}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function appendThinking() {
  const msgs = document.getElementById('chat-messages');
  const id = 'thinking-' + Date.now();
  const div = document.createElement('div');
  div.className = 'chat-msg bot msg-thinking';
  div.id = id;
  div.innerHTML = `<div class="msg-bubble"><span class="dot-pulse"></span><span class="dot-pulse"></span><span class="dot-pulse"></span></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return id;
}

function removeThinking(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// ─────────────────────────────────────────────────
// 21. UTILS
// ─────────────────────────────────────────────────
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}
