<img src="docs/logo.svg" width="56" height="56" alt="" />

# Multavox

**Many voices, one match.** Quadratic funding on BNB Chain where one Agent ID is one backer.

Agent ID holders back projects **for free** (gas only). They can also send BNB, which goes straight to the project. When a round ends, a matching pool is split by **how many different people** backed each project. Ten people beat one big wallet.

- **Contract (BNB Chain mainnet):** [`0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e`](https://bscscan.com/address/0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e#code)
- **Site:** [phoenix-2203.github.io/multavox](https://phoenix-2203.github.io/multavox/) (static, reads the chain directly)
- **Agent skill:** `skills/multavox` · install with `npx skills add phoenix-2203/multavox`
- **Agent ID registry:** [`0x60b9262456de011f7d15a54cdd8c48baaa8b022f`](https://bscscan.com/address/0x60b9262456de011f7d15a54cdd8c48baaa8b022f)

Built for the Binance Wallet × BNB Chain Agent ID Hackathon. Independent project, not affiliated with or endorsed by Binance.

## Why Agent ID is the mechanism, not a gate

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

## How a round works

1. **Start a round.** An Agent ID holder calls `createRound(title, endsAt)`, optionally sending BNB to seed the matching pool. Anyone can add more with `fundPool`.
2. **List projects.** Holders call `addProject(roundId, title, link, name)`.
3. **Back projects.** Holders call `back(roundId, projectId, name)`. It is free; any BNB sent is forwarded to the project owner in the same transaction. Each Agent ID backs a project once for free and may add BNB later. `estimateMatches` shows live shares.
4. **Settle.** After `endsAt`, anyone calls `finalize`. Matches are credited and owners `withdraw`. If no project had two or more backers, pool funders reclaim their BNB with `refundPool` + `withdraw`.

## What the site shows

- **Your mark's worth.** For every project, the site computes how much of the pool one more free backing would move, with the same integer math as the contract, and ranks projects by it. A project with one backer gets no match until a second person joins, so the site flags "1 more person unlocks it".
- **One mark per person.** The hero shows one ink mark per verified backer, read from `Backed` events.
- **Proof of Community.** Each project gets a shareable page (`?round=0&project=2`) and a live badge, `docs/badges/r<round>-p<project>.svg`, rebuilt every 10 minutes by `.github/workflows/site.yml`.
- **Integrity check.** The site runs Vitalik Buterin's [pairwise-bounded](https://ethresear.ch/t/pairwise-coordination-subsidies-a-new-quadratic-funding-design/5553) formula on public backings and shows it beside the live share, and flags project owners who back each other. The contract pays the live share; the check is shown for transparency.
- **Sponsors.** Everyone who funded a pool, from `PoolFunded` events, plus a one-click way to add to a pool from any wallet.

## Built for agents

Agent IDs sit in Binance Agentic Wallets, which an AI agent operates through the `baw` CLI. A web page with a "connect wallet" button cannot reach them. Multavox ships as an installable skill (`skills/multavox/SKILL.md`) that follows the official Developer Mode flow:

1. Checks the holder's Agent ID (`baw wallet agent-id`) and that Developer Mode is on (`baw wallet settings`) **before** anything else.
2. Reads the round with `scripts/mvx.mjs status` (no dependencies; plain `eth_call`).
3. Builds calldata with `scripts/mvx.mjs calldata …`. The encoder is tested byte-for-byte against ethers.
4. Runs `baw contract-call preview`, shows the parsed transaction and risks, and executes only after an explicit yes.

**Concierge.** "Use the multavox skill to put my voice where it matters most." `scripts/mvx.mjs rank <address>` ranks open projects by how much of the pool one free backing would move, skipping the user's own and already-backed projects. The agent reads the top projects' links, recommends one with the numbers, and backs it after a yes.

The site gives every project a "Back" button that copies a ready-made prompt for the holder's agent.

## Safety and the hackathon rules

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
scripts/badges.mjs               builds the live Proof of Community badges
.github/workflows/site.yml       deploys the site and badges every 10 minutes
scripts/deploy.js                Hardhat deploy
scripts/set-address.js           writes the deployed address everywhere
Multavox.flat.sol                single-file source for Remix / BscScan
```

## License

MIT
