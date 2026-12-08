#!/usr/bin/env node
// Multavox helper for agents. No dependencies (Node 18+).
//   node mvx.mjs status [roundId]                         read rounds, projects and live match estimates
//   node mvx.mjs calldata back <roundId> <projectId> [name]
//   node mvx.mjs calldata verifyName <name>
//   node mvx.mjs calldata addProject <roundId> "<title>" <link> [name]
//   node mvx.mjs calldata createRound "<title>" <endsAtUnixSeconds>
//   node mvx.mjs calldata fundPool <roundId>
//   node mvx.mjs calldata finalize <roundId>
//   node mvx.mjs calldata withdraw
//   node mvx.mjs wei <bnbAmount>                          e.g. 0.0001 -> 100000000000000
//   node mvx.mjs claimable <address>
//   node mvx.mjs rank [yourAddress]                     where one more free backing moves the most (skips projects you own or backed)
// Names are Agent ID labels without ".ai" (alice.ai -> alice).

export const CONTRACT = process.env.MULTAVOX_ADDRESS || "0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e";
const RPCS = [process.env.BSC_RPC, "https://bsc-dataseed.bnbchain.org", "https://bsc-rpc.publicnode.com"].filter(Boolean);

const SEL = {
  addProject: "0xfbdf4dd8", // addProject(uint256,string,string,string)
  back: "0xbcdbc859", // back(uint256,uint256,string)
  createRound: "0xe4d3c852", // createRound(string,uint64)
  finalize: "0x05261aea", // finalize(uint256)
  fundPool: "0xda3a5f72", // fundPool(uint256)
  refundPool: "0x0e8a01bc", // refundPool(uint256)
  verifyName: "0x1d52266c", // verifyName(string)
  withdraw: "0x3ccfd60b", // withdraw()
  roundCount: "0x127f0b3f",
  getRound: "0x8f1327c0",
  getProject: "0x49df9464",
  estimateMatches: "0xa0261fd5",
  claimable: "0x402914f5",
  isBacker: "0xe97364b1",
  uniqueBackers: "0xfc803eb3",
};

// ---------------------------------------------------------------- ABI encoding (uint / string args only)
const word = (n) => BigInt(n).toString(16).padStart(64, "0");
function encode(types, values) {
  const heads = [];
  const tails = [];
  let tailLen = types.length * 32;
  types.forEach((t, i) => {
    if (t === "string") {
      const bytes = Buffer.from(String(values[i]), "utf8");
      const padded = bytes.toString("hex").padEnd(Math.ceil(bytes.length / 32) * 64, "0");
      heads.push(word(tailLen));
      const tail = word(bytes.length) + padded;
      tails.push(tail);
      tailLen += tail.length / 2;
    } else {
      if (!/^\d+$/.test(String(values[i]))) throw new Error(`expected a whole number, got "${values[i]}"`);
      heads.push(word(values[i]));
    }
  });
  return heads.join("") + tails.join("");
}
const call = (sel, types = [], values = []) => sel + encode(types, values);

// ---------------------------------------------------------------- decoding
const hexWord = (hex, i) => hex.slice(i * 64, i * 64 + 64);
const num = (hex, i) => BigInt("0x" + hexWord(hex, i));
function str(hex, byteOffset) {
  const at = byteOffset / 32;
  const len = Number(num(hex, at));
  return Buffer.from(hex.slice((at + 1) * 64, (at + 1) * 64 + len * 2), "hex").toString("utf8");
}
const bnb = (wei) => {
  const s = wei.toString().padStart(19, "0");
  return (s.slice(0, -18) + "." + s.slice(-18)).replace(/\.?0+$/, "") || "0";
};

async function ethCall(data) {
  let lastErr;
  for (const url of RPCS) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: CONTRACT, data }, "latest"] }),
      });
      const j = await r.json();
      if (j.result) return j.result.slice(2);
      lastErr = new Error(JSON.stringify(j.error));
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function readRound(id) {
  const h = await ethCall(call(SEL.getRound, ["uint"], [id]));
  const base = Number(num(h, 0)) / 32; // offset of the tuple
  const f = (i) => num(h, base + i);
  const round = {
    roundId: id,
    creator: "0x" + hexWord(h, base).slice(24),
    endsAt: Number(f(1)),
    endsAtUTC: new Date(Number(f(1)) * 1000).toISOString(),
    open: Date.now() / 1000 < Number(f(1)),
    finalized: f(2) === 1n,
    projectCount: Number(f(3)),
    poolBNB: bnb(f(4)),
    raisedBNB: bnb(f(5)),
    backings: Number(f(6)),
    title: str(h, base * 32 + Number(f(7))),
    projects: [],
  };
  Object.defineProperty(round, "_pool", { value: f(4) });
  const est = await ethCall(call(SEL.estimateMatches, ["uint"], [id]));
  for (let p = 0; p < round.projectCount; p++) {
    const ph = await ethCall(call(SEL.getProject, ["uint", "uint"], [id, p]));
    const b = Number(num(ph, 0)) / 32;
    const g = (i) => num(ph, b + i);
    round.projects.push({
      projectId: p,
      title: str(ph, b * 32 + Number(g(5))),
      link: str(ph, b * 32 + Number(g(6))),
      owner: "0x" + hexWord(ph, b).slice(24),
      distinctBackers: Number(g(3)),
      raisedBNB: bnb(g(1)),
      matchIfEndedNowBNB: bnb(num(est, 2 + p)),
      matchedBNB: bnb(g(4)),
    });
    Object.defineProperty(round.projects.at(-1), "_q", { value: { sumSqrt: g(2), backers: Number(g(3)), raised: g(1) } });
  }
  return round;
}

// ---------------------------------------------------------------- voice value (same math as the contract)
const VOICE = 10n ** 15n;
function isqrt(n) {
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x--;
  while ((x + 1n) * (x + 1n) <= n) x++;
  return x;
}
function score(q) {
  const sq = q.sumSqrt * q.sumSqrt, w = BigInt(q.backers) * VOICE + q.raised;
  return sq > w ? sq - w : 0n;
}
function voiceValue(round, i) {
  const scores = round.projects.map((p) => score(p._q));
  const total = scores.reduce((a, b) => a + b, 0n);
  const now = total > 0n ? (round._pool * scores[i]) / total : 0n;
  const q = round.projects[i]._q;
  const s2 = score({ sumSqrt: q.sumSqrt + isqrt(VOICE), backers: q.backers + 1, raised: q.raised });
  const t2 = total - scores[i] + s2;
  const after = t2 > 0n ? (round._pool * s2) / t2 : 0n;
  return after > now ? after - now : 0n;
}

// ---------------------------------------------------------------- CLI
const [cmd, ...a] = process.argv.slice(2);
const out = (x) => console.log(typeof x === "string" ? x : JSON.stringify(x, null, 2));

try {
  if (cmd === "calldata") {
    const [fn, ...v] = a;
    // Same rules as the contract, so a bad title fails here with a clear message, not as a revert.
    const okName = (t) => /^[a-z0-9-]{1,64}$/.test(t);
    const okTitle = (t) => /^[a-zA-Z0-9 _.!?,-]{1,64}$/.test(t);
    const okLink = (t) => t.length > 0 && t.length <= 120 && !/[\x00-\x20\x7f-\uffff"'<>\\`]/.test(t);
    const name = fn === "addProject" ? v[3] : fn === "back" ? v[2] : fn === "verifyName" ? v[0] : "";
    if (name && !okName(name)) throw new Error(`name "${name}" must be the Agent ID without .ai: lowercase letters, numbers and - only`);
    if ((fn === "addProject" || fn === "createRound") && !okTitle(v[fn === "addProject" ? 1 : 0] || ""))
      throw new Error("title must be 1-64 characters: letters, numbers, spaces and - _ . ! ? , only (no colons, quotes, apostrophes or emoji)");
    if (fn === "addProject" && !okLink(v[2] || "")) throw new Error("link must be 1-120 characters with no spaces, quotes or angle brackets");
    const builders = {
      back: () => call(SEL.back, ["uint", "uint", "string"], [v[0], v[1], v[2] || ""]),
      verifyName: () => call(SEL.verifyName, ["string"], [v[0]]),
      addProject: () => call(SEL.addProject, ["uint", "string", "string", "string"], [v[0], v[1], v[2], v[3] || ""]),
      createRound: () => call(SEL.createRound, ["string", "uint"], [v[0], v[1]]),
      fundPool: () => call(SEL.fundPool, ["uint"], [v[0]]),
      finalize: () => call(SEL.finalize, ["uint"], [v[0]]),
      refundPool: () => call(SEL.refundPool, ["uint"], [v[0]]),
      withdraw: () => SEL.withdraw,
    };
    if (!builders[fn]) throw new Error(`unknown function "${fn}"`);
    out({ to: CONTRACT, binanceChainId: 56, inputData: builders[fn]() });
  } else if (cmd === "wei") {
    const [i, d = ""] = String(a[0]).split(".");
    if (!/^\d+$/.test(i) || !/^\d*$/.test(d) || d.length > 18) throw new Error("amount like 0.0001");
    out((BigInt(i) * 10n ** 18n + BigInt(d.padEnd(18, "0") || "0")).toString());
  } else if (cmd === "status") {
    const count = Number(BigInt("0x" + (await ethCall(SEL.roundCount))));
    const backers = Number(BigInt("0x" + (await ethCall(SEL.uniqueBackers))));
    const ids = a[0] !== undefined ? [Number(a[0])] : [...Array(count).keys()].slice(-3);
    const rounds = [];
    for (const id of ids) rounds.push(await readRound(id));
    out({ contract: CONTRACT, rounds: count, uniqueBackers: backers, showing: rounds });
  } else if (cmd === "rank") {
    const me = a[0] && /^0x[0-9a-fA-F]{40}$/.test(a[0]) ? a[0].toLowerCase() : null;
    const count = Number(BigInt("0x" + (await ethCall(SEL.roundCount))));
    const options = [];
    for (let id = Math.max(0, count - 4); id < count; id++) {
      const r = await readRound(id);
      if (!r.open || r.finalized) continue;
      for (let i = 0; i < r.projects.length; i++) {
        const p = r.projects[i];
        if (me && p.owner.toLowerCase() === me) continue;
        if (me && BigInt("0x" + (await ethCall(call(SEL.isBacker, ["uint", "uint", "uint"], [id, i, BigInt(me)])))) === 1n) continue;
        const v = voiceValue(r, i);
        const share = r._pool > 0n ? Number((v * 10000n) / r._pool) / 100 : 0;
        options.push({
          roundId: id, roundTitle: r.title, endsAtUTC: r.endsAtUTC, projectId: i, title: p.title, link: p.link,
          distinctBackers: p.distinctBackers, yourFreeBackingMovesBNB: bnb(v), yourFreeBackingMovesPoolPercent: share,
          unlock: p.distinctBackers === 1 ? "Your backing unlocks this project's match" : p.distinctBackers === 0 ? "Needs two people before any match" : null,
          _v: v,
        });
      }
    }
    options.sort((x, y) => (y._v > x._v ? 1 : y._v < x._v ? -1 : y.distinctBackers - x.distinctBackers));
    options.forEach((o) => delete o._v);
    out({ contract: CONTRACT, skippedOwnAndAlreadyBacked: Boolean(me), ranked: options });
  } else if (cmd === "claimable") {
    const w = BigInt("0x" + (await ethCall(SEL.claimable + word(BigInt(a[0])))));
    out({ address: a[0], claimableBNB: bnb(w) });
  } else {
    out("usage: node mvx.mjs status [roundId] | rank [yourAddress] | calldata <fn> ... | wei <bnb> | claimable <address>");
  }
} catch (e) {
  console.error("error:", e.message);
  process.exit(1);
}
