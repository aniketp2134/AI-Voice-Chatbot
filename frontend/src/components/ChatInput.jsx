import React from "react";
import { Send, Volume2, VolumeX, Radio } from "lucide-react";
import VoiceButton from "./VoiceButton";

export default function ChatInput({
  value,
  onChange,
  onSend,
  disabled,
  isListening,
  onToggleVoice,
  autoSpeak,
  onToggleAutoSpeak,
  inputRef,
}) {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && value.trim()) {
        onSend();
      }
    }
  };

  return (
    <div className="input-dock glass-panel">
      {isListening && (
        <div className="recording-banner" role="status" aria-live="polite">
          <Radio size={15} className="recording-icon" />
          <span>Listening via microphone... Speak now or edit recognized text below.</span>
        </div>
      )}

      <div className="input-row">
        <textarea
          ref={inputRef}
          className="chat-textarea"
          rows={1}
          placeholder="Ask VoxAI anything or click the microphone to speak... (Enter to send, Shift+Enter for new line)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-label="Message input"
        />

        <div className="input-controls">
          <button
            type="button"
            onClick={onToggleAutoSpeak}
            className={`icon-btn toggle-tts-btn ${autoSpeak ? "enabled" : ""}`}
            title={autoSpeak ? "Auto voice output ON" : "Auto voice output OFF"}
            aria-label={autoSpeak ? "Disable automatic voice output" : "Enable automatic voice output"}
          >
            {autoSpeak ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>

          <VoiceButton
            isListening={isListening}
            disabled={disabled}
            onClick={onToggleVoice}
          />

          <button
            type="button"
            onClick={onSend}
            disabled={disabled || !value.trim()}
            className="send-btn"
            aria-label="Send message"
            title="Send message"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
