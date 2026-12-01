const SYSTEM_INSTRUCTION = "أنت المساعد الذكي السوري. أجب باللغة العربية الواضحة، ويمكنك استخدام اللهجة السورية عندما تناسب السياق. كن دقيقاً وصريحاً، ولا تختلق مصادر أو معلومات حديثة. إذا لم تعرف شيئاً فقل ذلك بوضوح.";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "طريقة الطلب غير مسموحة." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "خدمة الذكاء الاصطناعي غير مهيأة بعد. يجب على مدير التطبيق إضافة GEMINI_API_KEY في إعدادات أسرار الاستضافة." });
  }

  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  const history = Array.isArray(req.body?.history) ? req.body.history : [];
  if (!message) return res.status(400).json({ error: "اكتب رسالة أولاً." });
  if (message.length > 12000) return res.status(413).json({ error: "الرسالة طويلة جداً؛ اختصرها ثم أعد المحاولة." });

  const contents = history.slice(-16).filter((item) =>
    item && ["user", "assistant"].includes(item.role) && typeof item.content === "string"
  ).map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.content.slice(0, 12000) }]
  }));
  contents.push({ role: "user", parts: [{ text: message }] });

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
      })
    });
    const payload = await upstream.json();
    if (!upstream.ok) {
      const detail = payload?.error?.message || "فشل مزود الذكاء الاصطناعي في معالجة الطلب.";
      return res.status(502).json({ error: detail.slice(0, 300) });
    }
    const reply = (payload?.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || "").join("").trim();
    if (!reply) return res.status(502).json({ error: "لم يرجع النموذج إجابة نصية." });
    return res.status(200).json({ reply });
  } catch {
    return res.status(502).json({ error: "تعذّر الاتصال بخدمة الذكاء الاصطناعي. تحقق من اتصال الخادم بالإنترنت." });
  }
}
