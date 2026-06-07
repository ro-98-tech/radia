# RadIA — Sistema de Apoyo Clínico Basado en IA

> Prototipo desarrollado en 36 horas durante el hackathón **U-HACKS 2026** · UPIITA · IPN · Mayo 2026

---

## ¿Qué es RadIA?

Una plataforma web que ayuda a médicos a interpretar radiografías de tórax usando inteligencia artificial explicable. No reemplaza al médico — lo apoya.

El flujo es simple:
1. El médico sube una radiografía (o elige del dataset NIH)
2. Registra datos básicos del paciente: edad, síntomas, antecedentes
3. El sistema genera un análisis con heatmap y un asistente clínico conversacional

---

## Demo

Desplegado en Vercel → **[ver demo](#)** (https://radia-ecru.vercel.app/)

---

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | HTML5, CSS3, JavaScript (Vanilla ES6+) |
| IA / Asistente | Microsoft Copilot API + prompt engineering clínico |
| Visualización | Canvas API (heatmaps), CSS Grid, Flexbox |
| Persistencia | localStorage |
| Deploy | Vercel |
| Datasets | NIH Chest X-ray · PadChest · TCIA |

---

## Funcionalidades

- **Análisis de imagen** — 10 casos NIH con análisis y heatmap únicos por caso
- **Heatmap ajustable** — toggle on/off + slider de intensidad (10–90%)
- **Asistente RadIA** — chat clínico conectado a Copilot con system prompt especializado
- **Historial** — persistente por usuario, con detalle completo por estudio
- **Multi-usuario** — autenticación con registro dinámico (hasta 15 usuarios)
- **Fallback offline** — funciona sin conexión gracias a respuestas locales

---

## Equipo — Dream Team

| Nombre | Rol |
|--------|-----|
| David Rosas | Arquitectura & IA |
| Isaí Jiménez | Frontend & UX |
| Roberto Meléndez | Backend & Deploy |
| Fernando Villanueva | Documentación & QA |

---

## Ética y uso responsable

RadIA nunca emite diagnósticos definitivos. Todas las respuestas usan lenguaje probabilístico y el sistema siempre recuerda que el criterio final es del médico.

> *"Este análisis es únicamente una herramienta de apoyo y no sustituye la evaluación médica profesional."*

---

## Estado del proyecto

Prototipo funcional desarrollado en hackathón. No está pensado para uso clínico real.

Roadmap futuro documentado:
- Integración con Azure OpenAI GPT-4o Vision
- Backend Node.js + MongoDB
- Modelo de visión propio entrenado sobre NIH Chest X-ray
- Compatibilidad DICOM

---

*UPIITA · IPN · U-Hacks · Mayo 2026 · Uso exclusivamente educativo*
