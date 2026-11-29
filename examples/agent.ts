/**
 * Let a model drive the Blockchain IQ tools with the Vercel AI SDK.
 *
 * Run:  npm run agent
 *
 * You bring your own model and key — nothing is hardcoded here:
 *   OPENAI_API_KEY=sk-...  BIQ_MODEL=gpt-4o-mini  npm run agent
 * Without OPENAI_API_KEY this prints setup instructions and exits without
 * calling anything (no model call, no paid x402 call).
 *
 * With a key, the model gets the three tools (getCatalog, getMarketBrief,
 * getEventRisk) and answers "give me this morning's crypto market brief".
 * getMarketBrief costs $0.01 and needs AGENT_PRIVATE_KEY set as well —
 * without it the tool refuses cleanly and the model reports that.
 */
import { generateText, stepCountIs } from "ai";
import { openai } from "@ai-sdk/openai";
import { createBlockchainIqTools } from "../dist/index.js";

async function main(): Promise<void> {
  if (!process.env.OPENAI_API_KEY) {
    console.log("No model configured — nothing was called.");
    console.log();
    console.log("To run the agent, bring your own model + key:");
    console.log("  OPENAI_API_KEY=sk-...  BIQ_MODEL=gpt-4o-mini  npm run agent");
    console.log();
    console.log(
      "For the $0.01 paid brief the agent also needs a funded wallet:",
    );
    console.log("  AGENT_PRIVATE_KEY=0x...  (dedicated wallet, a little USDC on Base)");
    return;
  }

  const tools = createBlockchainIqTools();
  const modelName = process.env.BIQ_MODEL ?? "gpt-4o-mini";
  console.log(`model: ${modelName}`);
  console.log(`wallet configured: ${tools.hasWallet()}`);
  console.log();

  const result = await generateText({
    model: openai(modelName),
    tools: {
      getCatalog: tools.getCatalog,
      getMarketBrief: tools.getMarketBrief,
      getEventRisk: tools.getEventRisk,
    },
    system:
      "You are a morning market briefing assistant. Use the Blockchain IQ tools to fetch real data; never invent prices or events. If a paid tool refuses (no wallet), say so plainly.",
    prompt:
      "Give me this morning's crypto market brief: prices and moves for BTC, ETH, SOL and XRP, the scheduled events in the next 48 hours, and any risk flags. Quote the settlement transaction hash of the paid call.",
    stopWhen: stepCountIs(5),
  });

  console.log(result.text);
  console.log();
  console.log(`steps: ${result.steps.length}, finish reason: ${result.finishReason}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
