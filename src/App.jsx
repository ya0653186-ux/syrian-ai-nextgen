import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import ChatWindow from "./components/ChatWindow.jsx";
import MessageInput from "./components/MessageInput.jsx";
import { sendMessage } from "./services/chatService.js";

const STORAGE_KEY = "syrian-ai-conversations-v1";
function loadConversations() {
  try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(value) ? value : []; }
  catch { return []; }
}

export default function App() {
  const [conversations, setConversations] = useState(loadConversations);
  const [activeId, setActiveId] = useState(() => loadConversations()[0]?.id || null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const activeConversation = useMemo(() => conversations.find((item) => item.id === activeId) || null, [conversations, activeId]);
  const messages = activeConversation?.messages || [];

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations)); }, [conversations]);
  function updateMessages(id, updater) {
    setConversations((previous) => previous.map((chat) => chat.id === id ? { ...chat, messages: updater(chat.messages || []), updatedAt: Date.now() } : chat));
  }
  function newChat() {
    const id = globalThis.crypto?.randomUUID?.() || String(Date.now());
    setConversations((previous) => [{ id, title: "محادثة جديدة", messages: [], updatedAt: Date.now() }, ...previous]);
    setActiveId(id); setError(""); setSidebarOpen(false);
  }
  async function handleSend(text) {
    if (loading || !text.trim()) return;
    let chatId = activeId;
    if (!chatId) {
      chatId = globalThis.crypto?.randomUUID?.() || String(Date.now());
      setConversations((previous) => [{ id: chatId, title: text.slice(0, 42), messages: [], updatedAt: Date.now() }, ...previous]);
      setActiveId(chatId);
    }
    const previousMessages = conversations.find((chat) => chat.id === chatId)?.messages || [];
    const userMessage = { id: Date.now(), role: "user", content: text.trim() };
    const history = [...previousMessages, userMessage];
    setConversations((previous) => previous.some((chat) => chat.id === chatId)
      ? previous.map((chat) => chat.id === chatId ? { ...chat, title: chat.messages?.length ? chat.title : text.slice(0, 42), messages: [...(chat.messages || []), userMessage], updatedAt: Date.now() } : chat)
      : [{ id: chatId, title: text.slice(0, 42), messages: [userMessage], updatedAt: Date.now() }, ...previous]);
    setLoading(true); setError("");
    try {
      const reply = await sendMessage(text, history.slice(0, -1));
      updateMessages(chatId, (current) => [...current, { id: Date.now() + 1, role: "assistant", content: reply }]);
    } catch (err) { setError(err.message || "تعذّر إرسال الرسالة. حاول مرة أخرى."); }
    finally { setLoading(false); }
  }
  function selectChat(id) { setActiveId(id); setSidebarOpen(false); setError(""); }
  function deleteChat(id) {
    const next = conversations.find((chat) => chat.id !== id);
    setConversations((previous) => previous.filter((chat) => chat.id !== id));
    if (activeId === id) setActiveId(next?.id || null);
  }

  return <div className="app-shell" dir="rtl">
    <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onNewChat={newChat} conversations={conversations} activeId={activeId} onSelect={selectChat} onDelete={deleteChat} />
    <main className="main-panel">
      <header className="topbar">
        <button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="فتح القائمة">☰</button>
        <div className="brand-mark" aria-hidden="true">س</div>
        <div className="brand-copy"><strong>الذكاء الاصطناعي السوري</strong><span>مساعدك الذكي</span></div>
        <div className="status-pill"><span /> جاهز للمحادثة</div>
      </header>
      <ChatWindow messages={messages} loading={loading} onNewChat={newChat} />
      {error && <div className="error-banner" role="alert">{error}</div>}
      <footer className="composer-wrap"><MessageInput onSend={handleSend} disabled={loading} /><p className="disclaimer">قد يخطئ الذكاء الاصطناعي؛ تحقّق من المعلومات المهمة.</p></footer>
    </main>
  </div>;
}
