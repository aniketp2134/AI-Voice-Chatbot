import React from "react";
import { Sparkles } from "lucide-react";

export default function TypingIndicator() {
  return (
    <div className="message-row assistant" aria-live="polite" aria-label="VoxAI is typing">
      <div className="avatar assistant-avatar">
        <Sparkles size={16} />
      </div>
      <div className="message-bubble assistant-bubble typing-bubble">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-label">VoxAI is thinking...</span>
      </div>
    </div>
  );
}
