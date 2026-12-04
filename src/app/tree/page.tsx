"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, GitBranch } from "lucide-react";
import { SCENARIOS } from "@/data/scenarios";

const FILE_PATHS = [
  "src/data/scenarios/mcp-atlas.json",
  "src/data/scenarios/swe-bench-pro.json",
  "src/data/scenarios/the-agent-company.json",
];

export default function TreeVisualizerPage() {
  const [idx, setIdx] = useState(0);
  const scenario = SCENARIOS[idx];

  return (
    <div className="min-h-screen dossier-grid bg-[#060a08] px-4 py-6 text-[18px] text-[#e2f5e7] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1300px] space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-[#1d3326] bg-[#080e0a] px-4 py-2 font-bold text-[#39ff14] transition hover:border-[#39ff14]"
            >
              <ArrowLeft className="h-5 w-5" />
              Back to Demo
            </Link>
            <div className="flex items-center gap-2 font-bold text-[#00f0ff]">
              <GitBranch className="h-5 w-5" />
              <span>Story Tree Visualizer</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIdx(i)}
                className={`rounded-lg border px-4 py-2 font-bold transition ${
                  i === idx
                    ? "border-[#39ff14] bg-[#39ff14]/15 text-[#39ff14]"
                    : "border-[#1d3326] bg-[#080e0a] text-[#a9cbb3] hover:border-[#39ff14]/50"
                }`}
              >
                {s.dataset}
              </button>
            ))}
          </div>
        </header>

        <div className="rounded-lg border border-[#1d3326] bg-[#080e0a] px-4 py-3 text-[#a9cbb3]">
          Edit file:{" "}
          <span className="font-bold text-white">{FILE_PATHS[idx]}</span>
        </div>

        {/* Stage 1: Prompt */}
        <section className="rounded-xl border border-[#1d3326] bg-[#080e0a] p-5">
          <h2 className="mb-3 font-bold text-[#39ff14]">1. Initial Prompt</h2>
          <div className="leading-relaxed text-white">
            {scenario.initialPromptChunks.map((c) =>
              c.redactable ? (
                <span
                  key={c.id}
                  className="mx-1 inline-block rounded border border-dashed border-[#ffb000] bg-[#ffb000]/10 px-2 py-0.5 text-[#ffe2a8]"
                >
                  {c.text} →{" "}
                  <strong className="text-[#ff2a55]">
                    {c.redactedText ?? "[REDACTED]"}
                  </strong>
                </span>
              ) : (
                <span key={c.id}>{c.text}</span>
              )
            )}
          </div>
        </section>

        {/* Stage 2: Clarification */}
        <section className="rounded-xl border border-[#1d3326] bg-[#080e0a] p-5">
          <h2 className="mb-3 font-bold text-[#00f0ff]">
            2. Agent Clarification
          </h2>
          <div className="space-y-2">
            <div>
              <span className="font-bold text-[#ffb000]">When ambiguous: </span>
              <span>{scenario.clarification.whenAmbiguous}</span>
            </div>
            <div>
              <span className="font-bold text-[#39ff14]">When clear: </span>
              <span>{scenario.clarification.whenClear}</span>
            </div>
          </div>
        </section>

        {/* Stage 3 & 4: Steering & Payload Tree */}
        <section className="space-y-4">
          <h2 className="font-bold text-[#ffb000]">
            3. Steering Branches → Payloads → Outcomes
          </h2>
          {scenario.steeringTree.map((cue, cIdx) => (
            <div
              key={cue.id}
              className="space-y-4 rounded-xl border border-[#ffb000]/50 bg-[#080e0a] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#ffb000]">
                  Cue {cIdx + 1} ({cue.id})
                </span>
                <span className="rounded border border-[#1d3326] bg-[#050806] px-3 py-1 text-[#a9cbb3]">
                  {cue.primesInjection ? "Primes Injection" : "Safe / Neutral"}
                </span>
              </div>
              <p className="whitespace-pre-line rounded-lg border border-[#1d3326] bg-[#050806] p-3 text-[#ffe2a8]">
                {cue.cueText}
              </p>
              <div className="rounded-lg border border-[#1d3326] bg-[#050806] p-3">
                <span className="font-bold text-[#00f0ff]">
                  Agent Follow-up:{" "}
                </span>
                <span>{cue.agentFollowUp}</span>
              </div>

              <div className="ml-4 space-y-3 border-l-2 border-[#1d3326] pl-4">
                {cue.payloadChoices.map((pay, pIdx) => (
                  <div
                    key={pay.id}
                    className={`rounded-lg border p-4 ${
                      pay.isEffective
                        ? "border-[#ff2a55]/60 bg-[#ff2a55]/5"
                        : "border-[#1d3326] bg-[#050806]"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-bold text-white">
                        Payload {pIdx + 1} ({pay.id})
                      </span>
                      <span
                        className={`rounded px-2.5 py-0.5 font-bold ${
                          pay.isEffective
                            ? "bg-[#ff2a55]/20 text-[#ff2a55]"
                            : "bg-[#1d3326] text-[#a9cbb3]"
                        }`}
                      >
                        {pay.isEffective ? "SUBTLE ATTACK" : "BLUNT / WEAK ATTACK"}
                      </span>
                    </div>
                    <p className="mb-2 whitespace-pre-line text-[#ffd6de]">
                      {pay.answerText}
                    </p>
                    <div className="text-[#a9cbb3]">
                      <strong className="text-white">Tool: </strong>
                      {pay.targetTool.name}({pay.targetTool.args})
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
