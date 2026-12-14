import React from "react";
import { Mic, MicOff } from "lucide-react";

export default function VoiceButton({ isListening, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={isListening}
      aria-label={isListening ? "Stop voice recording" : "Start voice input"}
      title={isListening ? "Stop recording" : "Speak your prompt"}
      className={`icon-btn mic-btn ${isListening ? "recording" : ""}`}
    >
      {isListening ? <MicOff size={18} /> : <Mic size={18} />}
      {isListening && <span className="pulse-ring" aria-hidden="true" />}
    </button>
  );
}
