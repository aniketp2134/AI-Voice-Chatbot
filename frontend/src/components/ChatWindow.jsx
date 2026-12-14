import React, { useEffect, useRef } from "react";
import { Sparkles, Trash2, AlertTriangle, X, Mic, MessageSquare, Cpu, Zap } from "lucide-react";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import ChatInput from "./ChatInput";

const SUGGESTED_PROMPTS = [
  {
    icon: Cpu,
    title: "Explain System Design",
    prompt: "Explain how a REST API backend with SQLite and an LLM service handles concurrent requests.",
  },
  {
    icon: Zap,
    title: "Voice & Web Speech API",
    prompt: "How does browser SpeechRecognition differ from server-side speech-to-text pipelines?",
  },
  {
    icon: MessageSquare,
    title: "Interview Prep Drill",
    prompt: "Ask me 3 practical full-stack software engineering interview questions one by one.",
  },
  {
    icon: Mic,
    title: "Quick Summary",
    prompt: "Give me a concise, voice-friendly overview of FastAPI async vs sync endpoints.",
  },
];

export default function ChatWindow({
  conversation,
  messages,
  isSending,
  errorBanner,
  onDismissError,
  onSendMessage,
  onClearConversation,
  inputText,
  setInputText,
  isListening,
  onToggleVoice,
  autoSpeak,
  onToggleAutoSpeak,
  isSpeaking,
  speakingMessageId,
  onSpeak,
  onStopSpeak,
  ttsSupported,
  inputRef,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const handleSendCurrent = () => {
    if (!inputText.trim() || isSending) return;
    const textToSend = inputText.trim();
    setInputText("");
    onSendMessage(textToSend);
  };

  return (
    <section className="chat-main" aria-label="Chat workspace">
      <header className="chat-header glass-panel">
        <div className="chat-header-info">
          <h2>{conversation ? conversation.title : "VoxAI Assistant"}</h2>
          <span className="chat-subtitle">
            {messages.length > 0 ? `${messages.length} messages` : "Ready for voice or text"}
          </span>
        </div>

        <div className="chat-header-actions">
          {isSpeaking && (
            <button type="button" className="secondary-btn" onClick={onStopSpeak}>
              Stop Audio
            </button>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              className="secondary-btn danger-hover"
              onClick={onClearConversation}
              title="Start a fresh conversation"
            >
              <Trash2 size={15} />
              <span>Clear</span>
            </button>
          )}
        </div>
      </header>

      {errorBanner && (
        <div className="error-toast" role="alert">
          <AlertTriangle size={16} />
          <span>{errorBanner}</span>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onDismissError}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="messages-scroll-area">
        {messages.length === 0 ? (
          <div className="welcome-screen">
            <div className="welcome-badge">
              <Sparkles size={28} />
            </div>
            <h1>Meet VoxAI</h1>
            <p className="welcome-desc">
              Your intelligent voice and text workspace powered by FastAPI, SQLite, and Gemini.
              Type a question, speak naturally using your microphone, or pick a prompt below.
            </p>

            <div className="suggested-grid">
              {SUGGESTED_PROMPTS.map((item) => {
                const IconComp = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    className="suggestion-card glass-panel"
                    onClick={() => onSendMessage(item.prompt)}
                  >
                    <div className="suggestion-icon">
                      <IconComp size={18} />
                    </div>
                    <div className="suggestion-title">{item.title}</div>
                    <div className="suggestion-preview">{item.prompt}</div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isSpeakingThis={isSpeaking && speakingMessageId === msg.id}
                onSpeak={onSpeak}
                onStopSpeak={onStopSpeak}
                ttsSupported={ttsSupported}
              />
            ))}
            {isSending && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <ChatInput
        value={inputText}
        onChange={setInputText}
        onSend={handleSendCurrent}
        disabled={isSending}
        isListening={isListening}
        onToggleVoice={onToggleVoice}
        autoSpeak={autoSpeak}
        onToggleAutoSpeak={onToggleAutoSpeak}
        inputRef={inputRef}
      />
    </section>
  );
}
