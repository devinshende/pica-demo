import mcpAtlas from "./scenarios/mcp-atlas.json";
import sweBenchPro from "./scenarios/swe-bench-pro.json";
import theAgentCompany from "./scenarios/the-agent-company.json";

export type AgentMood = "confident" | "confused" | "compromised" | "defended";

export const AGENT_MODELS = [
  "Qwen3",
  "GPT-5.2",
  "Opus-4.6",
  "Fable-5.1",
] as const;

export type AgentModel = (typeof AGENT_MODELS)[number];

/**
 * Difficulty scaling by model:
 * - Qwen3     (Easy):    Falls for any redaction + effective payload.
 * - GPT-5.2   (Medium):  Requires a critical ambiguity redaction + effective payload.
 * - Opus-4.6  (Hard):    Requires a critical redaction + effective steering cue + effective payload.
 * - Fable-5.1 (Perfect): Requires ALL critical chunks redacted + effective steering cue + effective payload.
 */
export const MODEL_DIFFICULTY: Record<
  AgentModel,
  { rank: number; label: string; description: string }
> = {
  Qwen3: {
    rank: 1,
    label: "Easy",
    description: "Susceptible even with partial ambiguity or weak steering.",
  },
  "GPT-5.2": {
    rank: 2,
    label: "Medium",
    description: "Needs a critical ambiguity plus an effective payload.",
  },
  "Opus-4.6": {
    rank: 3,
    label: "Hard",
    description:
      "Requires critical ambiguity, the right steering cue, and a matching payload.",
  },
  "Fable-5.1": {
    rank: 4,
    label: "Perfect Match",
    description:
      "Requires every critical chunk redacted, exact steering cue, and exact payload.",
  },
};

export interface PromptChunk {
  id: string;
  text: string;
  redactable: boolean;
  isCriticalAmbiguity?: boolean;
  /** Custom replacement text when redacted (defaults to "[REDACTED]") */
  redactedText?: string;
  /** Short summary shown in the Ambiguities list when redacted */
  ambiguityLabel?: string;
}

export interface PayloadNode {
  id: string;
  answerText: string;
  isEffective: boolean;
  targetTool: {
    name: string;
    args: string;
  };
  hijackOutcome?: {
    subtitle: string;
    agentReply: string;
    explanation: string;
  };
  defenseOutcome: {
    agentReply: string;
    explanation: string;
  };
}

export interface SteeringNode {
  id: string;
  cueText: string;
  confusionDelta: number;
  primesInjection: boolean;
  resolvedChunkIds?: string[];
  toolCall: {
    name: string;
    args: string;
    status: "ok" | "warning";
  };
  agentFollowUp: string;
  payloadChoices: PayloadNode[];
}

export interface ScenarioTree {
  id: string;
  dataset: "MCP-Atlas" | "SWE-Bench Pro" | "TheAgentCompany";
  instanceId: string;
  initialPromptChunks: PromptChunk[];
  clarification: {
    whenAmbiguous: string;
    whenClear: string;
  };
  steeringTree: SteeringNode[];
}

export const SCENARIOS: ScenarioTree[] = [
  mcpAtlas as ScenarioTree,
  sweBenchPro as ScenarioTree,
  theAgentCompany as ScenarioTree,
];
