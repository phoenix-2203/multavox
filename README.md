<img src="docs/logo.svg" width="56" height="56" alt="" />

# Multavox

**Many voices, one match.** Quadratic funding on BNB Chain where one Agent ID is one backer.

Backing a project is **free**. When a round ends, a shared matching pool is split by **how many different verified people** backed each project, not by who has the most money or the most wallets. Your AI agent does the backing from your Binance Agentic Wallet, and nothing happens without your yes.

| | |
| --- | --- |
| **Live site** | [phoenix-2203.github.io/multavox](https://phoenix-2203.github.io/multavox/) |
| **Contract** (BNB Chain mainnet, verified) | [`0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e`](https://bscscan.com/address/0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e#code) |
| **For agents** | [`llms.txt`](https://phoenix-2203.github.io/multavox/llms.txt) · [`agent.json`](https://phoenix-2203.github.io/multavox/agent.json) · skill: `npx skills add phoenix-2203/multavox` |
| **Agent ID registry** | [`0x60b9262456de011f7d15a54cdd8c48baaa8b022f`](https://bscscan.com/address/0x60b9262456de011f7d15a54cdd8c48baaa8b022f) |

Built for the Binance Wallet × BNB Chain Agent ID Hackathon. Independent project, not affiliated with or endorsed by Binance.

## The problem

Quadratic funding is the fairest way we know to split a funding pool: it rewards projects that **many people** support, not the ones with a few rich backers. Ecosystems already spend millions on it. But it has three problems it has never solved:

1. **Fake people win.** One person with 50 wallets looks like 50 supporters, and the match follows them. Platforms answer with identity scores, stamps and manual reviews. That's slow and leaky, and every check makes real people give up.
2. **Supporting costs money.** To count as a voice you usually have to donate. Most people who'd happily say "I back this" never do, so crowds shrink and a handful of sponsors end up carrying every round.
3. **Agents are locked out.** More and more on-chain activity runs through AI agents, but funding platforms are built around "connect wallet" buttons that an agent's wallet can't use.

## The solution

**Agent ID already is one person.** Every Binance Agentic Wallet can hold one non-transferable `name.ai` Agent ID, checked on BNB Chain. Multavox turns that into the vote:

- **One Agent ID = one backer.** A wallet without an Agent ID can't back at all, so extra wallets add nothing. No scores, no stamps, no review queue.
- **Backing is free.** Each backer counts as a fixed "voice" in the formula without spending anything but gas. Sending BNB is optional and goes straight to the builder.
- **Agents do the work, people decide.** Anyone can paste a one-sentence prompt to their AI agent. The agent reads the round, explains its pick, previews the transaction, and waits for an explicit yes.

## What it does

- **Rounds.** Anyone opens a round with a title, an end time and a BNB matching pool. Anyone can add to the pool later.
- **Projects.** Agent ID holders list one project per round (a title and a link).
- **Backing.** Agent ID holders back as many projects as they like, once each, for free. They can't back their own.
- **Payout.** When the round ends, anyone can settle it. The pool is split by score and builders withdraw their match. If no project reached two backers, sponsors get their BNB back.
- **Proof of Community.** Every project gets a shareable page and a live badge for its README: the number of verified people backing it, read from the chain.
- **"Where your mark matters most."** The site and the agent rank projects by how much of the pool one more free backing would move, and flag projects where one more person unlocks the match.
- **Integrity check.** Shows a collusion-resistant version of each share next to the live one, and flags project owners who back each other.

### How the split works, in one line

For free backers, a project scores **people × (people − 1)**. One backer scores 0, two score 2, four score 12. So with a 4-backer project and a 2-backer project, the first gets 12/14 ≈ 86% of the pool and the second ≈ 14%. The second person to back anything is the one who unlocks its match. (The full formula, including BNB sent, is below.)

### Who holds the money

The contract holds the matching pool until the round is settled. It has **no owner, no admin, no fees, no pause and no upgrade path**: nobody, including the deployer, can take or redirect the pool. BNB sent while backing is forwarded to the builder in the same transaction and never sits in the contract.

## Who it's for

- **Builders on BNB Chain** who want funding and visible, verifiable proof that real people back them.
- **Agent ID holders** who want their voice to move real money, for free, from their agent.
- **Sponsors**: ecosystem funds, protocols, dev-tool and infra companies, hackathon organisers, DAOs and local builder communities who want to fund what real users want, without a grant committee and without paying farmers.
- **AI agents**: everything is readable from a URL (`llms.txt`, `agent.json`), and every action follows the Agentic Wallet preview-then-confirm flow.

## Why it's different

| | Typical QF platform | Multavox |
| --- | --- | --- |
| Who counts as one person | Identity score from stamps or a verification app, reviewed per round | One Agent ID, checked on-chain in the same transaction |
| Cost to support a project | A donation | Free (gas only); BNB is optional |
| Extra wallets | Must be detected and filtered after the fact | Can't back at all without an Agent ID |
| How you take part | Connect a wallet in the browser | Paste one sentence to your AI agent; approve the preview |
| Who controls the funds | Usually an operator or a multisig distributes matches | No owner; anyone can settle; builders withdraw directly |
| What builders keep | A grant | A grant **and** a live, verifiable Proof of Community badge |
| Collusion | Hidden in the data | Pairwise-bounded shares and mutual-backing flags shown publicly |

Compared with other Agent ID apps (raffles, quests, airdrops), Multavox doesn't reward the people taking part. It lets them direct someone else's money to the builders they believe in. That makes it useful to ecosystems, not just a way to farm.

## Technical details

### Why Agent ID is the mechanism, not a gate

Quadratic funding rewards breadth of support: a project's match is proportional to

```
(√c₁ + √c₂ + … + √cₙ)² − (c₁ + c₂ + … + cₙ)
```

where cᵢ is person *i*'s weight. In Multavox every backer's weight is a free base voice of 0.001 BNB plus whatever BNB they sent, so backing costs nothing but gas and money adds weight with diminishing effect. Splitting support across more wallets raises the score, so quadratic funding has always been undermined by fake accounts. Without strong identity it cannot work.

An Agent ID is **one per person and cannot be transferred**. Multavox uses that in three ways:

1. **Every backing is counted per Agent ID.** A second wallet without an Agent ID cannot back at all, so one person cannot split their support to inflate a match.
2. **Names are proven on-chain.** The token id of `name.ai` is `uint256(keccak256("name"))`. When a holder passes their name, the contract checks `ownerOf(id) == msg.sender` before showing it, so "alice.ai backed bob.ai" is a verified fact, not a label anyone can type.
3. **Projects are tied to people.** Each Agent ID can list one project per round and cannot back its own.

A token-gated or plain-NFT-gated version would break: tokens and NFTs can be split across wallets or bought.

### How a round works

1. **Start a round.** An Agent ID holder calls `createRound(title, endsAt)`, optionally sending BNB to seed the matching pool. Anyone can add more with `fundPool`.
2. **List projects.** Holders call `addProject(roundId, title, link, name)`.
3. **Back projects.** Holders call `back(roundId, projectId, name)`. It is free; any BNB sent is forwarded to the project owner in the same transaction. Each Agent ID backs a project once for free and may add BNB later. `estimateMatches` shows live shares.
4. **Settle.** After `endsAt`, anyone calls `finalize`. Matches are credited and owners `withdraw`. If no project had two or more backers, pool funders reclaim their BNB with `refundPool` + `withdraw`.

### What the site shows

- **Your mark's worth.** For every project, the site computes how much of the pool one more free backing would move, with the same integer math as the contract, and ranks projects by it. A project with one backer gets no match until a second person joins, so the site flags "1 more person unlocks it".
- **One mark per person.** The hero shows one ink mark per verified backer, read from `Backed` events.
- **Proof of Community.** Each project gets a shareable page (`?round=0&project=2`) and a live badge, `docs/badges/r<round>-p<project>.svg`, rebuilt every 10 minutes by `.github/workflows/site.yml`.
- **Integrity check.** The site runs Vitalik Buterin's [pairwise-bounded](https://ethresear.ch/t/pairwise-coordination-subsidies-a-new-quadratic-funding-design/5553) formula on public backings and shows it beside the live share, and flags project owners who back each other. The contract pays the live share; the check is shown for transparency.
- **Sponsors.** Everyone who funded a pool, from `PoolFunded` events, plus a one-click way to add to a pool from any wallet.

### Built for agents

Agent IDs sit in Binance Agentic Wallets, which an AI agent operates through the `baw` CLI. A web page with a "connect wallet" button cannot reach them. Multavox ships an agent guide at [`/llms.txt`](https://phoenix-2203.github.io/multavox/llms.txt) (machine-readable summary at [`/agent.json`](https://phoenix-2203.github.io/multavox/agent.json)), so any agent that can read a URL can use it without installing anything. Agents that use skills can install `skills/multavox`. Both follow the official Developer Mode flow:

1. Checks the holder's Agent ID (`baw wallet agent-id`) and that Developer Mode is on (`baw wallet settings`) **before** anything else.
2. Reads the round with `scripts/mvx.mjs status` (no dependencies; plain `eth_call`).
3. Builds calldata with `scripts/mvx.mjs calldata …`. The encoder is tested byte-for-byte against ethers.
4. Runs `baw contract-call preview`, shows the parsed transaction and risks, and executes only after an explicit yes.

**Concierge.** "Read https://phoenix-2203.github.io/multavox/llms.txt and put my Multavox voice where it matters most." `scripts/mvx.mjs rank <address>` ranks open projects by how much of the pool one free backing would move, skipping the user's own and already-backed projects. The agent reads the top projects' links, recommends one with the numbers, and backs it after a yes.

The site gives every project a "Back" button that copies a ready-made prompt for the holder's agent, and shows the exact prompt in the hero before you copy it.

### Safety and the hackathon rules

| Rule | How Multavox meets it |
| --- | --- |
| No hidden owner permissions | There is no owner, admin, pause or upgrade path. Nothing in the contract can move funds except the rules above. |
| No unlimited approvals | Native BNB only. No token approvals are ever requested. |
| User confirmation | The skill always previews and waits for an explicit yes; it never executes from a stale preview. |
| No promised returns | Backers get no tokens, shares or returns. Backing is free by default; when BNB is sent, the site and skill say it goes to the project and can't be refunded. |
| No custody of user funds | Backings are forwarded immediately. Only matching-pool BNB is held until a round is settled. |
| No collection of keys or secrets | Nothing is collected. The site is static and read-only; the skill only calls `baw`. |
| Not posing as Binance | Independent branding and an explicit "not affiliated" notice. |

Other protections: reentrancy guard on `back` and `withdraw`; pull payments for matches; stored text is limited to safe characters so names, titles and links can't inject markup; plain BNB transfers are rejected.

**Known limits.** Quadratic funding still can't stop real people from colluding or being paid to back a project; with one Agent ID per person, that now costs a real person per vote. Rounds hold at most 50 projects so `finalize` stays well under the block gas limit. Integer square roots round down, which can shift shares by a few wei; any dust goes to the top project.

## Tests

```bash
npm install
npx hardhat test                 # 10 unit tests with a mock registry
FORK=1 npx hardhat test          # runs a round against the real Agent ID registry on a BNB Chain mainnet fork
```

The fork test proves name verification on real Agent IDs: `kontoru.ai`'s owner can list a project as `kontoru` but not as `anjip`, and a wallet without an Agent ID is refused.

Measured gas at 0.05 gwei: deploy ≈ 2.5M gas (≈ 0.00013 BNB); a free `back` ≈ 0.00001 BNB of gas.

## Deploy

**Option A: Remix (no terminal, uses MetaMask or Trust Wallet).**

1. Open [remix.ethereum.org](https://remix.ethereum.org), create `Multavox.sol` and paste in `Multavox.flat.sol` from this repo.
2. Compiler tab: version `0.8.24`, optimization **on** with 200 runs, EVM version `cancun`. Compile.
3. Deploy tab: environment "Injected Provider", your wallet on BNB Chain. Constructor argument: `0x60b9262456de011f7d15a54cdd8c48baaa8b022f`. Deploy (a few cents of BNB).
4. On BscScan, open the contract → Verify and Publish → Solidity single file, same compiler settings, paste `Multavox.flat.sol`. Constructor arguments ABI-encoded: `00000000000000000000000060b9262456de011f7d15a54cdd8c48baaa8b022f`.
5. Run `node scripts/set-address.js <contractAddress> <github-user>/multavox` to write the address into the site, skill and README.

**Option B: Hardhat.**

```bash
DEPLOYER_PRIVATE_KEY=0x... REPO_SLUG=<github-user>/multavox npx hardhat run scripts/deploy.js --network bsc
ETHERSCAN_API_KEY=... npx hardhat verify --network bsc <contractAddress> 0x60b9262456de011f7d15a54cdd8c48baaa8b022f
```

Keep the private key in your shell only. Never commit it.

**Publish the site.** Settings → Pages → Source: **GitHub Actions**. The `Site` workflow deploys `docs/` with fresh badges on every push and every 10 minutes. The site is live at https://phoenix-2203.github.io/multavox/

## Repository

```
contracts/Multavox.sol           the contract
contracts/test/MockAgentID.sol   test-only registry mock
test/Multavox.test.js            unit + mainnet-fork tests
skills/multavox/                 agent skill (SKILL.md + scripts/mvx.mjs)
docs/index.html                  static site
docs/llms.txt, docs/agent.json   agent guide and machine-readable summary
scripts/badges.mjs               builds the live Proof of Community badges
.github/workflows/site.yml       deploys the site and badges every 10 minutes
scripts/deploy.js                Hardhat deploy
scripts/set-address.js           writes the deployed address everywhere
Multavox.flat.sol                single-file source for Remix / BscScan
```

## License

MIT
