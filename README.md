# AI test agent

[![tests](https://github.com/DShikha11/ai-test-agent/actions/workflows/tests.yml/badge.svg)](https://github.com/DShikha11/ai-test-agent/actions/workflows/tests.yml)

A simple agent that turns written requirements into Playwright tests, runs them and creates a report.

```mermaid
flowchart LR
  A[requirements.md] --> B[Claude plans the tests] --> C[Agent writes Playwright tests] --> D[Run in browser] --> E[HTML report]
```

![Report from a demo run](report.png)

## Run it

You need Node.js 22.

```bash
npm ci
npx playwright install chromium
npm run demo      # uses saved-plan.json, no API key
npm run report
```

To let Claude write the plan, set `ANTHROPIC_API_KEY` and run `npm run agent`. This uses paid API credits. The screenshot and the CI run use demo mode.

Claude returns test data only, not code. The agent turns that data into TypeScript tests, so every test follows the same pattern.

Built with AI assistance (Claude Code). The app and data are made up for this demo.
