export default {
  async fetch(request) {
    const json = (data, status = 200) =>
      Response.json(data, { status });

    if (request.method !== "POST") {
      return json({ error: "Método no permitido." }, 405);
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return json({
        error: "El servicio de IA todavía no está configurado."
      }, 503);
    }

    try {
      const body = await request.json();
      const { image, week, mission, goal, notes } = body;

      if (
        typeof image !== "string" ||
        !/^data:image\/(jpeg|png|webp);base64,/.test(image)
      ) {
        return json({ error: "La fotografía no es válida." }, 400);
      }

      if (image.length > 4_000_000) {
        return json({
          error: "La fotografía pesa demasiado. Intenta con una imagen más ligera."
        }, 413);
      }

      const prompt = `
Eres el instructor artístico de ATELIER, una academia
especializada en dibujo realista y formación progresiva.

Evalúa cuidadosamente la fotografía del dibujo.

SEMANA: ${String(week || "").slice(0, 150)}
EJERCICIO: ${String(mission || "").slice(0, 150)}
OBJETIVO: ${String(goal || "").slice(0, 1000)}
OBSERVACIONES: ${String(notes || "").slice(0, 1000)}

Analiza:
1. Proporciones y precisión.
2. Construcción y estructura.
3. Perspectiva.
4. Volumen y tridimensionalidad.
5. Luz y sombras.
6. Composición y limpieza.

Sé constructivo, específico y honesto.
No inventes detalles que no se puedan observar.
Ten en cuenta que una fotografía puede alterar la percepción.

Devuelve exclusivamente un objeto JSON con esta estructura:

{
  "total": 0,
  "level": "Nivel",
  "summary": "Resumen breve",
  "criteria": [
    {
      "name": "Proporciones",
      "score": 0,
      "max": 100,
      "feedback": "Observación concreta"
    },
    {
      "name": "Construcción",
      "score": 0,
      "max": 100,
      "feedback": "Observación concreta"
    },
    {
      "name": "Perspectiva",
      "score": 0,
      "max": 100,
      "feedback": "Observación concreta"
    },
    {
      "name": "Volumen",
      "score": 0,
      "max": 100,
      "feedback": "Observación concreta"
    },
    {
      "name": "Luz y sombras",
      "score": 0,
      "max": 100,
      "feedback": "Observación concreta"
    },
    {
      "name": "Composición",
      "score": 0,
      "max": 100,
      "feedback": "Observación concreta"
    }
  ],
  "strengths": ["Fortaleza 1", "Fortaleza 2"],
  "improvements": ["Mejora 1", "Mejora 2"],
  "next_exercise": "Ejercicio recomendado",
  "photo_quality_note": "Nota sobre la calidad de la fotografía"
}

Las puntuaciones van de 0 a 100.
El total debe representar el promedio de los seis criterios.
Responde en español.
`;

      const aiResponse = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-6.2-sol",
            input: [{
              role: "user",
              content: [
                { type: "input_text", text: prompt },
                {
                  type: "input_image",
                  image_url: image,
                  detail: "high"
                }
              ]
            }],
            max_output_tokens: 1600
          })
        }
      );

      const result = await aiResponse.json();

      if (!aiResponse.ok) {
        console.error("OpenAI error:", result);
        return json({
          error: "El servicio de evaluación no pudo procesar la solicitud."
        }, 502);
      }

      const outputText = (result.output || [])
        .flatMap(item => item.content || [])
        .find(item => item.type === "output_text")?.text;

      if (!outputText) {
        return json({
          error: "La IA no devolvió una evaluación válida."
        }, 502);
      }

      const cleanText = outputText
        .replace(/^```json\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      const evaluation = JSON.parse(cleanText);

      if (
        typeof evaluation.total !== "number" ||
        !Array.isArray(evaluation.criteria) ||
        !Array.isArray(evaluation.strengths) ||
        !Array.isArray(evaluation.improvements)
      ) {
        return json({
          error: "La evaluación recibida está incompleta."
        }, 502);
      }

      evaluation.total = Math.max(
        0,
        Math.min(100, Math.round(evaluation.total))
      );

      return json({ result: evaluation });

    } catch (error) {
      console.error("ATELIER error:", error);

      return json({
        error: "Ocurrió un error al procesar la evaluación."
      }, 500);
    }
  }
};
