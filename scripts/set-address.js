// Writes the deployed contract address (and optionally your GitHub repo) into the site, the skill and the README.
//   node scripts/set-address.js 0xContractAddress [github-user/multavox]
const fs = require("fs");
const path = require("path");

const ZERO = "0x0000000000000000000000000000000000000000";

function setAddress(addr, repo) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(addr || "")) throw new Error("Give the contract address, e.g. 0xAbc...");
  const root = path.join(__dirname, "..");
  const files = ["docs/index.html", "skills/multavox/scripts/mvx.mjs", "README.md"];
  for (const f of files) {
    const p = path.join(root, f);
    let s = fs.readFileSync(p, "utf8");
    s = s.split(ZERO).join(addr);
    if (repo) s = s.split("phoenix-2203/multavox").join(repo); // default repo is already filled in
    fs.writeFileSync(p, s);
    console.log("updated", f);
  }
}

module.exports = { setAddress };
if (require.main === module) setAddress(process.argv[2], process.argv[3]);
