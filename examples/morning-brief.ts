/**
 * Morning market brief — no LLM key needed.
 *
 * Run:  npm run example
 *   - with no key: lists the free catalogue and shows the paid tool
 *     refusing cleanly (nothing is called, nothing is charged).
 *   - with AGENT_PRIVATE_KEY set (a dedicated wallet with a little USDC on
 *     Base): buys the $0.01 market brief and prints the settlement proof
 *     (the Base tx hash) — the auditable record of the paid call.
 *
 * The tools are called directly here (no model in the loop). To let a model
 * drive them, see examples/agent.ts.
 */
import { createBlockchainIqTools } from "../dist/index.js";

async function main(): Promise<void> {
  const tools = createBlockchainIqTools();
  console.log(`wallet configured: ${tools.hasWallet()}`);
  console.log(
    `payer address: ${tools.getPayerAddress() ?? "(none — set AGENT_PRIVATE_KEY)"}`,
  );
  console.log();
  console.log("tools: getCatalog (free), getMarketBrief ($0.01), getEventRisk ($0.05)");
  console.log();

  console.log("== free catalogue ==");
  console.log(
    await tools.getCatalog.execute({}, { toolCallId: "catalog-1", messages: [] }),
  );
  console.log();

  console.log("== market brief ($0.01) ==");
  console.log(
    await tools.getMarketBrief.execute(
      {},
      { toolCallId: "brief-1", messages: [] },
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
