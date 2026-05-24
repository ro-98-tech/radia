export default async function handler(req, res) {

  // ✅ Solo POST
  if (req.method !== 'POST') {
    return res.status(405).json({ reply: 'Method not allowed' });
  }

  const apiKey = process.env.GROQ_API_KEY;

  // 🔐 Verificar API key
  if (!apiKey) {
    return res.status(500).json({
      reply: "GROQ_API_KEY no configurada en el servidor"
    });
  }

  // 🧠 System prompt optimizado (más corto y preciso)
  const systemPrompt = `
Eres RadIA, asistente clínico de radiología.
REGLAS:
- Responde SOLO en español.
- Enfócate en radiografías de tórax.
- NO des diagnósticos definitivos.
- Sé directo y profesional (máx 2 párrafos).
- Evita conversación casual.

IMPORTANTE:
- Si el mensaje es basura o no tiene sentido, responde:
  "Consulta no válida. Describe hallazgos clínicos o dudas radiológicas."

FORMATO:
Observación → Interpretación → Recomendación breve.
`;

  try {
    const { messages } = req.body;

    // ✅ validar formato
    if (!Array.isArray(messages)) {
      return res.status(400).json({
        reply: "Formato inválido: se requiere array messages"
      });
    }

    // ✅ anti-spam básico (último mensaje)
    const lastMessage = messages[messages.length - 1]?.content || "";
    if (lastMessage.length < 3) {
      return res.status(200).json({
        reply: "Consulta muy corta. Describe mejor tu duda clínica."
      });
    }

    // 🚀 llamada a Groq optimizada
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.slice(-4) // 🔥 solo últimos mensajes para ahorrar tokens
        ],
        temperature: 0.2,      // ✅ más preciso
        max_tokens: 250        // ✅ control de gasto
      })
    });

    const data = await response.json();

    // ❌ error de Groq
    if (!response.ok) {
      console.error('Groq error:', data);
      return res.status(500).json({
        reply: data?.error?.message || "Error en Groq"
      });
    }

    // ✅ respuesta final
    const reply = data?.choices?.[0]?.message?.content || "Sin respuesta";

    return res.status(200).json({ reply });

  } catch (err) {
    console.error('Server error:', err);
    return res.status(500).json({
      reply: "Error en servidor"
    });
  }
}