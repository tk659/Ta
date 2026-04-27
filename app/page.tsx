"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VoiceOrb } from "@/components/VoiceOrb";
import { useSpeech } from "@/lib/useSpeech";

type Turn = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type Mode = "idle" | "listening" | "thinking" | "speaking";

const newId = () => Math.random().toString(36).slice(2, 10);

export default function Page() {
  const {
    supported,
    listening,
    speaking,
    interim,
    startListening,
    stopListening,
    enqueueChunk,
    finishSpeech,
    cancelSpeech,
  } = useSpeech();

  const [turns, setTurns] = useState<Turn[]>([]);
  const [thinking, setThinking] = useState(false);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const assistantIdRef = useRef<string | null>(null);

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [turns, interim]);

  const send = useCallback(
    async (userText: string) => {
      const userTurn: Turn = { id: newId(), role: "user", text: userText };
      const assistantId = newId();
      assistantIdRef.current = assistantId;

      setTurns((prev) => [
        ...prev,
        userTurn,
        { id: assistantId, role: "assistant", text: "" },
      ]);
      setThinking(true);

      try {
        const history = [...turns, userTurn].map((t) => ({
          role: t.role,
          content: t.text,
        }));

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
        });

        if (!res.body) throw new Error("no body");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let firstChunk = true;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          if (firstChunk) {
            setThinking(false);
            firstChunk = false;
          }
          enqueueChunk(chunk);
          setTurns((prev) =>
            prev.map((t) =>
              t.id === assistantId ? { ...t, text: t.text + chunk } : t,
            ),
          );
        }

        finishSpeech();
      } catch (err) {
        console.error(err);
        setThinking(false);
        setTurns((prev) =>
          prev.map((t) =>
            t.id === assistantId
              ? { ...t, text: "ごめん、繋がらなかった。" }
              : t,
          ),
        );
      }
    },
    [turns, enqueueChunk, finishSpeech],
  );

  const onPress = useCallback(() => {
    if (listening) {
      stopListening();
      return;
    }
    if (thinking) return;
    if (speaking) {
      cancelSpeech();
    }
    startListening((finalText) => {
      send(finalText);
    });
  }, [listening, speaking, thinking, startListening, stopListening, cancelSpeech, send]);

  const mode: Mode = useMemo(() => {
    if (listening) return "listening";
    if (thinking) return "thinking";
    if (speaking) return "speaking";
    return "idle";
  }, [listening, thinking, speaking]);

  const lastAssistant = [...turns].reverse().find((t) => t.role === "assistant");

  if (!supported) {
    return (
      <main className="relative z-10 flex min-h-screen items-center justify-center px-6 text-center">
        <div className="max-w-sm space-y-3">
          <h1 className="font-display text-3xl text-cream/90">Ta</h1>
          <p className="text-sm leading-relaxed text-cream/60">
            このブラウザは音声に対応していないみたい。
            <br />
            Chrome か Safari で開いてみて。
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative z-10 flex min-h-screen flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 pt-6 sm:px-10">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-ember/80" />
          <span className="font-display text-lg tracking-[0.4em] text-cream/80">
            Ta
          </span>
        </div>
        <span className="text-[10px] tracking-[0.3em] text-cream/40 uppercase">
          drive companion
        </span>
      </header>

      {/* Orb stage */}
      <section className="flex flex-1 flex-col items-center justify-center px-6">
        <VoiceOrb mode={mode} onPress={onPress} />

        {/* Live caption — what the user is saying right now */}
        <div className="mt-24 h-12 max-w-md text-center text-base leading-relaxed text-cream/70 sm:text-lg">
          {interim
            ? `「${interim}」`
            : lastAssistant && (mode === "speaking" || mode === "idle")
              ? lastAssistant.text
              : mode === "thinking"
                ? "うん…"
                : turns.length === 0
                  ? "押して話しかけて。聞いてるよ。"
                  : ""}
        </div>
      </section>

      {/* Transcript */}
      <section
        ref={transcriptRef}
        className="scroll-soft mx-auto mb-6 max-h-44 w-full max-w-xl overflow-y-auto px-6 pb-2 text-sm sm:max-h-52"
      >
        <div className="space-y-3">
          {turns.map((t) => (
            <div
              key={t.id}
              className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2 leading-relaxed ${
                  t.role === "user"
                    ? "bg-cream/10 text-cream/90"
                    : "bg-transparent text-cream/60"
                }`}
              >
                {t.text || (t.role === "assistant" && thinking ? "…" : "")}
              </div>
            </div>
          ))}
          {interim && (
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl bg-cream/5 px-4 py-2 leading-relaxed text-cream/40">
                {interim}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Footer hint */}
      <footer className="px-6 pb-6 text-center text-[11px] tracking-[0.3em] text-cream/30 uppercase">
        {mode === "idle" && turns.length > 0 ? "tap to speak" : null}
        {mode === "listening" ? "tap to send" : null}
        {mode === "speaking" ? "tap to interrupt" : null}
        {mode === "thinking" ? "thinking" : null}
        {mode === "idle" && turns.length === 0 ? "tap the orb" : null}
      </footer>

    </main>
  );
}
