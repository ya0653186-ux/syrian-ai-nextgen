export default async function handler(request) {
  const headers = { "Content-Type": "application/json" };
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "طريقة الطلب غير مسموحة" }), { status: 405, headers });
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY") || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "مدير التطبيق يحتاج إلى إضافة GEMINI_API_KEY في إعدادات Netlify." }), { status: 503, headers });
  }

  try {
    const body = await request.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const history = Array.isArray(body?.history) ? body.history : [];
    if (!message) return new Response(JSON.stringify({ error: "اكتب رسالة أولاً." }), { status: 400, headers });
    if (message.length > 12000) return new Response(JSON.stringify({ error: "الرسالة طويلة جداً." }), { status: 413, headers });

    const contents = history.slice(-16)
      .filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
      .map(item => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content.slice(0, 12000) }]
      }));
    contents.push({ role: "user", parts: [{ text: message }] });

    const model = Deno.env.get("GEMINI_MODEL") || process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "أنت المساعد الذكي السوري. أجب باللغة العربية الواضحة، وكن دقيقاً وصريحاً، ولا تختلق معلومات أو مصادر." }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
      })
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      return new Response(JSON.stringify({ error: data?.error?.message || "تعذر الحصول على رد من Gemini." }), { status: 502, headers });
    }
    const reply = (data?.candidates?.[0]?.content?.parts || []).map(part => part.text || "").join("").trim();
    if (!reply) return new Response(JSON.stringify({ error: "لم يصل رد نصي من النموذج." }), { status: 502, headers });
    return new Response(JSON.stringify({ reply }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ error: "حدث خطأ أثناء معالجة الرسالة." }), { status: 500, headers });
  }
}
