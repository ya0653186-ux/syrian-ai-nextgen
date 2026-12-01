export default async function handler(request) {
  const headers = { "Content-Type": "application/json" };
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "طريقة الطلب غير مسموحة" }), { status: 405, headers });
  }

  const apiKey = Deno.env.get("OPENROUTER_API_KEY") || process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "مفتاح OpenRouter غير مضبوط. أضف OPENROUTER_API_KEY في إعدادات Netlify." }), { status: 503, headers });
  }

  try {
    const body = await request.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const history = Array.isArray(body?.history) ? body.history : [];
    if (!message) return new Response(JSON.stringify({ error: "اكتب رسالة أولاً." }), { status: 400, headers });
    if (message.length > 12000) return new Response(JSON.stringify({ error: "الرسالة طويلة جداً." }), { status: 413, headers });

    const safeHistory = history.slice(-20).filter(item =>
      item && ["user", "assistant"].includes(item.role) &&
      typeof item.content === "string" && item.content.length <= 6000
    );
    const messages = [
      { role: "system", content: "أنت المساعد الذكي السوري. أجب باللغة العربية الواضحة، ويمكنك استخدام اللهجة السورية عندما تناسب السياق. كن دقيقاً وصريحاً، ولا تختلق معلومات أو مصادر." },
      ...safeHistory,
      { role: "user", content: message }
    ];

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "Syrian AI"
      },
      body: JSON.stringify({
        model: Deno.env.get("OPENROUTER_MODEL") || process.env.OPENROUTER_MODEL || "openrouter/free",
        messages,
        temperature: 0.7,
        max_tokens: 2000
      })
    });

    const data = await response.json();
    if (!response.ok) {
      const detail = data?.error?.message || "تعذر الحصول على رد من OpenRouter.";
      return new Response(JSON.stringify({ error: detail.slice(0, 300) }), { status: 502, headers });
    }

    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return new Response(JSON.stringify({ error: "لم يصل رد نصي صالح من النموذج." }), { status: 502, headers });
    }
    return new Response(JSON.stringify({ reply }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ error: "حدث خطأ أثناء معالجة الرسالة." }), { status: 500, headers });
  }
}
