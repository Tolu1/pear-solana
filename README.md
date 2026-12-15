# Every checkout on the internet now accepts crypto.

Pear turns any checkout, in every nook and cranny of the internet, into one that takes any token in your Solana wallet: SOL, stablecoins, or the long tail of memecoins and community tokens no store will ever accept. You pay from your wallet, and Pear's agent completes the purchase. The merchant never has to integrate anything.

CoinGecko decides what each token is worth and whether it is safe to take.

Built for the Long Tail hackathon (CoinGecko API × Superteam), Consumer Apps track. Backed by [Forbes Family Group](https://forbesfamilygroup.com) and [Cornerstone VC](https://www.cornerstonevc.co).

**[Watch the demo](https://youtu.be/_7ocoFhN2yE)** · [pearextension.com](https://pearextension.com)

## How it works

1. Sign up by connecting your Solana wallet on Pear's own page. No site ever asks for your wallet.
2. Open Pear on any checkout. Pear finds the total and prices it in any token you hold, using CoinGecko.
3. Pick a token. Pear shows what CoinGecko found about it and warns you before you pay with a risky one.
4. Approve one transaction in your wallet.
5. Pear's agent completes the purchase for you.

<p>
  <img src="docs/screenshots/pay-with.png" width="240" alt="Choosing a token to pay with, each checked by CoinGecko" />
  <img src="docs/screenshots/risky-token.png" width="240" alt="Pear asks before paying with a token CoinGecko flagged" />
  <img src="docs/screenshots/checkout.png" width="240" alt="A checkout priced in WIF" />
</p>

## How CoinGecko API is used

CoinGecko is the decision maker in every payment. Pear's backend calls the CoinGecko Pro API (key from the `COINGECKO_API_KEY` environment variable, never sent to the extension):

| Endpoint | What Pear uses it for |
| --- | --- |
| `/onchain/networks/solana/tokens/multi/{addresses}` | Name, symbol, logo, USD price and pool liquidity of every token in the wallet. Values each holding and sorts the "Pay with" list. |
| `/onchain/networks/solana/tokens/{address}/info` | Safety facts: honeypot flag, mint and freeze authority, top 10 holder share, GeckoTerminal trust score and verification. |
| `/coins/usd-coin` | The USDC price, which sets exactly how much USDC Pear must receive for a checkout total. |

From that data Pear decides, per token:

- **Blocked:** honeypot, freeze authority on an unverified token, under $10k of liquidity, or no CoinGecko price.
- **Needs confirmation:** top 10 wallets hold over 50%, more can be minted, trust score under 30, or a freezable verified token. Pear shows what CoinGecko found before you choose it.
- **Used directly:** everything else. SOL and USDC skip the checks.

The checkout screen shows CoinGecko's market price for the token, and every screen with CoinGecko data credits it.

## How Solana is used

- **Wallet connection and sign-up** through the Wallet Standard, so Phantom, Solflare, Backpack and other Solana wallets work without per-wallet code.
- **Balances** read from Solana RPC (`getBalance`, `getTokenAccountsByOwner` for both token programs).
- **One-transaction payment:** the backend asks Jupiter for an ExactOut swap whose output goes straight to Pear's USDC account. The wallet signs and sends a single transaction: your token is swapped and exactly the USDC owed lands with Pear. Pear never holds your token. Paying with USDC is a plain SPL transfer.
- **Price protection:** if the token now costs more than 2% above the quote, Pear asks you to refresh instead of overpaying, and the swap itself is capped at 0.5% slippage.
- **On-chain verification:** before a card is issued, the backend reads the confirmed transaction and checks your wallet sent it and Pear's USDC balance rose by at least the amount owed.

## Built from 1 December

Pear existed before the hackathon as an EVM prototype (USDC on Base and Arc), imported in the first commit. Everything below was built from 1 December:

- Sign-up with a Solana wallet on Pear's own page, in a small window that closes itself.
- Reading every token in a Solana wallet, priced and safety-checked by CoinGecko.
- The "Pay with" token chooser, safety badges and the risky-token confirmation.
- Quotes in any Solana token: CoinGecko prices the USDC owed, Jupiter works out the token amount.
- Paying in one Solana transaction that swaps any token to exact USDC, signed in the user's own wallet.
- Verifying Solana payments on chain before issuing a card.
- The move to CoinGecko's Pro API.

## Setup

Requirements: Node 22, pnpm 10, a Postgres database (Pear uses [Neon](https://neon.tech)), a CoinGecko Pro API key and an Anthropic API key.

```bash
pnpm install
```

Copy each app's `.env.example` to `.env` and fill it in. [`.env.example`](.env.example) at the root lists every variable in one place.

```bash
cd apps/backend && pnpm db:migrate && pnpm dev   # API on :3001
```

```bash
cd apps/ai && pnpm dev                           # agent server on :3002
```

```bash
cd apps/web && pnpm dev                          # sign-up page on :3000
```

```bash
cd apps/extension && pnpm build                  # then load apps/extension/dist
```

To load the extension, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick `apps/extension/dist`.

## What's next

- Move the USDC Pear receives on Solana to Base automatically with Circle's CCTP, to refill the balance that funds cards.
- Support more checkout currencies than USD.

## Architecture

| Path | What it does |
| --- | --- |
| `apps/extension` | Chrome extension, wallet and payment |
| `apps/backend` | Payments, verification and cards |
| `apps/ai` | Agent server that completes checkout |
| `packages/agent-core` | Shared browser agent library |
| `apps/web` | pearextension.com |
