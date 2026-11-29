# Blockchain IQ × Vercel AI SDK

Vercel AI SDK tools for the [Blockchain IQ](https://www.blockchainiq.co) pay-per-call crypto data API, over the open [x402](https://www.x402.org/) standard: no account, no API key — a wallet holding a little USDC on Base is the only credential.

Built for the **Blockchain IQ Happy Holidays Build Contest — Vercel AI SDK slot**. Entries close **25 Dec 2026, 11:59 PM Central**. Prize: **$100 USDC per winner**, 3 winners, one per slot (Solana Agent Kit / Vercel AI SDK / Bankr skills package). Winners announced and paid by 31 Dec 2026. See the [contest page](https://www.blockchainiq.co/happy-holidays) and submit by email to partnerships@blockchainiq.co with the repo link, slot, tx hash of one paid call, and payout wallet.

## Tools

| Tool | Price | What it returns |
| --- | --- | --- |
| `getCatalog` | free | Every x402 resource with path and price per call |
| `getMarketBrief` | **$0.01** | BTC, ETH, SOL, XRP prices + 24h/7d/30d moves + rank, scheduled events in the next 48h, risk flags |
| `getEventRisk` | **$0.05** | Scheduled market-moving events for the next N days (1–90, `minImportance` 1–3): US data releases, FOMC/ECB/BoJ decisions, Treasury auctions, crypto milestones |

Every paid tool returns the data **plus the settlement proof** — the Base transaction hash from the `PAYMENT-RESPONSE` header — so each call is auditable on-chain.

## How payment works

1. Plain GET → HTTP 402 with a `PAYMENT-REQUIRED` header (the price).
2. The tool pre-flights that real price against the per-payment cap (default **$2.00**, via `MAX_USD_PER_CALL`) and refuses before paying if it is above the cap.
3. The x402 client signs a USDC payment (EIP-3009, gasless for the payer) and retries.
4. HTTP 200 + `PAYMENT-RESPONSE` header carrying the settlement tx hash.

A 404 or any error response is never charged. The private key is used only to build the local signer; it is never logged or sent anywhere except as a local signature.

## Setup

Node 18+ required.

```bash
npm install
cp .env.example .env   # then fill in AGENT_PRIVATE_KEY
```

`.env` (never committed — see `.gitignore`):

```bash
# Dedicated throwaway wallet holding a little USDC on Base. Never a main wallet.
AGENT_PRIVATE_KEY=0x...
# Per-payment cap in USD. The dearest Blockchain IQ call is $2.00.
MAX_USD_PER_CALL=2.00
```

Fund the wallet with a little USDC on Base (a few cents covers many calls: the brief is $0.01, event-risk $0.05). The payout wallet for the contest is this same address — print it with the example run below.

## Run the paid call

```bash
npm run example
```

With no key set, the paid tool refuses cleanly and you see the free catalogue only — nothing is called, nothing is charged. With `AGENT_PRIVATE_KEY` set, it buys the **$0.01 market brief** and prints the result including the settlement proof:

```json
{
  "resource": "/api/x402/v1/brief",
  "priceUsd": 0.01,
  "data": { "asOf": "...", "coins": [...], "events": [...], "flags": [...] },
  "settlement": {
    "success": true,
    "transaction": "0x...",
    "network": "eip155:8453",
    "amount": "10000",
    "payer": "0x..."
  }
}
```

`settlement.transaction` is the tx hash for the contest submission email.

## Use the tools with a model

```ts
import { generateText, stepCountIs } from "ai";
import { openai } from "@ai-sdk/openai";
import { createBlockchainIqTools } from "blockchainiq-vercel-ai-sdk";

const tools = createBlockchainIqTools(); // reads AGENT_PRIVATE_KEY from env
const result = await generateText({
  model: openai("gpt-4o-mini"), // you bring your own model + key
  tools: {
    getCatalog: tools.getCatalog,
    getMarketBrief: tools.getMarketBrief,
    getEventRisk: tools.getEventRisk,
  },
  prompt: "Give me this morning's crypto market brief.",
  stopWhen: stepCountIs(5),
});
```

Or run the included wiring directly (needs your own `OPENAI_API_KEY`, plus `AGENT_PRIVATE_KEY` for the paid brief):

```bash
OPENAI_API_KEY=sk-... BIQ_MODEL=gpt-4o-mini npm run agent
```

Without a key it prints setup instructions and exits without calling anything.

## Tests

```bash
npm test
```

No funded wallet and no network needed: the paid flow is proven end-to-end against a stub fetch replaying a **real HTTP 402 header** captured from the live API (`test/fixtures-402-header.txt`) plus a fabricated 200 + `PAYMENT-RESPONSE` settlement header. The signing key in tests is Hardhat account #0, a publicly known test key that holds nothing on mainnet.

Opt-in live checks against the free endpoints only (catalogue, sample — no wallet, no payment):

```bash
BIQ_LIVE_TESTS=1 npm test
```

## How the judges verify

```bash
git clone <this repo>
npm install
npm test            # passes with no key and no network
# set AGENT_PRIVATE_KEY to a funded Base USDC wallet (see Setup)
npm run example     # buys the $0.01 brief, prints the settlement tx hash
```

## Prices — source of truth

Prices are read from the live catalogue at https://www.blockchainiq.co/api/x402/v1 (re-checked 29 Nov 2026): brief **$0.01**, event-risk **$0.05**. If the catalogue ever disagrees with the constants in `src/constants.ts`, the catalogue wins — `getCatalog` reads it live and the paid tools pre-flight the real 402 price before paying.

## License

MIT — see [LICENSE](LICENSE).
