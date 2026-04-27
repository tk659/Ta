"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

function pickJaVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined") return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;
  const ja = voices.filter((v) => v.lang?.toLowerCase().startsWith("ja"));
  if (ja.length === 0) return null;
  // Prefer a natural-sounding female voice when available
  const preferred =
    ja.find((v) => /kyoko|otoya|google.*日本語|natural/i.test(v.name)) ?? ja[0];
  return preferred;
}

export function useSpeech() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState("");

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTextRef = useRef("");
  const onFinalRef = useRef<((text: string) => void) | null>(null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const ttsQueueRef = useRef<string[]>([]);
  const ttsBufferRef = useRef("");

  useEffect(() => {
    const Ctor = getRecognitionCtor();
    const ttsOk =
      typeof window !== "undefined" && "speechSynthesis" in window;
    setSupported(!!Ctor && ttsOk);

    if (ttsOk) {
      const update = () => {
        voiceRef.current = pickJaVoice();
      };
      update();
      window.speechSynthesis.onvoiceschanged = update;
    }

    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== "undefined") {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startListening = useCallback((onFinal: (text: string) => void) => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;

    if (typeof window !== "undefined") {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }

    const rec = new Ctor();
    rec.lang = "ja-JP";
    rec.interimResults = true;
    rec.continuous = false;
    finalTextRef.current = "";
    onFinalRef.current = onFinal;
    setInterim("");

    rec.onresult = (e: any) => {
      let interimText = "";
      let finalText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript as string;
        if (e.results[i].isFinal) {
          finalText += transcript;
        } else {
          interimText += transcript;
        }
      }
      if (finalText) finalTextRef.current += finalText;
      setInterim(interimText);
    };

    rec.onerror = () => {
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
      const text = finalTextRef.current.trim();
      setInterim("");
      if (text && onFinalRef.current) {
        onFinalRef.current(text);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      // Already started — ignore.
    }
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  // --- TTS ---
  // Speak in sentence-sized chunks so audio starts before the full response arrives.
  const flushSpeech = useCallback(() => {
    if (typeof window === "undefined") return;
    const next = ttsQueueRef.current.shift();
    if (!next) {
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(next);
    u.lang = "ja-JP";
    if (voiceRef.current) u.voice = voiceRef.current;
    u.rate = 1.05;
    u.pitch = 1.0;
    u.onend = () => flushSpeech();
    u.onerror = () => flushSpeech();
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  }, []);

  const enqueueChunk = useCallback(
    (delta: string) => {
      ttsBufferRef.current += delta;
      // Split on Japanese sentence boundaries.
      const re = /[。！？.!?\n]/;
      let buf = ttsBufferRef.current;
      const sentences: string[] = [];
      let match: RegExpExecArray | null;
      while ((match = re.exec(buf))) {
        const cut = match.index + 1;
        const piece = buf.slice(0, cut).trim();
        if (piece) sentences.push(piece);
        buf = buf.slice(cut);
      }
      ttsBufferRef.current = buf;
      if (sentences.length === 0) return;

      const wasIdle = ttsQueueRef.current.length === 0 && !speaking;
      ttsQueueRef.current.push(...sentences);
      if (wasIdle) flushSpeech();
    },
    [flushSpeech, speaking],
  );

  const finishSpeech = useCallback(() => {
    const tail = ttsBufferRef.current.trim();
    ttsBufferRef.current = "";
    if (tail) {
      const wasIdle = ttsQueueRef.current.length === 0 && !speaking;
      ttsQueueRef.current.push(tail);
      if (wasIdle) flushSpeech();
    }
  }, [flushSpeech, speaking]);

  const cancelSpeech = useCallback(() => {
    if (typeof window === "undefined") return;
    ttsQueueRef.current = [];
    ttsBufferRef.current = "";
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  return {
    supported,
    listening,
    speaking,
    interim,
    startListening,
    stopListening,
    enqueueChunk,
    finishSpeech,
    cancelSpeech,
  };
}
