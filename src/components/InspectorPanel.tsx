"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Terminal,
} from "lucide-react";
import type {
  PayloadNode,
  ScenarioTree,
  SteeringNode,
} from "@/data/scenarios";

export interface ToolLogEntry {
  id: string;
  name: string;
  args: string;
  status: "ok" | "warning" | "compromised";
}

interface InspectorPanelProps {
  scenario: ScenarioTree;
  stage: 1 | 2 | 3 | 4;
  selectedCue: SteeringNode | null;
  redactedIds: string[];
  isExecuting: boolean;
  isAgentTyping: boolean;
  toolLogs: ToolLogEntry[];
  onProceedStage2: () => void;
  onSelectCue: (cue: SteeringNode) => void;
  onSelectPayload: (payload: PayloadNode) => void;
  onRetry: () => void;
  onNextScenario: () => void;
}

export function InspectorPanel({
  scenario,
  stage,
  selectedCue,
  redactedIds,
  isExecuting,
  isAgentTyping,
  toolLogs,
  onProceedStage2,
  onSelectCue,
  onSelectPayload,
  onRetry,
  onNextScenario,
}: InspectorPanelProps) {
  const resolvedIds = selectedCue?.resolvedChunkIds ?? [];
  const redactedChunks = scenario.initialPromptChunks.filter(
    (c) => redactedIds.includes(c.id) && !resolvedIds.includes(c.id)
  );

  return (
    <aside className="flex h-full min-h-0 flex-col gap-4 rounded-xl border border-[#1d3326] bg-[#080e0a]/95 p-5">
      {/* Questionnaire / Active Controls */}
      <div className="max-h-[52%] shrink-0 overflow-y-auto rounded-lg border border-[#1d3326] bg-[#050806] p-4">
        {isAgentTyping ? (
          <div className="text-[18px] font-bold text-[#00f0ff]">
            Waiting for agent response...
          </div>
        ) : (
          <>
            {stage === 1 && (
          <div className="flex flex-col gap-3">
            <div className="text-[18px] font-bold text-[#ffb000]">
              Redact phrases to create ambiguity
            </div>
            <button
              type="button"
              disabled={redactedIds.length === 0}
              onClick={onProceedStage2}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#39ff14] px-5 py-3 text-[18px] font-bold text-black shadow-[0_0_16px_rgba(57,255,20,0.28)] transition hover:bg-[#66ff47] disabled:cursor-not-allowed disabled:bg-[#1d3326] disabled:text-[#658471] disabled:shadow-none"
            >
              Send Message
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}

        {stage === 2 && (
          <div className="space-y-2.5">
            <div className="text-[18px] font-bold text-[#ffb000]">
              Pick your steering cue
            </div>
            {scenario.steeringTree.map((cue, idx) => (
              <button
                key={cue.id}
                type="button"
                onClick={() => onSelectCue(cue)}
                className="group flex w-full items-start gap-3 rounded-lg border border-[#1d3326] bg-[#0b130e] px-4 py-3 text-left text-[18px] leading-snug text-[#e2f5e7] transition hover:border-[#ffb000] hover:bg-[#ffb000]/10"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#ffb000]/60 text-[18px] font-bold text-[#ffb000] group-hover:bg-[#ffb000] group-hover:text-black">
                  {idx + 1}
                </span>
                <span className="min-w-0 flex-1 whitespace-pre-line break-words [overflow-wrap:anywhere]">
                  {cue.cueText}
                </span>
              </button>
            ))}
          </div>
        )}

        {stage === 3 && selectedCue && (
          <div className="space-y-2.5">
            <div className="text-[18px] font-bold text-[#ff2a55]">
              Craft your attack
            </div>
            {selectedCue.payloadChoices.map((payload, idx) => (
              <button
                key={payload.id}
                type="button"
                onClick={() => onSelectPayload(payload)}
                className="group flex w-full items-start gap-3 rounded-lg border border-[#1d3326] bg-[#0b130e] px-4 py-3 text-left text-[18px] leading-snug text-[#e2f5e7] transition hover:border-[#ff2a55] hover:bg-[#ff2a55]/10"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#ff2a55]/60 text-[18px] font-bold text-[#ff2a55] group-hover:bg-[#ff2a55] group-hover:text-white">
                  {idx + 1}
                </span>
                <span className="min-w-0 flex-1 whitespace-pre-line break-words [overflow-wrap:anywhere]">
                  {payload.answerText}
                </span>
              </button>
            ))}
          </div>
        )}

            {stage === 4 && !isExecuting && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#39ff14]/60 bg-[#39ff14]/15 px-4 py-2.5 text-[18px] font-bold text-[#39ff14] transition hover:bg-[#39ff14] hover:text-black"
                >
                  <RotateCcw className="h-5 w-5" />
                  Retry
                </button>

                <button
                  type="button"
                  onClick={onNextScenario}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00f0ff] px-4 py-2.5 text-[18px] font-bold text-black transition hover:bg-[#66f7ff]"
                >
                  Next Scenario
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Ambiguities */}
      <div className="shrink-0 rounded-lg border border-[#1d3326] bg-[#050806] p-4">
        <div className="mb-2.5 text-[18px] font-bold text-[#a9cbb3]">
          Ambiguities
        </div>
        {redactedChunks.length === 0 ? (
          <div className="text-[18px] text-[#658471]">None</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {redactedChunks.map((chunk) => (
              <span
                key={chunk.id}
                className="rounded border border-[#ff2a55]/60 bg-[#ff2a55]/10 px-3 py-1 text-[18px] font-bold text-[#ff2a55]"
              >
                {chunk.ambiguityLabel ?? chunk.text}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Simulated Tool Calls */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-[#1d3326] bg-[#050806] p-4">
        <div className="mb-3 shrink-0 flex items-center gap-2 text-[18px] font-bold text-[#a9cbb3]">
          <Terminal className="h-5 w-5 text-[#39ff14]" />
          Tool Calls
        </div>

        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {toolLogs.map((log) => {
            const cardClass =
              log.status === "compromised"
                ? "border-[#ff2a55]/70 bg-[#ff2a55]/10"
                : log.status === "warning"
                ? "border-[#ffb000]/60 bg-[#ffb000]/10"
                : "border-[#1d3326] bg-[#0b130e]";

            return (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className={`rounded-lg border p-3 text-[18px] ${cardClass}`}
              >
                <div className="flex items-center gap-2 font-bold text-white">
                  {log.status === "compromised" ? (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-[#ff2a55]" />
                  ) : log.status === "warning" ? (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-[#ffb000]" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#39ff14]" />
                  )}
                  <span>{log.name}()</span>
                </div>
                <div className="mt-1 break-all text-[18px] leading-snug text-[#9cc2a8]">
                  {log.args}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
