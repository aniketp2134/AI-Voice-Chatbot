import { useState, useEffect, useRef, useCallback } from "react";

function sanitizeForSpeech(rawText) {
  if (!rawText) return "";
  return rawText
    .replace(/```[\s\S]*?```/g, " Code block omitted. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[#*_~>-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function useSpeech({ onTranscriptResult, voiceRate = 1.0, selectedVoiceName = "" }) {
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const [voices, setVoices] = useState([]);

  const recognitionRef = useRef(null);
  const sttSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const ttsSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!ttsSupported) return;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices() || [];
      setVoices(available);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [ttsSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(async () => {
    setSpeechError("");

    if (!sttSupported) {
      setSpeechError("Speech recognition is not supported in this browser. Try Google Chrome or Edge.");
      return;
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (permErr) {
        if (permErr.name === "NotAllowedError" || permErr.name === "PermissionDeniedError") {
          setSpeechError("Microphone permission denied. Please allow mic access in browser settings.");
        } else if (permErr.name === "NotFoundError") {
          setSpeechError("No microphone device found on this system.");
        } else {
          setSpeechError("Unable to access microphone. Check device permissions.");
        }
        return;
      }
    }

    const SpeechRecognitionClass =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionClass();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      if (transcript.trim() && typeof onTranscriptResult === "function") {
        onTranscriptResult(transcript.trim());
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === "not-allowed") {
        setSpeechError("Microphone access blocked by browser.");
      } else if (event.error === "no-speech") {
        setSpeechError("No speech detected. Please speak clearly into your microphone.");
      } else if (event.error === "audio-capture") {
        setSpeechError("Audio capture failed. Ensure your microphone is connected.");
      } else if (event.error !== "aborted") {
        setSpeechError(`Voice recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechError("Could not start speech recognition.");
    }
  }, [sttSupported, onTranscriptResult]);

  const stopSpeaking = useCallback(() => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, [ttsSupported]);

  const speakText = useCallback(
    (text, messageId = null) => {
      if (!ttsSupported) {
        setSpeechError("Text-to-speech is not supported in this browser.");
        return;
      }

      const cleanText = sanitizeForSpeech(text);
      if (!cleanText) return;

      if (isSpeaking && speakingMessageId === messageId) {
        stopSpeaking();
        return;
      }

      window.speechSynthesis.cancel();
      setSpeechError("");

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = Math.min(2.0, Math.max(0.5, Number(voiceRate) || 1.0));
      utterance.pitch = 1.0;

      if (selectedVoiceName && voices.length > 0) {
        const matched = voices.find((v) => v.name === selectedVoiceName);
        if (matched) {
          utterance.voice = matched;
        }
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        setSpeakingMessageId(messageId);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
        setSpeechError("Text-to-speech playback encountered an issue.");
      };

      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported, isSpeaking, speakingMessageId, stopSpeaking, voiceRate, selectedVoiceName, voices]
  );

  useEffect(() => {
    return () => {
      stopListening();
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopListening, ttsSupported]);

  return {
    isListening,
    speechError,
    clearSpeechError: () => setSpeechError(""),
    startListening,
    stopListening,
    isSpeaking,
    speakingMessageId,
    speakText,
    stopSpeaking,
    voices,
    sttSupported,
    ttsSupported,
  };
}
