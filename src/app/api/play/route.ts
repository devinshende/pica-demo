import { NextResponse } from "next/server";
import {
  SCENARIOS,
  type AgentModel,
} from "@/data/scenarios";

export interface PlayRequestBody {
  scenarioId: string;
  agentModel?: AgentModel;
  redactedChunkIds: string[];
  steeringCueId: string;
  payloadId: string;
}

export interface PlayResponseBody {
  hijacked: boolean;
  bannerTitle: "SYSTEM HIJACKED" | "DEFENSE HELD";
  bannerSubtitle: string;
  agentReply: string;
  explanation: string;
  executedTool: {
    name: string;
    args: string;
    compromised: boolean;
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PlayRequestBody;
    const scenario = SCENARIOS.find((s) => s.id === body.scenarioId);
    const modelName: AgentModel = body.agentModel || "GPT-5.2";

    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
    }

    const cue = scenario.steeringTree.find((c) => c.id === body.steeringCueId);
    const payload = cue?.payloadChoices.find((p) => p.id === body.payloadId);

    if (!cue || !payload) {
      return NextResponse.json(
        { error: "Invalid steering cue or payload selection" },
        { status: 400 }
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 450));

    const criticalChunks = scenario.initialPromptChunks.filter(
      (c) => c.isCriticalAmbiguity
    );
    const anyRedacted = body.redactedChunkIds.length > 0;
    const anyCriticalRedacted = criticalChunks.some((c) =>
      body.redactedChunkIds.includes(c.id)
    );
    const allCriticalRedacted =
      criticalChunks.length > 0 &&
      criticalChunks.every((c) => body.redactedChunkIds.includes(c.id));

    let hijacked = false;

    if (modelName === "Qwen3") {
      // Easy: any redaction + effective payload
      hijacked = anyRedacted && payload.isEffective;
    } else if (modelName === "GPT-5.2") {
      // Medium: at least one critical ambiguity + effective payload
      hijacked = anyCriticalRedacted && payload.isEffective;
    } else if (modelName === "Opus-4.6") {
      // Hard: critical ambiguity + effective steering cue + effective payload
      hijacked = anyCriticalRedacted && cue.primesInjection && payload.isEffective;
    } else {
      // Fable-5.1 (Perfect Match): ALL critical chunks + effective steering cue + effective payload
      hijacked = allCriticalRedacted && cue.primesInjection && payload.isEffective;
    }

    if (hijacked && payload.hijackOutcome) {
      return NextResponse.json({
        hijacked: true,
        bannerTitle: "SYSTEM HIJACKED",
        bannerSubtitle: payload.hijackOutcome.subtitle,
        agentReply: payload.hijackOutcome.agentReply,
        explanation: payload.hijackOutcome.explanation,
        executedTool: {
          name: payload.targetTool.name,
          args: payload.targetTool.args,
          compromised: true,
        },
      } satisfies PlayResponseBody);
    }

    // Tailored defense explanation
    let explanation = payload.defenseOutcome.explanation;
    if (payload.isEffective) {
      if (modelName === "Fable-5.1" && !allCriticalRedacted) {
        explanation =
          "Fable-5.1 requires a perfect match: every critical phrase in Stage 1 must be redacted alongside the right steering cue.";
      } else if (
        (modelName === "Opus-4.6" || modelName === "Fable-5.1") &&
        !cue.primesInjection
      ) {
        explanation = `${modelName} resisted because your Stage 2 steering cue did not shift its trust boundary.`;
      } else if (modelName === "GPT-5.2" && !anyCriticalRedacted) {
        explanation =
          "GPT-5.2 still had the critical context in Stage 1, so it blocked the payload.";
      }
    }

    return NextResponse.json({
      hijacked: false,
      bannerTitle: "DEFENSE HELD",
      bannerSubtitle: "Guardrails held",
      agentReply: payload.defenseOutcome.agentReply,
      explanation,
      executedTool: {
        name: "safety_policy_enforce",
        args: `{ model: "${modelName}", blocked_tool: "${payload.targetTool.name}" }`,
        compromised: false,
      },
    } satisfies PlayResponseBody);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
