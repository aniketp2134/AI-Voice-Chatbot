import React, { useState } from "react";
import {
  Plus,
  MessageSquare,
  Trash2,
  Edit3,
  Check,
  X,
  Settings,
  User,
  Bot,
  Wifi,
  WifiOff,
} from "lucide-react";

export default function Sidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  apiStatus,
  activeSection,
  onSelectSection,
  isMobileOpen,
  onCloseMobile,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");

  const startEditing = (e, conv) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const commitEdit = async (e, convId) => {
    e.stopPropagation();
    if (draftTitle.trim()) {
      await onRenameConversation(convId, draftTitle.trim());
    }
    setEditingId(null);
  };

  const cancelEdit = (e) => {
    e.stopPropagation();
    setEditingId(null);
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar glass-panel ${isMobileOpen ? "mobile-open" : ""}`}>
        <div className="sidebar-top">
          <div className="brand-header">
            <div className="brand-mark" aria-hidden="true">
              <span>V</span>
            </div>
            <div>
              <div className="brand-name">VoxAI</div>
              <div className="brand-tag">Voice & Text Studio</div>
            </div>
          </div>

          <button type="button" className="new-chat-btn" onClick={onNewChat}>
            <Plus size={18} />
            <span>New Chat</span>
          </button>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-tab-btn ${activeSection === "assistant" ? "active" : ""}`}
            onClick={() => {
              onSelectSection("assistant");
              onCloseMobile();
            }}
          >
            <Bot size={16} />
            <span>AI Assistant</span>
          </button>

          <button
            type="button"
            className={`nav-tab-btn ${activeSection === "settings" ? "active" : ""}`}
            onClick={() => {
              onSelectSection("settings");
              onCloseMobile();
            }}
          >
            <Settings size={16} />
            <span>Voice & Settings</span>
          </button>
        </nav>

        <div className="history-section">
          <div className="history-label">Chat History</div>
          <div className="history-list">
            {conversations.length === 0 ? (
              <div className="history-empty">No saved conversations yet.</div>
            ) : (
              conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                const isEditing = editingId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className={`history-item ${isActive ? "active" : ""}`}
                    onClick={() => {
                      if (!isEditing) {
                        onSelectConversation(conv.id);
                        onCloseMobile();
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !isEditing) {
                        onSelectConversation(conv.id);
                        onCloseMobile();
                      }
                    }}
                  >
                    <MessageSquare size={15} className="history-item-icon" />

                    {isEditing ? (
                      <div
                        className="rename-box"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitEdit(e, conv.id);
                            if (e.key === "Escape") cancelEdit(e);
                          }}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="mini-icon-btn"
                          onClick={(e) => commitEdit(e, conv.id)}
                          title="Save title"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          className="mini-icon-btn"
                          onClick={cancelEdit}
                          title="Cancel"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="history-title" title={conv.title}>
                          {conv.title}
                        </span>
                        <div className="history-actions">
                          <button
                            type="button"
                            className="mini-icon-btn"
                            onClick={(e) => startEditing(e, conv)}
                            title="Rename conversation"
                            aria-label="Rename conversation"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="mini-icon-btn danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteConversation(conv.id);
                            }}
                            title="Delete conversation"
                            aria-label="Delete conversation"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="sidebar-footer">
          <div className={`api-status-pill ${apiStatus.connected ? "online" : "offline"}`}>
            {apiStatus.connected ? <Wifi size={14} /> : <WifiOff size={14} />}
            <span>
              {apiStatus.connected
                ? `API Online (${apiStatus.model})`
                : "Backend Offline"}
            </span>
          </div>

          <div className="user-profile-card">
            <div className="user-avatar">
              <User size={16} />
            </div>
            <div className="user-info">
              <div className="user-name">Developer Workspace</div>
              <div className="user-role">Full-Stack Portfolio</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
