// LOCAL TESTING ONLY: deploys a mock Agent ID registry + Multavox on a local Hardhat node
// and fills a round with realistic activity so the site can be previewed.
const { ethers } = require("hardhat");
async function main() {
  const s = await ethers.getSigners();
  const reg = await (await ethers.getContractFactory("MockAgentID")).deploy();
  const names = ["phoenix", "ada", "kemi", "rizal", "budi", "linh", "tunde", "sari", "omar", "ivy", "chen", "nia", "dewi", "ike", "yara", "femi"];
  for (let i = 0; i < names.length; i++) await reg.mint(s[i].address, names[i]);
  const om = await (await ethers.getContractFactory("Multavox")).deploy(await reg.getAddress());
  const from = await ethers.provider.getBlockNumber();
  const now = (await ethers.provider.getBlock("latest")).timestamp;
  const E = ethers.parseEther;
  await om.connect(s[0]).createRound("Agent ID Builders Round", now + 19 * 3600, { value: E("0.002") });
  const projects = [["Agent Radar", "https://github.com/x/agent-radar", 1], ["BNB Docs in Yoruba", "https://x.com/kemi", 2], ["Mint Guard", "https://github.com/x/mint-guard", 3], ["Onchain Quiz", "https://github.com/x/quiz", 4], ["Tiny Faucet", "https://github.com/x/faucet", 5]];
  for (const [t, l, i] of projects) await om.connect(s[i]).addProject(0, t, l, names[i]);
  const back = async (i, p, v = "0") => om.connect(s[i]).back(0, p, names[i], { value: E(v) });
  for (const i of [6, 7, 8, 9, 10, 11]) await back(i, 1);          // Docs: 6 free
  for (const i of [6, 12, 13]) await back(i, 0);                   // Radar: 3
  await back(1, 1);                                                // owner of Radar (s1) backs Docs (owned by s2)
  await back(2, 0);                                                // owner of Docs backs Radar: a mutual pair
  await back(14, 2, "0.01");                                       // Guard: one big-ish backer
  await back(15, 3);                                               // Quiz: 1 (unlock pending)
  await om.connect(s[19]).fundPool(0, { value: E("0.001") });
  console.log(JSON.stringify({ address: await om.getAddress(), from }));
}
main();
