#!/usr/bin/env node
// Writes Proof of Community badges: one SVG per project with its live count of verified backers.
// Run by .github/workflows/site.yml before each Pages deploy. No dependencies (Node 18+).
//   node scripts/badges.mjs <outDir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CONTRACT = process.env.MULTAVOX_ADDRESS || "0x35586606b9D2Ba984f3A99fcc3cbF744FCA7CB4e";
const RPCS = [process.env.BSC_RPC, "https://bsc-dataseed.bnbchain.org", "https://bsc-rpc.publicnode.com"].filter(Boolean);
const out = process.argv[2] || "docs/badges";

const word = (n) => BigInt(n).toString(16).padStart(64, "0");
const num = (h, i) => BigInt("0x" + h.slice(i * 64, i * 64 + 64));
async function call(data) {
  for (const url of RPCS) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: CONTRACT, data }, "latest"] }) });
      const j = await r.json();
      if (j.result) return j.result.slice(2);
    } catch {}
  }
  throw new Error("BNB Chain unreachable");
}

// Width estimate for the badge font (Verdana-like metrics at 11px).
const textWidth = (s) => Math.round([...s].reduce((w, c) => w + (/[ilj.,:']/.test(c) ? 3.5 : /[mwMW]/.test(c) ? 10 : /[A-Z0-9]/.test(c) ? 7.8 : 6.6), 0));
function badge(right) {
  const left = "Multavox";
  const lw = textWidth(left) + 30, rw = textWidth(right) + 20, w = lw + rw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" role="img" aria-label="${left}: ${right}">
<title>${left}: ${right}</title>
<rect width="${w}" height="22" rx="11" fill="#17162B"/>
<rect x="${lw}" width="${rw}" height="22" rx="11" fill="#5A31F4"/>
<rect x="${lw}" width="12" height="22" fill="#5A31F4"/>
<circle cx="13" cy="11" r="4.5" fill="#8F72FF"/>
<g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11">
<text x="23" y="15">${left}</text>
<text x="${lw + 10}" y="15">${right}</text>
</g>
</svg>
`;
}

const count = Number(BigInt("0x" + (await call("0x127f0b3f"))));
mkdirSync(out, { recursive: true });
let n = 0;
for (let r = 0; r < count; r++) {
  const h = await call("0x8f1327c0" + word(r));
  const base = Number(num(h, 0)) / 32;
  const projects = Number(num(h, base + 3));
  for (let p = 0; p < projects; p++) {
    const ph = await call("0x49df9464" + word(r) + word(p));
    const b = Number(num(ph, 0)) / 32;
    const backers = Number(num(ph, b + 3));
    writeFileSync(join(out, `r${r}-p${p}.svg`), badge(`${backers} verified ${backers === 1 ? "backer" : "backers"}`));
    n++;
  }
}
console.log(`wrote ${n} badges for ${count} rounds`);
