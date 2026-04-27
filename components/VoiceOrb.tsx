"use client";

type Mode = "idle" | "listening" | "thinking" | "speaking";

type Props = {
  mode: Mode;
  onPress: () => void;
  disabled?: boolean;
};

const labels: Record<Mode, string> = {
  idle: "話しかけて",
  listening: "聞いてる",
  thinking: "考え中",
  speaking: "話してる",
};

export function VoiceOrb({ mode, onPress, disabled }: Props) {
  const ringColor = {
    idle: "from-amber-200/40 via-rose-200/30 to-transparent",
    listening: "from-emerald-300/60 via-emerald-200/40 to-transparent",
    thinking: "from-violet-300/50 via-indigo-300/40 to-transparent",
    speaking: "from-amber-300/60 via-rose-300/40 to-transparent",
  }[mode];

  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      aria-label={labels[mode]}
      className="group relative flex h-72 w-72 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-cream/40 disabled:opacity-50 sm:h-80 sm:w-80"
    >
      {/* Outermost halo */}
      <span
        className={`absolute inset-0 rounded-full bg-gradient-to-br ${ringColor} blur-3xl transition-all duration-700 ${
          mode === "idle" ? "scale-90" : "scale-110"
        }`}
      />

      {/* Mid ring — pulses while listening, breathes otherwise */}
      <span
        className={`absolute inset-6 rounded-full bg-gradient-to-br ${ringColor} blur-2xl ${
          mode === "listening" ? "animate-pulse-slow" : "animate-breathe"
        }`}
      />

      {/* Concentric ripples while speaking */}
      {mode === "speaking" && (
        <>
          <span className="absolute inset-0 rounded-full border border-cream/20 animate-ping" />
          <span
            className="absolute inset-4 rounded-full border border-cream/10 animate-ping"
            style={{ animationDelay: "0.4s" }}
          />
        </>
      )}

      {/* Core orb */}
      <span
        className={`relative flex h-44 w-44 items-center justify-center rounded-full bg-gradient-to-br from-cream/95 via-cream/80 to-cream/60 shadow-[0_0_60px_-10px_rgba(244,241,234,0.5)] backdrop-blur-sm transition-transform duration-300 sm:h-52 sm:w-52 ${
          mode === "listening" ? "scale-105" : "scale-100"
        } group-active:scale-95`}
      >
        <span className="font-display text-2xl tracking-[0.3em] text-ink/80">
          Ta
        </span>
      </span>

      {/* Status label */}
      <span className="absolute -bottom-12 text-sm tracking-[0.4em] text-cream/60 uppercase">
        {labels[mode]}
      </span>
    </button>
  );
}
