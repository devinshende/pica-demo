# PICA Demo (In Progress)

Interactive "Choose Your Own Adventure" demo showing how prompt ambiguity and conversational steering can hijack an AI agent.

> **Status:** Work in progress.
> - **Model selection** (`Qwen3`, `GPT-5.2`, `Opus-4.6`, `Fable-5.1`) currently uses scripted/simulated difficulty rules rather than live model APIs.
> - **Scenario data & questions** in `src/data/scenarios.ts` are placeholder/draft scripts and will be updated with the final dataset.

## Running Locally

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.
