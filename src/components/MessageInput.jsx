import React, { useEffect, useState } from "react";

export default function MessageInput({ onSend, disabled }) {
  const [value, setValue] = useState("");

  useEffect(() => {
    const handler = (event) => setValue(event.detail || "");
    window.addEventListener("syrian-ai-suggestion", handler);
    return () => window.removeEventListener("syrian-ai-suggestion", handler);
  }, []);

  function submit(event) {
    event.preventDefault();
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue("");
  }

  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submit(event);
          }
        }}
        placeholder="اكتب رسالتك هنا..."
        rows={1}
        disabled={disabled}
        aria-label="اكتب رسالتك"
      />
      <button className="send-button" type="submit" disabled={disabled || !value.trim()} aria-label="إرسال">
        {disabled ? "…" : "إرسال"}
      </button>
    </form>
  );
}
