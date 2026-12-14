import React, { useState, useEffect, useCallback, useRef } from "react";
import { Menu, Volume2, Sliders, CheckCircle2 } from "lucide-react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import { useSpeech } from "./hooks/useSpeech";
import {
  checkHealth,
  sendChatMessage,
  fetchConversations,
  fetchConversationById,
  renameConversationById,
  deleteConversationById,
} from "./services/api";

export default function App() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [activeConversationMeta, setActiveConversationMeta] = useState(null);
  const [messages, setMessages] = useState([]);

  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");

  const [apiStatus, setApiStatus] = useState({
    connected: false,
    model: "gemini-3.8-flash",
    geminiConfigured: false,
  });

  const [activeSection, setActiveSection] = useState("assistant");
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceRate, setVoiceRate] = useState(1.0);
  const [selectedVoiceName, setSelectedVoiceName] = useState("");
  const [systemPrompt, setSystemPrompt] = useState(
    "You are VoxAI, a helpful, articulate, and intelligent AI voice and text assistant. Keep responses clear and natural."
  );

  const inputRef = useRef(null);

  const handleTranscript = useCallback((transcript) => {
    setInputText(transcript);
  }, []);

  const {
    isListening,
    speechError,
    clearSpeechError,
    startListening,
    stopListening,
    isSpeaking,
    speakingMessageId,
    speakText,
    stopSpeaking,
    voices,
    ttsSupported,
  } = useSpeech({
    onTranscriptResult: handleTranscript,
    voiceRate,
    selectedVoiceName,
  });

  useEffect(() => {
    if (speechError) {
      setErrorBanner(speechError);
    }
  }, [speechError]);

  const loadHealthAndConversations = useCallback(async () => {
    try {
      const health = await checkHealth();
      setApiStatus({
        connected: health.status === "ok",
        model: health.model || "gemini-3.8-flash",
        geminiConfigured: Boolean(health.gemini_configured),
      });
    } catch {
      setApiStatus((prev) => ({ ...prev, connected: false }));
    }

    try {
      const list = await fetchConversations();
      setConversations(list);
    } catch {
      // Handled gracefully on user action
    }
  }, []);

  useEffect(() => {
    loadHealthAndConversations();
  }, [loadHealthAndConversations]);

  const handleSelectConversation = async (convId) => {
    setErrorBanner("");
    stopSpeaking();
    try {
      const detail = await fetchConversationById(convId);
      setActiveConversationId(detail.id);
      setActiveConversationMeta({
        id: detail.id,
        title: detail.title,
        created_at: detail.created_at,
        updated_at: detail.updated_at,
      });
      setMessages(detail.messages || []);
      setActiveSection("assistant");
    } catch (err) {
      setErrorBanner(err.message || "Failed to load conversation.");
    }
  };

  const handleNewChat = () => {
    stopSpeaking();
    stopListening();
    setActiveConversationId(null);
    setActiveConversationMeta(null);
    setMessages([]);
    setInputText("");
    setErrorBanner("");
    setActiveSection("assistant");
    setIsMobileOpen(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleRenameConversation = async (convId, newTitle) => {
    try {
      const updated = await renameConversationById(convId, newTitle);
      setConversations((prev) =>
        prev.map((item) =>
          item.id === convId ? { ...item, title: updated.title, updated_at: updated.updated_at } : item
        )
      );
      if (activeConversationId === convId) {
        setActiveConversationMeta((prev) => (prev ? { ...prev, title: updated.title } : prev));
      }
    } catch (err) {
      setErrorBanner(err.message || "Failed to rename conversation.");
    }
  };

  const handleDeleteConversation = async (convId) => {
    try {
      await deleteConversationById(convId);
      setConversations((prev) => prev.filter((item) => item.id !== convId));
      if (activeConversationId === convId) {
        handleNewChat();
      }
    } catch (err) {
      setErrorBanner(err.message || "Failed to delete conversation.");
    }
  };

  const handleSendMessage = async (textToSend) => {
    if (isListening) {
      stopListening();
    }
    setErrorBanner("");
    setIsSending(true);

    const optimisticUserMsg = {
      id: `temp-${Date.now()}`,
      conversation_id: activeConversationId || "pending",
      role: "user",
      content: textToSend,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const res = await sendChatMessage({
        message: textToSend,
        conversationId: activeConversationId,
        systemPrompt,
      });

      setActiveConversationId(res.conversation_id);
      setActiveConversationMeta({
        id: res.conversation_id,
        title: res.conversation_title,
      });

      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== optimisticUserMsg.id);
        return [...withoutTemp, res.user_message, res.assistant_message];
      });

      const updatedList = await fetchConversations();
      setConversations(updatedList);
      setApiStatus((prev) => ({ ...prev, connected: true, model: res.model || prev.model }));

      if (autoSpeak && res.assistant_message?.content) {
        speakText(res.assistant_message.content, res.assistant_message.id);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setInputText(textToSend);
      setErrorBanner(err.message || "Failed to get response from Gemini.");
      if (err.status === 0) {
        setApiStatus((prev) => ({ ...prev, connected: false }));
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleToggleVoice = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleDismissError = () => {
    setErrorBanner("");
    clearSpeechError();
  };

  return (
    <div className="app-shell">
      <button
        type="button"
        className="mobile-menu-trigger"
        onClick={() => setIsMobileOpen(true)}
        aria-label="Open navigation menu"
      >
        <Menu size={20} />
      </button>

      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        apiStatus={apiStatus}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      {activeSection === "assistant" ? (
        <ChatWindow
          conversation={activeConversationMeta}
          messages={messages}
          isSending={isSending}
          errorBanner={errorBanner}
          onDismissError={handleDismissError}
          onSendMessage={handleSendMessage}
          onClearConversation={handleNewChat}
          inputText={inputText}
          setInputText={setInputText}
          isListening={isListening}
          onToggleVoice={handleToggleVoice}
          autoSpeak={autoSpeak}
          onToggleAutoSpeak={() => setAutoSpeak((prev) => !prev)}
          isSpeaking={isSpeaking}
          speakingMessageId={speakingMessageId}
          onSpeak={speakText}
          onStopSpeak={stopSpeaking}
          ttsSupported={ttsSupported}
          inputRef={inputRef}
        />
      ) : (
        <section className="settings-panel" aria-label="Voice and assistant settings">
          <div className="settings-card glass-panel">
            <div className="settings-header">
              <Sliders size={22} />
              <div>
                <h2>Voice & Assistant Settings</h2>
                <p>Customize speech synthesis speed, preferred voice, and assistant persona.</p>
              </div>
            </div>

            <div className="setting-group">
              <label className="setting-label">
                <span>Automatic Text-to-Speech</span>
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                />
              </label>
              <span className="setting-hint">
                Automatically speak AI responses when a reply arrives.
              </span>
            </div>

            <div className="setting-group">
              <label htmlFor="voiceRateRange" className="setting-label-col">
                <span className="flex-row-gap">
                  <Volume2 size={16} /> Speech Speed: <strong>{voiceRate.toFixed(1)}x</strong>
                </span>
                <input
                  id="voiceRateRange"
                  type="range"
                  min="0.6"
                  max="1.6"
                  step="0.1"
                  value={voiceRate}
                  onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                />
              </label>
            </div>

            <div className="setting-group">
              <label htmlFor="voiceSelect" className="setting-label-col">
                <span>Browser Voice</span>
                <select
                  id="voiceSelect"
                  className="select-input"
                  value={selectedVoiceName}
                  onChange={(e) => setSelectedVoiceName(e.target.value)}
                >
                  <option value="">System Default Voice</option>
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="setting-group">
              <label htmlFor="systemPromptInput" className="setting-label-col">
                <span>System Instructions</span>
                <textarea
                  id="systemPromptInput"
                  className="textarea-input"
                  rows={4}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                />
              </label>
            </div>

            <div className="settings-footer">
              <div className="status-summary">
                <CheckCircle2 size={16} />
                <span>
                  Backend: {apiStatus.connected ? "Connected" : "Disconnected"} | Gemini Key:{" "}
                  {apiStatus.geminiConfigured ? "Configured" : "Not Set"}
                </span>
              </div>

              <button
                type="button"
                className="primary-gradient-btn"
                onClick={() => setActiveSection("assistant")}
              >
                Back to Chat
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
