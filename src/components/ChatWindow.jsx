import React, { useEffect, useRef } from "react";

export default function ChatWindow({ messages = [], loading, onNewChat }) {
  const bottomRef = useRef(null);
  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, loading]);

  if (!messages.length) {
    return (
      <section className="chat-area welcome-area">
        <div className="welcome-orb">س</div>
        <p className="eyebrow">أهلاً بك</p>
        <h1>كيف أستطيع مساعدتك اليوم؟</h1>
        <p className="welcome-copy">اسأل، تعلّم، اكتب، أو ناقش أفكارك باللغة العربية.</p>
        <div className="suggestion-grid">
          {["اشرح لي موضوعاً بطريقة مبسطة", "ساعدني في كتابة رسالة", "اقترح خطة لتعلّم مهارة جديدة"].map((item) => (
            <button key={item} className="suggestion-card" onClick={() => window.dispatchEvent(new CustomEvent("syrian-ai-suggestion", { detail: item }))}>{item}<span>←</span></button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="chat-area messages-area" aria-live="polite">
      {messages.map((message) => (
        <article key={message.id} className={`message-row ${message.role === "user" ? "user-row" : "assistant-row"}`}>
          <div className="message-avatar">{message.role === "user" ? "أنت" : "س"}</div>
          <div className="message-content">
            <div className="message-author">{message.role === "user" ? "أنت" : "الذكاء الاصطناعي السوري"}</div>
            <p>{message.content}</p>
          </div>
        </article>
      ))}
      {loading && <div className="typing-indicator"><span /><span /><span /> جارٍ إعداد الإجابة...</div>}
      <div ref={bottomRef} />
    </section>
  );
}
