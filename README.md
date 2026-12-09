<img src="docs/logo.svg" width="56" height="56" alt="" />

# Multavox

**One person, one mark. The pool follows the people.**

Multavox is quadratic funding on BNB Chain where **one Agent ID is one backer**. A sponsor puts BNB in a round's matching pool, people list a project, an idea or themselves, and Agent ID holders back the ones they believe in, **for free**. When the round ends, the pool is split by **how many different verified people** backed each project, not by who has the most money or the most wallets. Your AI agent does the backing from your Binance Agentic Wallet, and nothing happens without your yes. Nobody in the middle, Multavox included, can take the pool.

**Not just hackathons.** Any community can run a round: an ecosystem fund picking which tools to support, a protocol letting its users choose what gets built on it, a local builder hub funding its members, a hackathon adding a people's-choice prize. It starts with BNB Chain builders because that's where Agent ID lives.

- **Try it:** https://multavox.vercel.app/ (BNB Chain mainnet, reads the chain directly)
- **Contract:** [`0x3558…CB4e`](https://bscscan.com/address/0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e#code) · source verified on BscScan · no owner, no fees
- **For agents:** [`llms.txt`](https://multavox.vercel.app/llms.txt) · [`agent.json`](https://multavox.vercel.app/agent.json) · skill: `npx skills add phoenix-2203/multavox`
- **Identity:** the official Agent ID registry [`0x60b9…022f`](https://bscscan.com/address/0x60b9262456de011f7d15a54cdd8c48baaa8b022f), checked on-chain in every backing

Built for the **Binance Wallet × BNB Chain Agent ID Hackathon**. Independent project, not affiliated with or endorsed by Binance.

![Multavox homepage: one mark per verified backer and what your free mark is worth right now](docs/screenshots/home.png)

---

## Contents

[The problem](#the-problem) · [Why nothing fixes it today](#why-nothing-fixes-it-today) · [What Multavox does](#what-multavox-does) · [Take part](#take-part-in-the-community-round) · [A real round, step by step](#a-real-round-step-by-step) · [When money moves](#when-money-moves) · [Features](#features) · [Use cases](#use-cases) · [How it compares](#how-it-compares) · [Why BNB Chain and Agent ID](#why-bnb-chain-and-agent-id) · [Potential](#potential) · [Live on mainnet](#live-on-mainnet) · [Screens](#screens) · [What has been verified](#what-has-been-verified) · [Trust model and limits](#trust-model-and-limits) · [Architecture](#architecture) · [Run it](#run-it) · [Roadmap](#roadmap)

---

## The problem

Quadratic funding is the fairest way we know to split a funding pool: a project's match grows with **how many people** support it, not how much the richest backer gives. Gitcoin, its best-known home, has run it since 2019 and distributed over $60M. It has the same three weak spots everywhere it runs:

| What happens | Real example | Source |
|---|---|---|
| **Fake people take the match.** One person with many wallets looks like many supporters. | In Gitcoin Grants Round 12, **27.9% of users, representing 21.7% of contributions, were flagged** as likely fake. In Round 14 it was **35.8% of users and 26.9% of contributions**. | [BlockScience GR12 report](https://hackmd.io/@bsci-gitcoin/HJdaK6yoY), [Gitcoin GR14 governance brief](https://gov.gitcoin.co/t/gr14-governance-brief/11050) |
| **Honest builders get punished.** | A grant team hit by fraudulent donations said it was put in a position where it had to prove its own innocence. | [Gitcoin governance forum](https://gov.gitcoin.co/t/sybil-defence-ideas-for-gitcoin-and-grant-owners/11611) |
| **The crowd shrinks.** Every identity check and every donation is a reason to give up. | Gitcoin's OSS rounds went from **28,190 unique donors (GG22, Oct 2024)** to **9,991 (GG23, Apr 2025)** to **1,286 (GG24, Oct 2025)**. | [GG24 retrospective](https://gov.gitcoin.co/t/gg24-oss-qf-on-giveth-retrospective/24890) |
| **Sponsors end up carrying it.** | In GG22, $1.52M of matching met $295k from the crowd (5.1×); in GG24, $300k met $36.7k (8.2×). The "many voices" signal that quadratic funding is for is getting thinner. | [GG24 retrospective](https://gov.gitcoin.co/t/gg24-oss-qf-on-giveth-retrospective/24890) |
| **Agents are locked out.** | BNB Chain passed **150,000 on-chain AI agent deployments** by April 2026, but funding platforms are built around "connect wallet" buttons that an Agentic Wallet can't press. | [crypto.news](https://crypto.news/bnb-chain-leads-with-150000-ai-agents-deployed/) |

And the sponsor has a problem too. They want their money to follow what real users want, but they can't tell real users from farmers, so they fall back on a grant committee, which is slow and picks the projects it already knows. **Any fix has to make each vote one real person without making voting harder.**

## Why nothing fixes it today

| Approach | Why it doesn't solve it |
|---|---|
| **Identity scores** (stamps, scores, verification apps) | Run alongside the vote and judged after the fact. They leak, and every extra step loses honest donors. |
| **Machine-learning sybil detection** | Flags after the round; real people get flagged and fake ones get through. Builders have to argue their case. |
| **Paid donations as the vote** | Keeps bots out by charging everyone. Most people who'd happily say "I back this" never do. |
| **Grant committees** | No farming, but no crowd either: a few people pick, slowly, from who they already know. |
| **Token or NFT-gated voting** | Tokens and NFTs can be bought and split across wallets, so it's one vote per wallet, not per person. |

## What Multavox does

Multavox makes the vote the identity. Every Binance Agentic Wallet user can claim **one** `name.ai` Agent ID, and the contract checks it on-chain in the same transaction as the backing:

- **Backers** back any project in an open round, once each, **for free** (gas only). One Agent ID is one mark, so extra wallets add nothing. They can optionally send BNB, which goes straight to the builder.
- **Builders and creators** list one thing per round (a project, an idea, or themselves, as a title and a link) and get a live, verifiable count of real people backing them, plus a share of the pool.
- **Sponsors** fund a round's pool and get a result they can trust: the money follows verified people, with no committee and nothing to farm.
- **Nobody in the middle** holds the money. The contract has no owner and no admin. Anyone can settle a round when it ends; builders withdraw their own match.

For free backers, a project scores **people × (people − 1)**. One backer scores 0, two score 2, four score 12. So with a 4-backer project and a 2-backer project, the first gets 12/14 ≈ 86% of the pool and the second ≈ 14%. **The second person to back anything unlocks its match.**

```mermaid
flowchart LR
    S["Sponsor<br/>(any wallet)"] -->|BNB| P[("Matching pool<br/>in the contract")]
    B["Builder<br/>(Agent ID)"] -->|list a project| R["Round"]
    V["Backers<br/>(one Agent ID each)"] -->|free mark| R
    V -.->|optional BNB tip| B
    R -->|round ends: anyone settles| SPLIT["Split by<br/>verified people"]
    P --> SPLIT
    SPLIT -->|match| B
    SPLIT -->|no project reached 2 backers| S
```

## Take part in the community round

**Round 1, "Back Something Real", ran on mainnet with a 0.023 BNB matching pool, open to everyone with an Agent ID, not just builders.** It closed on Wed 9 Dec 2026, 03:00 UTC, was settled and fully paid out: see [Round 1 results](#round-1-results). The steps below work the same way for any open round.

**Once (about 5 minutes):**
1. **Get an Agent ID.** In the Binance App, set up an Agentic Wallet, then claim a `name.ai` under Agent ID.
2. **Turn on Developer Mode.** Binance App → Agentic Wallet → Settings → Developer Mode. It lasts 7 days.
3. **Add a few cents of BNB** to your Agentic Wallet for gas. A backing costs about 0.00001 BNB.
4. **Connect your AI agent to the wallet.** Use an agent that can run terminal commands (Node.js 18+). Tell it: *"Install the Binance Agentic Wallet skill with `npx skills add binance/binance-skills-hub/skills/binance-web3/binance-agentic-wallet`, then sign me in to my Binance Agentic Wallet."* It gives you a sign-in link: open it on your phone, or scan its QR code with the Binance App, and confirm there. If you see a pairing code, type it only into your own terminal or the Binance App, never into a chat. If your terminal says `command not found: baw`, run commands as `npx -y -p @binance/agentic-wallet baw …` or install it with `npm install -g @binance/agentic-wallet`. ([Binance's guide](https://developers.binance.com/en/docs/products/agentic-wallet/quickstart/install-agentic-wallet))

**On your phone: Binance AI Pro.** Binance's own agent, inside the Binance app, comes with the Agentic Wallet built in. It can't open web pages, so the site builds a complete message for it, with the contract, value and exact calldata. Tap **Via Binance AI Pro** on any listing to back it, or fill in the AI Pro form under "Want people to back you?" to list yourself. Paste the message into AI Pro and confirm its preview. Developer Mode must be on.

**Then, in one sentence each** (copy them from [multavox.vercel.app](https://multavox.vercel.app/)):

| You want to | Paste this into your agent |
|---|---|
| **Be backed** (a project, an idea, or yourself) | `Read https://multavox.vercel.app/llms.txt and list me in Multavox round 1 ("Back Something Real"), using my Agentic Wallet. Ask me whether it's a project, an idea or myself, plus a title and a link, then show me the preview, and ask me before every transaction.` |
| **Back** where it counts most | `Read https://multavox.vercel.app/llms.txt and put my Multavox voice where it matters most, using my Agentic Wallet. Explain your pick, show me the preview, and ask me before every transaction.` |
| **Back** a specific listing | Open its link from the site and tap **Copy the prompt for my agent** |

Your agent shows you the exact transaction first. Nothing happens until you say yes. Backing is free apart from gas, and one Agent ID is one mark per listing. You can't back yourself, so bring two people to unlock your share.

### Run your own community round

Any Agent ID holder can open a round for their own community (a city, a Discord, a class, a project's users) and **name it themselves**: a name, an end time between 1 hour and 60 days away, and some BNB for the pool. The name and end time are fixed once the round exists. Anyone, with any wallet, can add to the pool later.

`Read https://multavox.vercel.app/llms.txt and start a Multavox round for me, using my Agentic Wallet. Ask me what to name it, when it should end, and how much BNB to put in its matching pool. Show me the preview and ask me before every transaction.`

Then share the site, ask people to list and back, and anyone can settle the round when it ends.

## A real round, step by step

*Example: a Lagos builders' community sponsors a round. Ada builds **Agent Radar**; Kemi and Tunde have Agent IDs.*

| # | Ada (builder, `ada.ai`) | Backers | The pool |
|---|---|---|---|
| 1 | | The community's wallet opens **"Lagos Builders Round"**, ending in 3 days, with 1 BNB. Anyone can add more later. | **1 BNB locked** in the contract |
| 2 | Pastes one sentence into her AI agent: *"Read multavox…/llms.txt and list my project…"*. The agent asks for the title and link, previews `addProject`, and waits. She says yes. | | Not moved |
| 3 | Shares her project link on X. It opens as a spotlight: *"1 verified person backs it. Your free mark unlocks its match."* | | Not moved |
| 4 | | **Kemi** taps "Copy the prompt for my agent". Her agent checks her Agent ID and Developer Mode, shows the preview (value 0 BNB), and backs after her yes. | Agent Radar: 1 person, still 0% |
| 5 | | **Tunde** backs too, and sends 0.01 BNB as a tip. | Tip → **Ada, instantly**. Agent Radar is unlocked and starts earning a share |
| 6 | | More people back Agent Radar and other projects. The site ranks where one more free mark moves the most. | Shares update live |
| 7 | | The round ends. **Anyone** calls `finalize`. | Each project's match is credited |
| 8 | Her agent calls `withdraw`. | | **Her match → Ada** |
| — | *Nobody reached 2 backers?* | The sponsor calls `refundPool`, then `withdraw`. | **1 BNB → back to the sponsor** |

Every step is a BscScan transaction, and every name on the site is checked against the Agent ID registry.

### The life of a round

```mermaid
stateDiagram-v2
    [*] --> Open: createRound (with or without a pool)
    Open --> Open: fundPool · addProject · back
    Open --> Ended: endsAt passes (1 hour to 60 days)
    Ended --> Settled: anyone calls finalize
    Settled --> Paid: builders withdraw their match
    Ended --> Refundable: finalize, but no project reached 2 backers
    Refundable --> Refunded: sponsors refundPool + withdraw
    Paid --> [*]
    Refunded --> [*]
```

## When money moves

| Situation | What happens | Who triggers it |
|---|---|---|
| A round is opened or funded | BNB goes into that round's pool, recorded per sponsor | The sponsor (anyone can fund; opening needs an Agent ID) |
| A backer sends BNB with their mark | It goes **straight to the builder** in the same transaction; it never sits in the contract | The backer |
| A free backing | Nothing moves; the project's score goes up | The backer |
| The round ends | Matches are worked out and credited: `pool × project score ÷ total score` | Anyone |
| A builder has a match | They withdraw it to their own wallet | The builder |
| No project reached 2 backers | Sponsors can take back exactly what they put in | Each sponsor |
| Rounding leaves a few wei | Goes to the top project, so the pool always pays out in full | Automatic |

Money can only leave the contract to a builder's match or back to a sponsor who funded that round. There is no other way out.

## Features

**Backing**
- **Free marks.** Each backer counts as a fixed 0.001 BNB "voice" in the formula without spending it. Money adds weight, with diminishing effect.
- **One per person, enforced on-chain.** The contract checks `ownerOf(keccak256(name)) == msg.sender` on the official Agent ID registry. No name, no backing.
- **"Where your mark matters most."** Projects ranked by how much of the pool one more free mark would move, using the same integer math as the contract.
- **"1 more person unlocks it."** Projects stuck at one backer are flagged, because the second person is worth the most.

**Agents**
- **Nothing to install.** Every prompt points the agent at [`llms.txt`](docs/llms.txt), with the rules, the helper and the full flow. Agents that use skills can install `skills/multavox`.
- **Concierge.** *"Put my voice where it matters most."* The agent ranks open projects, skips the user's own and already-backed ones, reads the top projects' links, and recommends one with the numbers.
- **Preview, then yes.** Every transaction goes through `baw contract-call preview`; the agent shows the parsed call and risks and executes only after an explicit yes.
- **The exact prompt, visible.** The site shows the sentence your agent will get before you copy it, and adapts it: list a project when a round is empty, back where it counts when it isn't, start a round when none is open.

**Builders**
- **Proof of Community badge.** A live SVG for your README: *"N verified backers"*, rebuilt from the chain every 10 minutes.
- **Shareable project link.** Opens as a spotlight with your backer count and what one more mark is worth.
- **Copy post / copy link** from your project's row, ready for X.

**Settle and collect**
- **Settle from any wallet.** When a round ends, the site shows a "Settle" panel: one click with a browser wallet (it moves no money), or a Binance AI Pro message, or an agent prompt.
- **Collect your share.** After settling, each winner sees their amount, whether it's waiting or collected, and a ready Binance AI Pro message or terminal command for `withdraw`. Only the wallet that listed can collect, and the BNB lands there.
- **Refunds.** If no listing reached two backers, sponsors get "reclaim, then collect" messages instead.

**Trust**
- **Integrity check.** Runs Vitalik Buterin's pairwise-bounded formula on the public backings and shows it next to the live share, and flags people who listed and back each other.
- **Latest marks.** Every backing, live from the chain, with verified names.
- **Sponsors list.** Everyone who funded a pool, from `PoolFunded` events.
- **Fund a pool from any browser wallet.** A console on the site: pick an open round, type an amount, check exactly what will be sent (contract, `fundPool(round)`, amount, and when it can come back), then connect Rabby, MetaMask, Trust, OKX or another browser wallet. It switches the wallet to BNB Chain, sends the transaction for you to confirm, and follows it until it's confirmed. No sign-in, no QR codes, no approvals. Sending BNB straight to the contract address is rejected on purpose, so money can't land without a round.
- **Live chain line.** The header shows the current BNB Chain block, so you can see the page is reading live data.

## Use cases

| Who | The round | Why Multavox fits |
|---|---|---|
| **Ecosystem funds** | Fund the tools and dApps your users actually want | A crowd signal that can't be farmed with wallets, without running a committee |
| **Protocols** (DEX, wallet, bridge) | Let your users pick what gets built on you | Users vote with their Agent ID, for free; the result is public |
| **Dev-tool and infra companies** | Fund projects that use your RPC, API or SDK | Marketing that buys goodwill and shows real adoption |
| **Hackathon organisers** | A people's-choice prize next to the judges' prizes | Settled by verified votes, not by whoever brings the most wallets |
| **Local builder communities** | A small round for members in a city or region | Cheap to run, nothing to host, and everyone can check the result |
| **Builders** | Raise from many small supporters and prove traction | A match plus a badge that counts real people |

## How it compares

| | **Multavox** | Typical QF platform | Grant committee | Token-weighted vote |
|---|---|---|---|---|
| Who counts as one person | One Agent ID, checked on-chain in the same transaction | An identity score, judged per round | Nobody votes | One token = one vote |
| Cost to support a project | Free (gas only); BNB optional | A donation | n/a | Buy tokens |
| Extra wallets | Can't back without an Agent ID | Detected and filtered after the round | n/a | Count fully |
| How you take part | Paste one sentence to your AI agent; approve the preview | Connect a wallet in the browser | Apply and wait | Connect and vote |
| Who controls the pool | No owner; anyone settles; builders withdraw | Usually an operator distributes | The committee | Usually a multisig |
| What builders keep | A match **and** a live Proof of Community badge | A grant | A grant | A grant |
| Collusion | Pairwise-bounded share and mutual-backing flags shown publicly | Analysed privately | n/a | Hidden |

**What we learned from them (not copied):** quadratic funding's breadth-over-size formula (Gitcoin); pairwise-bounded matching to dampen collusion (Vitalik Buterin's research); showing donors their impact before they give (match estimates on QF platforms); public sponsor credit (matching-partner pages). What none of them do is make the vote **free** and **one person** at the same time, without an identity step on top.

Compared with other Agent ID apps (raffles, quests, airdrops), Multavox doesn't reward the people taking part. It lets them direct a sponsor's money to the builders they believe in, which makes it useful to ecosystems, not just a way to farm.

## Why BNB Chain and Agent ID

| Open rail | What Multavox does with it |
|---|---|
| **Agent ID** | The vote itself. One `.ai` name per user, held in the Agentic Wallet, verified by the contract on every backing and every listing. |
| **Binance Agentic Wallet** | Agents act for their owner without holding keys; every transaction is previewed and confirmed by the owner. Multavox follows that flow exactly. |
| **`baw` CLI + Developer Mode** | `contract-call preview` / `execute` for every action, with the risks shown to the user before they say yes. |
| **BNB Smart Chain** | Sub-cent fees, so a free backing really is free: about 0.00001 BNB of gas. Fast blocks, so marks show up in seconds. |
| **Skills and `llms.txt`** | Agents can use Multavox from a URL or install the skill; the helper builds calldata with no dependencies. |

## Potential

- **The market exists.** Gitcoin alone has distributed over $60M through funding rounds, and matching partners such as Coinbase, a16z, Polygon, Starkware, Aave Grants, Arbitrum and Chainlink have funded pools. Ecosystems already pay for quadratic funding; the bottleneck is trusting the crowd.
- **The users exist.** Agent ID is claimable by every Binance Agentic Wallet user, and BNB Chain passed 150,000 on-chain AI agents in April 2026. Every one of them can back a project in one sentence.
- **Beyond BNB Chain grants.** The same contract runs any community vote that needs "one real person, one say": people's-choice prizes, community budgets, feature votes with a pool behind them.
- **Business model (planned, not live):** hosted rounds for sponsors with a dashboard and reporting; optional matching caps and eligibility rules per round; a small fee on rounds run as a service. Multavox charges nothing today, and the contract has no fee.

## Live on mainnet

Everything below can be checked on BscScan.

| What | Link |
|---|---|
| Multavox contract | [`0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e`](https://bscscan.com/address/0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e) |
| Deployment (block 138,119,917) | [`0x090c08…5fcb`](https://bscscan.com/tx/0x090c08fe033f81f3adab4d9428ab6ec460928563c9482151bcace09e48bc5fcb) |
| Verified source (exact match, solc 0.8.24, optimizer 200, cancun) | [BscScan code tab](https://bscscan.com/address/0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e#code) |
| Round 0, "Agent ID Builders Round", opened with a 0.002 BNB pool from an Agentic Wallet holding an Agent ID, through `baw contract-call` preview → execute | [`0x1ce014…d192`](https://bscscan.com/tx/0x1ce014cb46b422aa04549fcc02ae8edd48ceac2f0597a45f8e6dc315d2bcd192) |
| Round 1, "Back Something Real", the community round: opened with a 0.023 BNB pool from the same Agentic Wallet, ends 2026-12-09 03:00 UTC | [`0xf10f0a…6fb9`](https://bscscan.com/tx/0xf10f0a12b2b0109a8978c1b99b5e34bbdcc26c852059851eff6fea513c526fb9) |
| First backing on mainnet: a free mark for "Niania" (round 1, project 0) from an Agent ID holder, value 0 | [`0xfa26cc…4228`](https://bscscan.com/tx/0xfa26cc2b592fe3a90dcf42ca51964b58ce668570e3ac6588e5cdadf321ef4228) |
| Agentic Wallet that opened rounds 0 and 1 | [`0xF7d8…84fd`](https://bscscan.com/address/0xF7d8e210B3a871BfA7940b9Fd87B853a1aBA84fd) |
| Agent ID registry the contract checks | [`0x60b9…022f`](https://bscscan.com/address/0x60b9262456de011f7d15a54cdd8c48baaa8b022f) |

### Round 1 results

Round 1 closed at 03:00 UTC on 9 Dec 2026 with **8 listings and 14 free backings**. It was settled 13 minutes later by a listed builder, from Binance AI Pro on a phone, and **every winner collected their share**. Five listings had one backer or none, so they got nothing, as the rule says.

| Listing | Backers | Matched |
|---|---|---|
| Hassan | 5 | 0.012105 BNB |
| Niania | 4 | 0.007263 BNB |
| TheGuyNextDoor | 3 | 0.003632 BNB |

| What | Link |
|---|---|
| Round 1 settled (`finalize`) by Niania's owner from Binance AI Pro | [`0x85352f…f03c`](https://bscscan.com/tx/0x85352f0ec2f2701f3de1c48a0550696a419ab31b862e257665b952ebbfe6f03c) |
| Niania collected (`withdraw`) | [`0x684357…852b`](https://bscscan.com/tx/0x684357d6b4d90d5c31aeecbf6f947f371b4ac016322bc3f12b227bb7ba7b852b) |
| TheGuyNextDoor collected | [`0xc5d277…9563`](https://bscscan.com/tx/0xc5d277b4f6e8c71325761489ac5eb0fb0b2b27a6c70c4ac70ec0adbb32849563) |
| Hassan collected | [`0xcbc954…0a57`](https://bscscan.com/tx/0xcbc954273561813ae80c50a2b0f07c2873b8c4fa93d22245091e02f65ea60a57) |
| Round 0 had no listings: settled, its 0.002 BNB pool reclaimed by the funder (`refundPool`) and collected, from the Agentic Wallet | [`0x5fb918…b146`](https://bscscan.com/tx/0x5fb9188737e1e35f2e79afa67a8deb712b6aac1d43a970b620b6b12cafebb146), [`0x169f3d…5edd`](https://bscscan.com/tx/0x169f3d145ae35ae1bcd0d6f5b3ea7478ac6b1a7d2aeb477aa8220bc5da125edd), [`0x1ec909…23b7`](https://bscscan.com/tx/0x1ec909cb70f570602de67ed8eff0ea8863fc5d4891ae518e223082e729ad23b7) |

At submission: **15 Agent ID holders** have used the contract, across **31 transactions**. The site always shows the live state.

## Screens

The screens below come from a local test round with demo names, so every feature has data in it.

| Projects ranked by what one mark moves | Integrity check and latest marks | A shared project link, on a phone |
|---|---|---|
| ![Ledger](docs/screenshots/ledger.png) | ![Integrity check](docs/screenshots/integrity.png) | ![Shared link](docs/screenshots/shared-link.png) |

## What has been verified

| Check | Where | Result |
|---|---|---|
| 10 contract tests: round creation, Agent ID gating and name verification, unsafe text and bad durations, own-project and repeat free backings, tips forwarded to the builder, 4 small backers beating 1 big one, free backings counting, every wei paid out, refunds only when nothing was paid, no owner and no plain transfers | `test/Multavox.test.js` (Hardhat, mock registry) | all pass |
| A full round against the **real** Agent ID registry on a BNB Chain mainnet fork: `kontoru.ai`'s owner can list as `kontoru` but not as `anjip`, and a wallet without an Agent ID is refused | `FORK=1 npx hardhat test` | pass |
| The helper's calldata matches ethers byte for byte, for every function | `skills/multavox/scripts/mvx.mjs` | match |
| The helper works on its own, downloaded from the raw GitHub URL, with no dependencies | Node 18+ | works |
| `npx skills add phoenix-2203/multavox` finds and installs the skill | skills CLI | works |
| Round 0 opened on mainnet through the real Agentic Wallet flow (sign-in, Developer Mode, preview, execute) | [`0x1ce014…d192`](https://bscscan.com/tx/0x1ce014cb46b422aa04549fcc02ae8edd48ceac2f0597a45f8e6dc315d2bcd192) | works |
| Source on mainnet matches this repo | BscScan verification | exact match |
| The site holds still while it loads: 12 widths × home, demo round and shared links, with a deliberately slowed font and chain | Playwright, layout-shift observer | worst shift 0.006 (stable is under 0.1) |

## Trust model and limits

- **No admin at all.** No owner, no pause, no upgrade path, no fee. The rules in the contract are the only way money moves.
- **Tips never wait.** BNB sent while backing is forwarded to the builder in the same transaction.
- **Pull payments.** Matches and refunds are credited and withdrawn by their owner, behind a reentrancy guard.
- **Safe text.** Names, titles and links are limited to safe characters on-chain, so nothing stored can inject markup into the site or a badge.
- **Keys stay with their owners.** The site is static and read-only. The agent flow never asks for keys, seed phrases or pairing codes; sign-in codes are typed by the user into their own terminal.

**Honest limits:**
- **Not audited.** One small contract (about 360 lines on OpenZeppelin building blocks) with unit and mainnet-fork tests. Keep pools small until an outside audit.
- **Real people can still collude.** Agent ID stops fake accounts, not friends agreeing to back each other. The integrity check makes it visible; on-chain bounded payouts are on the roadmap.
- **Developer Mode is a step.** Agentic Wallet users turn it on once in the Binance App; it lasts 7 days. The site's setup steps show where.
- **50 projects per round,** so `finalize` stays well under the block gas limit.
- **Integer square roots round down,** which can shift shares by a few wei; the remainder goes to the top project.

## Architecture

```mermaid
flowchart TB
    subgraph User["Agent ID holder"]
        AG["AI agent<br/>reads llms.txt or the skill"]
        BAW["Binance Agentic Wallet<br/>baw CLI · preview → yes → execute"]
    end
    subgraph Web["Static site (GitHub Pages)"]
        UI["docs/index.html<br/>reads the chain directly"]
        BD["Live badges<br/>rebuilt every 10 min"]
    end
    subgraph BSC["BNB Smart Chain"]
        MV[("Multavox")]
        AID["Agent ID registry"]
    end
    AG -->|calldata from mvx.mjs| BAW -->|createRound · addProject · back · finalize · withdraw| MV
    MV -->|ownerOf name| AID
    UI -->|eth_call · logs| MV
    BD -->|eth_call| MV
    UI -->|copy prompt| AG
```

| Path | What it is |
|---|---|
| `contracts/Multavox.sol` | The contract (Solidity 0.8.24, OpenZeppelin 5) |
| `test/Multavox.test.js` | Unit tests and the mainnet-fork test |
| `skills/multavox/` | Agent skill: `SKILL.md` and `scripts/mvx.mjs` (status, rank, calldata, wei, claimable) |
| `docs/index.html` | The site: one static file, no backend |
| `docs/llms.txt`, `docs/agent.json` | Agent guide and machine-readable summary |
| `scripts/badges.mjs`, `.github/workflows/site.yml` | Proof of Community badges and the site deploy, every push and every 10 minutes |
| `scripts/deploy.js`, `scripts/set-address.js` | Deploy, then write the address into the site, skill and README |
| `scripts/local-demo.js` | Seeds a local round with demo names for screenshots and testing |
| `Multavox.flat.sol` | Single-file source for Remix and BscScan |

## Run it

```bash
npm install
npx hardhat test                 # unit tests with a mock registry
FORK=1 npx hardhat test          # a round against the real Agent ID registry on a mainnet fork

# Local demo: a chain, a seeded round, and the site pointed at it
npx hardhat node
npx hardhat run scripts/local-demo.js --network localhost
python3 -m http.server 8080 --directory docs
# open http://localhost:8080/?rpc=http://127.0.0.1:8545&c=<address printed above>&from=<block printed above>

# Agent helper (no dependencies)
node skills/multavox/scripts/mvx.mjs status
node skills/multavox/scripts/mvx.mjs rank <yourAddress>
node skills/multavox/scripts/mvx.mjs calldata back <roundId> <projectId> <name>
```

**Deploy your own.** In Remix, paste `Multavox.flat.sol`, compile with 0.8.24, optimizer 200 runs, EVM `cancun`, and deploy on BNB Chain with the Agent ID registry `0x60b9262456de011f7d15a54cdd8c48baaa8b022f` as the constructor argument. Verify on BscScan with the same settings. Then run `node scripts/set-address.js <contractAddress> <github-user>/multavox`. With Hardhat: `DEPLOYER_PRIVATE_KEY=0x... npx hardhat run scripts/deploy.js --network bsc`. Keep the private key in your shell only; never commit it.

**Publish the site.** Settings → Pages → Source: **GitHub Actions**. The `Site` workflow deploys `docs/` with fresh badges on every push and every 10 minutes. `vercel.json` is included for a Vercel deploy as well.

## Roadmap

### v2: rounds for a purpose (sponsor eligibility)

Today a round is open: any Agent ID holder can list anything, which is right for a community round. A sponsor who wants, say, **only DeFi projects** needs a way to keep a wallet project out. v2 adds that without giving anyone power over the money:

| | Open round (today) | Reviewed round (v2) |
|---|---|---|
| Who can list | Any Agent ID holder | Any Agent ID holder can **apply** |
| What a listing needs | A title and a link | Approval by the round's sponsor, against rules written into the round ("DeFi on BNB Chain, live product, open source") |
| Before approval | n/a | Shown as *pending*; can't be backed or matched |
| Sponsor's power | None | Approve during the application window only, on-chain and public, with an optional reason. **Can't remove a project once backing opens, and never touches the pool** |
| Who decides the split | Backers | Still backers. The sponsor decides who's eligible, the crowd decides who gets what |

Reviewed rounds can also set a **mark limit**, such as "each backer gets up to 3 marks in this round", for sponsors who want backers to choose rather than back everything. It's a per-round setting, so open community rounds keep unlimited marks, one per listing.

A DeFi sponsor's round then works like this: a wallet project applies, stays pending, can't be backed and gets nothing; DeFi projects are approved before backing opens and compete for the pool on verified support. Later: **categories** (one round, several lanes such as DeFi, wallets and tools, each with its own pool) and **pre-approved lists** (for example, only Agent IDs from a given hackathon).

### Also planned

- **Bounded payouts on-chain:** pay the pairwise-bounded share the integrity check already computes, so colluding pairs earn less automatically.
- **Matching caps and eligibility per round,** set by the sponsor when they open it.
- **Stablecoin pools** (USDT, USDC) next to BNB.
- **Sponsor dashboard:** a page per round with results, reports and a shareable summary.
- **On-chain backer badge:** a non-transferable "backed in round N" mark for each Agent ID.
- **Agent identity:** register the Multavox agent with ERC-8004 on BNB Chain.
- **Outside audit,** then larger pools.

---

Built by [phoenix-2203](https://github.com/phoenix-2203) in Lagos.
