import React, { useState } from "react";
import { Copy, Check, Volume2, Square, User, Sparkles } from "lucide-react";

function formatTimestamp(isoString) {
  if (!isoString) return "";
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function MessageBubble({
  message,
  isSpeakingThis,
  onSpeak,
  onStopSpeak,
  ttsSupported,
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className={`message-row ${isUser ? "user" : "assistant"}`}>
      <div className={`avatar ${isUser ? "user-avatar" : "assistant-avatar"}`}>
        {isUser ? <User size={16} /> : <Sparkles size={16} />}
      </div>

      <div className="message-content-col">
        <div className={`message-bubble ${isUser ? "user-bubble" : "assistant-bubble"}`}>
          <div className="message-text">{message.content}</div>
        </div>

        <div className="message-meta">
          <span className="message-time">{formatTimestamp(message.created_at)}</span>

          {!isUser && (
            <div className="message-actions">
              {ttsSupported && (
                <button
                  type="button"
                  className={`action-chip ${isSpeakingThis ? "active-speech" : ""}`}
                  onClick={() => (isSpeakingThis ? onStopSpeak() : onSpeak(message.content, message.id))}
                  title={isSpeakingThis ? "Stop speaking" : "Read response aloud"}
                >
                  {isSpeakingThis ? <Square size={13} /> : <Volume2 size={13} />}
                  <span>{isSpeakingThis ? "Stop" : "Listen"}</span>
                </button>
              )}

              <button
                type="button"
                className="action-chip"
                onClick={handleCopy}
                title="Copy response"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
