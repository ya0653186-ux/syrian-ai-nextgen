export async function sendMessage(message, history = []) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      history: history.map(({ role, content }) => ({ role, content }))
    })
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("استجابة الخادم غير مفهومة.");
  }

  if (!response.ok) {
    throw new Error(data?.error || "تعذّر الاتصال بخدمة الذكاء الاصطناعي.");
  }
  if (typeof data.reply !== "string" || !data.reply.trim()) {
    throw new Error("لم تصل إجابة من خدمة الذكاء الاصطناعي.");
  }
  return data.reply;
}
