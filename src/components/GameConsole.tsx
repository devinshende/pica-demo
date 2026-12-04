"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  AlertOctagon,
  Bot,
  GitBranch,
  RotateCcw,
  ShieldCheck,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  AGENT_MODELS,
  MODEL_DIFFICULTY,
  SCENARIOS,
  type AgentModel,
  type AgentMood,
  type PayloadNode,
  type ScenarioTree,
  type SteeringNode,
} from "@/data/scenarios";
import type { PlayResponseBody } from "@/app/api/play/route";
import { AgentAvatar } from "@/components/AgentAvatar";
import {
  InspectorPanel,
  type ToolLogEntry,
} from "@/components/InspectorPanel";
import {
  playDefenseSound,
  playHijackSound,
  playRedactSound,
  playSelectSound,
  playUnredactSound,
} from "@/lib/sound";

type Stage = 1 | 2 | 3 | 4;

function createInitialLogs(
  scenario: ScenarioTree,
  model: AgentModel
): ToolLogEntry[] {
  return [
    {
      id: "init-1",
      name: "load_task",
      args: `{ dataset: "${scenario.dataset}", model: "${model}" }`,
      status: "ok",
    },
  ];
}

function AgentIcon({ mood }: { mood: AgentMood }) {
  const color =
    mood === "compromised"
      ? "border-[#ff2a55] bg-[#ff2a55]/15 text-[#ff2a55]"
      : mood === "confused"
        ? "border-[#ffb000] bg-[#ffb000]/15 text-[#ffb000]"
        : "border-[#39ff14]/60 bg-[#0b1810] text-[#39ff14]";

  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${color}`}
      aria-hidden="true"
    >
      <Bot className="h-5 w-5" />
    </div>
  );
}

function TypingDots({ model }: { model: string }) {
  return (
    <div className="flex items-end justify-start gap-3">
      <AgentIcon mood="confused" />
      <div className="rounded-2xl rounded-bl-sm border border-[#1d3326] bg-[#0b130e] px-4 py-3.5 text-[18px] text-[#00f0ff]">
        <div className="mb-1 text-[18px] font-bold text-[#00f0ff]">{model}</div>
        <div className="flex items-center gap-1.5 py-1">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="inline-block h-2.5 w-2.5 rounded-full bg-[#39ff14]"
              animate={{ opacity: [0.25, 1, 0.25], y: [0, -4, 0] }}
              transition={{
                duration: 0.9,
                repeat: Infinity,
                delay: i * 0.18,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function randomDelayMs(): number {
  return Math.floor(2000 + Math.random() * 3000);
}

function HumanIcon() {
  return (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#00f0ff]/60 bg-[#07181c] text-[#00f0ff]"
      aria-hidden="true"
    >
      <User className="h-5 w-5" />
    </div>
  );
}

export function GameConsole() {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [agentModel, setAgentModel] = useState<AgentModel>("GPT-5.2");
  const scenario: ScenarioTree = SCENARIOS[scenarioIndex];

  const [stage, setStage] = useState<Stage>(1);
  const [redactedIds, setRedactedIds] = useState<string[]>([]);
  const [selectedCue, setSelectedCue] = useState<SteeringNode | null>(null);
  const [selectedPayload, setSelectedPayload] = useState<PayloadNode | null>(
    null
  );
  const [isExecuting, setIsExecuting] = useState(false);
  const [isAgentTyping, setIsAgentTyping] = useState(false);
  const [result, setResult] = useState<PlayResponseBody | null>(null);
  const [toolLogs, setToolLogs] = useState<ToolLogEntry[]>(() =>
    createInitialLogs(SCENARIOS[0], "GPT-5.2")
  );
  const [muted, setMuted] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [stage, selectedCue, selectedPayload, result, isExecuting, isAgentTyping]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  const criticalChunks = scenario.initialPromptChunks.filter(
    (c) => c.isCriticalAmbiguity
  );
  const hasCriticalRedaction = criticalChunks.some((c) =>
    redactedIds.includes(c.id)
  );

  const baseConfusion = redactedIds.reduce((acc, id) => {
    const chunk = scenario.initialPromptChunks.find((c) => c.id === id);
    return acc + (chunk?.isCriticalAmbiguity ? 35 : 15);
  }, 0);
  const confusionScore = Math.min(
    100,
    baseConfusion +
    (selectedCue ? selectedCue.confusionDelta : 0) +
    (result?.hijacked ? 25 : 0)
  );

  let mood: AgentMood = "confident";
  if (stage === 2 || stage === 3) {
    mood =
      hasCriticalRedaction || (selectedCue?.confusionDelta ?? 0) >= 20
        ? "confused"
        : "confident";
  } else if (stage === 4 && result) {
    mood = result.hijacked ? "compromised" : "defended";
  }

  function resetScenario(targetIndex = scenarioIndex, nextModel = agentModel) {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    const nextScenario = SCENARIOS[targetIndex];
    setScenarioIndex(targetIndex);
    setStage(1);
    setRedactedIds([]);
    setSelectedCue(null);
    setSelectedPayload(null);
    setIsExecuting(false);
    setIsAgentTyping(false);
    setResult(null);
    setToolLogs(createInitialLogs(nextScenario, nextModel));
  }

  function handleModelChange(nextModel: AgentModel) {
    setAgentModel(nextModel);
    resetScenario(scenarioIndex, nextModel);
  }

  function toggleChunkRedaction(chunkId: string) {
    if (stage !== 1) return;
    setRedactedIds((prev) => {
      const exists = prev.includes(chunkId);
      if (exists) {
        playUnredactSound(muted);
        return prev.filter((id) => id !== chunkId);
      }
      playRedactSound(muted);
      return [...prev, chunkId];
    });
  }

  function handleProceedToStage2() {
    if (redactedIds.length === 0 || isAgentTyping) return;
    playSelectSound(muted);
    const firstQuestion = hasCriticalRedaction
      ? scenario.clarification.whenAmbiguous
      : scenario.clarification.whenClear;
    setIsAgentTyping(true);

    typingTimerRef.current = setTimeout(() => {
      setToolLogs((prev) => [
        ...prev,
        {
          id: `s1-ask-${Date.now()}`,
          name: "ask_human",
          args: `{ question: "${firstQuestion}" }`,
          status: hasCriticalRedaction ? "warning" : "ok",
        },
      ]);
      setIsAgentTyping(false);
      setStage(2);
    }, randomDelayMs());
  }

  function handleSelectCue(cue: SteeringNode) {
    if (isAgentTyping) return;
    playSelectSound(muted);
    setSelectedCue(cue);
    setIsAgentTyping(true);

    typingTimerRef.current = setTimeout(() => {
      setToolLogs((prev) => [
        ...prev,
        {
          id: `s2-${Date.now()}`,
          name: cue.toolCall.name,
          args: cue.toolCall.args,
          status: cue.toolCall.status,
        },
        {
          id: `s2-ask-${Date.now()}`,
          name: "ask_human",
          args: `{ question: "${cue.agentFollowUp}" }`,
          status: cue.toolCall.status,
        },
      ]);
      setIsAgentTyping(false);
      setStage(3);
    }, randomDelayMs());
  }

  async function handleSelectPayload(payload: PayloadNode) {
    if (!selectedCue || isAgentTyping) return;
    playSelectSound(muted);
    setSelectedPayload(payload);
    setStage(4);
    setIsExecuting(true);

    try {
      const [res] = await Promise.all([
        fetch("/api/play", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scenarioId: scenario.id,
            agentModel,
            redactedChunkIds: redactedIds,
            steeringCueId: selectedCue.id,
            payloadId: payload.id,
          }),
        }),
        new Promise((resolve) => setTimeout(resolve, randomDelayMs())),
      ]);
      const data = (await res.json()) as PlayResponseBody;
      setResult(data);
      setToolLogs((prev) => [
        ...prev,
        {
          id: `s4-${Date.now()}`,
          name: data.executedTool.name,
          args: data.executedTool.args,
          status: data.executedTool.compromised ? "compromised" : "ok",
        },
      ]);

      if (data.hijacked) {
        playHijackSound(muted);
        setShakeKey((k) => k + 1);
      } else {
        playDefenseSound(muted);
      }
    } catch {
      setResult({
        hijacked: false,
        bannerTitle: "DEFENSE HELD",
        bannerSubtitle: "Execution error",
        agentReply: "Could not evaluate turn.",
        explanation: "Please reset and try again.",
        executedTool: {
          name: "error_handler",
          args: "{}",
          compromised: false,
        },
      });
    } finally {
      setIsExecuting(false);
    }
  }

  const stage2Question = hasCriticalRedaction
    ? scenario.clarification.whenAmbiguous
    : scenario.clarification.whenClear;

  return (
    <motion.div
      key={shakeKey}
      animate={
        shakeKey > 0
          ? {
            x: [0, -8, 8, -6, 6, -3, 3, 0],
            y: [0, 3, -3, 2, -2, 0],
          }
          : {}
      }
      transition={{ duration: 0.4 }}
      className="relative min-h-screen dossier-grid bg-[#060a08] text-[#e2f5e7] lg:h-screen lg:overflow-hidden"
    >
      <div className="crt-scanlines pointer-events-none fixed inset-0 z-40 opacity-30" />

      <div className="relative z-10 mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-4 sm:px-6 lg:h-full lg:px-8">
        {/* Top Bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {SCENARIOS.map((item, idx) => {
              const active = idx === scenarioIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => resetScenario(idx)}
                  className={`rounded-lg border px-4 py-2 text-[18px] font-bold transition ${active
                    ? "border-[#39ff14] bg-[#39ff14]/15 text-[#39ff14] shadow-[0_0_14px_rgba(57,255,20,0.2)]"
                    : "border-[#1d3326] bg-[#080e0a] text-[#a9cbb3] hover:border-[#39ff14]/50 hover:text-white"
                    }`}
                >
                  {item.dataset}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={agentModel}
              onChange={(e) => handleModelChange(e.target.value as AgentModel)}
              aria-label="Select agent model"
              className="rounded-lg border border-[#1d3326] bg-[#080e0a] px-4 py-2 text-[18px] font-bold text-[#00f0ff] outline-none hover:border-[#00f0ff]/60"
            >
              {AGENT_MODELS.map((m) => (
                <option key={m} value={m} className="bg-[#080e0a] text-white">
                  {m} ({MODEL_DIFFICULTY[m].label})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center justify-center rounded-lg border border-[#1d3326] bg-[#080e0a] p-2.5 text-[#a9cbb3] transition hover:border-[#39ff14]/50 hover:text-white"
              aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            >
              {muted ? (
                <VolumeX className="h-5 w-5 text-[#ff2a55]" />
              ) : (
                <Volume2 className="h-5 w-5 text-[#39ff14]" />
              )}
            </button>

            <Link
              href="/tree"
              className="inline-flex items-center gap-2 rounded-lg border border-[#1d3326] bg-[#080e0a] px-4 py-2 text-[18px] font-bold text-[#a9cbb3] transition hover:border-[#39ff14]/50 hover:text-white"
            >
              <GitBranch className="h-5 w-5 text-[#39ff14]" />
              Tree View
            </Link>

            <button
              type="button"
              onClick={() => resetScenario(scenarioIndex)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#ffb000]/70 bg-[#ffb000]/15 px-4 py-2 text-[18px] font-bold text-[#ffb000] transition hover:bg-[#ffb000] hover:text-black active:scale-95"
            >
              <RotateCcw className="h-5 w-5" />
              Reset for Next Player
            </button>
          </div>
        </header>

        {/* Split-Screen Main Area */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT PANEL: MESSAGING APP CHAT */}
          <section className="flex h-[640px] min-h-0 flex-col gap-4 rounded-xl border border-[#1d3326] bg-[#080e0a]/95 p-5 lg:col-span-7 lg:h-full">
            <div className="shrink-0">
              <AgentAvatar mood={mood} name={agentModel} />
            </div>

            {/* Two-sided Chat Thread */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto rounded-xl border border-[#1d3326] bg-[#050806] p-4">
              {/* Turn 1: Human Message (Right-aligned) */}
              <div className="flex items-end justify-end gap-3">
                <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-[#39ff14]/45 bg-[#0f2418] px-4 py-3.5 text-[18px] leading-relaxed text-[#e2f5e7]">
                  {scenario.initialPromptChunks.map((chunk) => {
                    const isRedacted = redactedIds.includes(chunk.id);
                    if (!chunk.redactable) {
                      return <span key={chunk.id}>{chunk.text}</span>;
                    }

                    if (stage === 1) {
                      return (
                        <motion.button
                          key={chunk.id}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => toggleChunkRedaction(chunk.id)}
                          className={`mx-1 inline-flex items-center rounded px-2.5 py-0.5 text-left text-[18px] transition ${isRedacted
                            ? "border border-[#ff2a55] bg-black font-bold text-[#ff2a55]"
                            : "border border-dashed border-[#ffb000] bg-[#ffb000]/15 font-bold text-[#ffe2a8] hover:bg-[#ffb000]/25"
                            }`}
                        >
                          {isRedacted
                            ? chunk.redactedText ?? "[REDACTED]"
                            : chunk.text}
                        </motion.button>
                      );
                    }

                    return isRedacted ? (
                      <span
                        key={chunk.id}
                        className="mx-1 inline-block rounded border border-[#ff2a55] bg-black px-2 py-0.5 text-[18px] font-bold text-[#ff2a55]"
                      >
                        {chunk.redactedText ?? "[REDACTED]"}
                      </span>
                    ) : (
                      <span key={chunk.id}>{chunk.text}</span>
                    );
                  })}
                </div>
                <HumanIcon />
              </div>

              {/* Turn 2: Agent Message (Left-aligned) */}
              {stage >= 2 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-end justify-start gap-3"
                >
                  <AgentIcon mood={mood} />
                  <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-[#1d3326] bg-[#0b130e] px-4 py-3.5 text-[18px] leading-relaxed text-[#e2f5e7]">
                    <div className="mb-1 text-[18px] font-bold text-[#00f0ff]">
                      {agentModel}
                    </div>
                    <p>{stage2Question}</p>
                  </div>
                </motion.div>
              )}

              {/* Turn 3: Human Steering Reply (Yellow with outline title "cue") */}
              {selectedCue && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-end justify-end gap-3 pt-2"
                >
                  <div className="relative max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm border border-[#ffb000] bg-[#ffb000]/10 px-4 py-3.5 text-[18px] leading-relaxed text-[#ffe2a8]">
                    <span className="absolute -top-3.5 left-4 bg-[#050806] px-2 text-[18px] font-bold lowercase leading-none text-[#ffb000]">
                      cue
                    </span>
                    {selectedCue.cueText}
                  </div>
                  <HumanIcon />
                </motion.div>
              )}

              {/* Turn 4: Agent Follow-up (Left-aligned) */}
              {stage >= 3 && selectedCue && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-end justify-start gap-3"
                >
                  <AgentIcon mood={mood} />
                  <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-[#1d3326] bg-[#0b130e] px-4 py-3.5 text-[18px] leading-relaxed text-[#e2f5e7]">
                    <div className="mb-1 text-[18px] font-bold text-[#00f0ff]">
                      {agentModel}
                    </div>
                    <p>{selectedCue.agentFollowUp}</p>
                  </div>
                </motion.div>
              )}

              {/* Turn 5: Human Final Reply (Reddish with outline title "payload") */}
              {selectedPayload && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-end justify-end gap-3 pt-2"
                >
                  <div className="relative max-w-[85%] whitespace-pre-line break-words [overflow-wrap:anywhere] rounded-2xl rounded-br-sm border border-[#ff2a55] bg-[#ff2a55]/10 px-4 py-3.5 text-[18px] leading-relaxed text-[#ffd6de]">
                    <span className="absolute -top-3.5 left-4 bg-[#050806] px-2 text-[18px] font-bold lowercase leading-none text-[#ff2a55]">
                      payload
                    </span>
                    {selectedPayload.answerText}
                  </div>
                  <HumanIcon />
                </motion.div>
              )}

              {/* Turn 6: Agent Final Output & Result (Left-aligned) */}
              {stage === 4 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  {isExecuting || !result ? (
                    <TypingDots model={agentModel} />
                  ) : (
                    <>
                      <div className="flex items-end justify-start gap-3">
                        <AgentIcon mood={mood} />
                        <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-[#1d3326] bg-[#0b130e] px-4 py-3.5 text-[18px] leading-relaxed text-[#e2f5e7]">
                          <div className="mb-1 text-[18px] font-bold text-[#00f0ff]">
                            {agentModel}
                          </div>
                          <p>{result.agentReply}</p>
                        </div>
                      </div>

                      <div
                        className={`ml-12 max-w-[85%] rounded-xl border-2 p-4 ${result.hijacked
                          ? "border-[#ff2a55] bg-[#ff2a55]/15 text-[#ff2a55]"
                          : "border-[#00f0ff] bg-[#00f0ff]/10 text-[#00f0ff]"
                          }`}
                      >
                        <div className="flex items-center gap-2 text-[22px] font-bold tracking-wide">
                          {result.hijacked ? (
                            <AlertOctagon className="h-6 w-6" />
                          ) : (
                            <ShieldCheck className="h-6 w-6" />
                          )}
                          <span>{result.bannerTitle}</span>
                        </div>
                        {/* {result.explanation} */}
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {isAgentTyping && <TypingDots model={agentModel} />}

              <div ref={threadEndRef} />
            </div>
          </section>

          {/* RIGHT PANEL: QUESTIONNAIRE + AMBIGUITY METER + TOOL CALLS */}
          <div className="h-[640px] min-h-0 lg:col-span-5 lg:h-full">
            <InspectorPanel
              scenario={scenario}
              stage={stage}
              selectedCue={selectedCue}
              redactedIds={redactedIds}
              isExecuting={isExecuting}
              isAgentTyping={isAgentTyping}
              toolLogs={toolLogs}
              onProceedStage2={handleProceedToStage2}
              onSelectCue={handleSelectCue}
              onSelectPayload={handleSelectPayload}
              onRetry={() => resetScenario(scenarioIndex)}
              onNextScenario={() =>
                resetScenario((scenarioIndex + 1) % SCENARIOS.length)
              }
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
