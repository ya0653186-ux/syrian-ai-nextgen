import React from "react";

export default function Sidebar({ open, onClose, onNewChat, conversations = [], activeId, onSelect, onDelete }) {
  return <>
    {open && <div className="sidebar-overlay" onClick={onClose} />}
    <aside className={`sidebar ${open ? "open" : ""}`} aria-label="قائمة المحادثات">
      <div className="sidebar-head"><strong>الذكاء الاصطناعي السوري</strong><button className="delete-chat" onClick={onClose} aria-label="إغلاق">✕</button></div>
      <button className="new-chat-button" onClick={onNewChat}>＋ محادثة جديدة</button>
      <div className="history-label">المحادثات السابقة</div>
      <div className="history-list">
        {conversations.map((chat) => <div className="history-item" key={chat.id}>
          <button className={`history-select ${chat.id === activeId ? "active" : ""}`} onClick={() => onSelect?.(chat.id)} title={chat.title}>{chat.title || "محادثة جديدة"}</button>
          <button className="delete-chat" onClick={() => onDelete?.(chat.id)} aria-label="حذف المحادثة">×</button>
        </div>)}
      </div>
      <p className="disclaimer">تُحفظ المحادثات على هذا الجهاز فقط في هذا الإصدار.</p>
    </aside>
  </>;
}
