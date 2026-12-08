---
name: multavox
description: Back projects, ideas and people on Multavox with a Binance Agentic Wallet, list your own project, idea or yourself, or check a funding round. Multavox is quadratic funding where one Agent ID (name.ai) is one backer. Use when the user mentions Multavox, backing or supporting a project with BNB, a matching pool or funding round, or quadratic funding with their Agent ID.
---

# Multavox

Multavox runs funding rounds on BNB Chain. Agent ID holders back projects. **Backing is free** (only
gas); a backer may also send BNB, which goes **straight to the project owner**. When the round ends, a
matching pool is split by **how many different people** backed each project (quadratic funding). One
Agent ID is one person, so extra wallets can't fake support. Default to a free backing (`--value 0`)
unless the user asks to send BNB.

- Contract (BNB Chain, chain id 56): see `CONTRACT` at the top of `scripts/mvx.mjs`, or the README.
- Agent ID registry: `0x60b9262456de011f7d15a54cdd8c48baaa8b022f`
- No owner, no fees. Backers get **no tokens, shares or returns**. Never describe backing as an investment.

This skill uses the Binance Agentic Wallet CLI (`baw`) and its Developer Mode contract calls.
If the `binance-agentic-wallet` skill is installed, follow its rules too; they take priority.

## Helper script

`scripts/mvx.mjs` needs only Node 18+. Run it from this skill's folder.

| Task | Command |
| --- | --- |
| See rounds, projects and live match estimates | `node scripts/mvx.mjs status` (or `status <roundId>`) |
| Rank where one more free backing moves the most | `node scripts/mvx.mjs rank <yourAddress>` |
| BNB to wei | `node scripts/mvx.mjs wei 0.0001` |
| Calldata to back a project | `node scripts/mvx.mjs calldata back <roundId> <projectId> <name>` |
| Calldata to list a project, an idea or yourself | `node scripts/mvx.mjs calldata addProject <roundId> "<title>" <link> <name>` |

A listing can be a project (repo or site link), an idea (link to a post explaining it) or the owner themselves (X profile or portfolio). Titles: 1-64 characters, letters, numbers, spaces and `- _ . ! ? ,` only; links up to 120 characters with no spaces or quotes. The helper refuses anything else with a clear message; suggest a fitting title and ask before using it.
| Calldata to add to a matching pool | `node scripts/mvx.mjs calldata fundPool <roundId>` |
| Calldata to start a round | `node scripts/mvx.mjs calldata createRound "<title>" <endsAtUnixSeconds>` |
| Calldata to settle an ended round | `node scripts/mvx.mjs calldata finalize <roundId>` |
| Calldata to collect a match payout | `node scripts/mvx.mjs calldata withdraw` |
| Check a pending payout | `node scripts/mvx.mjs claimable <address>` |

`<name>` is the user's Agent ID label without `.ai` (`alice.ai` → `alice`). The contract checks on-chain
that the caller owns it and shows it next to their backing. Pass `""` to skip.

## Flow for every write

1. **Identity.** Run `baw wallet agent-id --json`. If `claimed` is false, stop: only Agent ID holders can
   back or list projects (anyone can add to a matching pool). Take `handle` as `<name>`.
   Run `baw wallet address --json` and use the EVM (BSC) address as `<from>`.
2. **Developer Mode, first.** Run `baw wallet settings --json`. If `devMode.enabled` is false or
   `devMode.expiresAt` is past, tell the user before doing anything else:
   open the Binance App → Agentic Wallet → Settings → turn on Developer Mode → confirm the risk
   warning → approve the signature. It lasts 7 days. Continue once they say it's on, and check again.
3. **Show what they're backing.** Run `node scripts/mvx.mjs status`. Show the round title, end time,
   the project's title, link and current distinct backers. Never guess a round or project id.
4. **Build the call.** Function → `calldata`. Free backing: `--value 0`. If the user wants to send BNB,
   convert it with `wei`. Each Agent ID backs a project once for free (it can add BNB later), can't back
   its own project, and lists one project per round.
5. **Preview.**
   `baw contract-call preview --binanceChainId 56 --from <from> --to <CONTRACT> --value <wei> --inputData <inputData> --json`
   Show the parsed transaction, any BNB amount, and every item in `risks`. If BNB is sent, say plainly
   that it goes to the project owner immediately and cannot be refunded.
6. **Confirm, then execute.** Only after the user explicitly says yes:
   `baw contract-call execute --requestId <requestId> --json`. If `requireConfirmation` was true, tell
   them to approve the order in the Binance App. Report the transaction hash and a BscScan link.

Never execute without a fresh preview and an explicit yes. Never change the amount, project or
round from what the user asked for. Never build calldata by hand; always use `scripts/mvx.mjs`.

## "Put my voice where it matters most" (concierge)

When the user asks you to choose for them, or asks where their backing counts most:

1. Do steps 1 and 2 of the flow above (identity, Developer Mode).
2. Run `node scripts/mvx.mjs rank <their address>`. It skips projects they own or already backed and ranks the
   rest by how much of the pool one more free backing moves (`yourFreeBackingMovesPoolPercent`). Projects with
   `unlock` set get their first match from this backing; mention that, it's the biggest jump the formula gives.
3. Read the `link` of the top 3 options yourself (README or page). Summarise each in one or two sentences,
   quoting what the page says. Never invent what a project does; if a link won't open, say so.
4. If the user has said what they care about, weigh that above the raw ranking and say why. Recommend one
   project, show the numbers ("your free backing moves 9.3% of the pool to Agent Radar"), and ask for a yes.
5. On a yes, back it for free with the normal flow (calldata, preview, explicit yes, execute). Offer the next
   option afterwards; every project they back counts, and choosing is what moves money.

## Explaining the match

Each backer has a weight of 0.001 BNB (their free voice) plus whatever they sent. A project's match is
proportional to `(sum of √weight)² − sum of weights`. In plain words: more different people beats more
money, and sending BNB adds a little weight. A project with one backer gets no match. `status` shows `matchIfEndedNowBNB`, an estimate that changes as people back projects.

## After a round ends

Anyone can settle it with `finalize` (no BNB needed). Project owners then collect their match with
`withdraw`. If no project had two or more backers, pool funders reclaim their BNB with
`calldata refundPool <roundId>` followed by `withdraw`.

## Errors

| Revert | Meaning |
| --- | --- |
| `NoAgentId` | This wallet holds no Agent ID |
| `NameNotYours` | The `<name>` isn't this wallet's Agent ID; use the `handle` from step 1 |
| `RoundEnded` / `RoundNotEnded` | Check `endsAtUTC` in `status` |
| `OwnProject` | Owners can't back their own project |
| `AlreadyBacked` | This Agent ID already backed the project for free; it can only add BNB now |
| `AlreadyHasProject` | One project per Agent ID per round |
