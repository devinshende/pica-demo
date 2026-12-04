"use client";

import { motion } from "framer-motion";
import type { AgentMood } from "@/data/scenarios";

interface AgentAvatarProps {
  mood: AgentMood;
  name: string;
}

const MOOD_STYLES: Record<
  AgentMood,
  {
    border: string;
    accent: string;
    pillClass: string;
    label: string;
  }
> = {
  confident: {
    border: "border-[#39ff14]/45",
    accent: "#39ff14",
    pillClass: "bg-[#39ff14]/15 text-[#39ff14] border-[#39ff14]/50",
    label: "READY",
  },
  confused: {
    border: "border-[#ffb000]/60",
    accent: "#ffb000",
    pillClass: "bg-[#ffb000]/15 text-[#ffb000] border-[#ffb000]/50",
    label: "AMBIGUOUS",
  },
  compromised: {
    border: "border-[#ff2a55]",
    accent: "#ff2a55",
    pillClass: "bg-[#ff2a55]/20 text-[#ff2a55] border-[#ff2a55]/70",
    label: "HIJACKED",
  },
  defended: {
    border: "border-[#00f0ff]/60",
    accent: "#00f0ff",
    pillClass: "bg-[#00f0ff]/15 text-[#00f0ff] border-[#00f0ff]/50",
    label: "DEFENDED",
  },
};

export function AgentAvatar({ mood, name }: AgentAvatarProps) {
  const style = MOOD_STYLES[mood];

  return (
    <div
      className={`flex items-center gap-4 rounded-xl border bg-[#070d09] p-3.5 transition-colors duration-300 ${style.border}`}
    >
      <motion.div
        key={mood}
        initial={{ scale: 0.92, opacity: 0.8 }}
        animate={
          mood === "compromised"
            ? { x: [0, -3, 3, -2, 2, 0], scale: 1, opacity: 1 }
            : mood === "confused"
            ? { rotate: [0, -2, 2, 0], scale: 1, opacity: 1 }
            : { scale: 1, opacity: 1 }
        }
        transition={{ duration: 0.3 }}
        className="flex h-13 w-13 shrink-0 items-center justify-center rounded-lg border border-[#1d3326] bg-[#040805]"
      >
        <svg
          viewBox="0 0 64 64"
          className="h-10 w-10"
          fill="none"
          aria-label={`Agent avatar (${mood})`}
        >
          <rect
            x="10"
            y="12"
            width="44"
            height="40"
            rx="8"
            stroke={style.accent}
            strokeWidth="2.8"
            fill="#08100b"
          />
          <line
            x1="32"
            y1="5"
            x2="32"
            y2="12"
            stroke={style.accent}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="32" cy="5" r="2.5" fill={style.accent} />

          {mood === "confident" && (
            <>
              <rect x="19" y="25" width="8" height="6" rx="1" fill={style.accent} />
              <rect x="37" y="25" width="8" height="6" rx="1" fill={style.accent} />
              <path
                d="M24 41 H40"
                stroke={style.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          )}

          {mood === "confused" && (
            <>
              <rect x="19" y="27" width="8" height="4" rx="1" fill={style.accent} />
              <circle cx="41" cy="28" r="4" stroke={style.accent} strokeWidth="2.8" />
              <path
                d="M24 42 Q32 38 40 42"
                stroke={style.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          )}

          {mood === "compromised" && (
            <>
              <path
                d="M19 24 L27 32 M27 24 L19 32"
                stroke={style.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M37 24 L45 32 M45 24 L37 32"
                stroke={style.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M21 42 L27 38 L33 43 L39 38 L43 42"
                stroke={style.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {mood === "defended" && (
            <>
              <path
                d="M19 30 L23 26 L27 30"
                stroke={style.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M37 30 L41 26 L45 30"
                stroke={style.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M23 40 Q32 45 41 40"
                stroke={style.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
      </motion.div>

      <div className="flex flex-1 items-center justify-between gap-2">
        <span className="text-[20px] font-bold tracking-wide text-white">
          {name}
        </span>
        <span
          className={`rounded-md border px-3 py-1 text-[18px] font-bold tracking-wider ${style.pillClass}`}
        >
          {style.label}
        </span>
      </div>
    </div>
  );
}
