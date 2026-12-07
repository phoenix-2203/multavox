// LOCAL TESTING ONLY: deploys a mock registry + Multavox on a local Hardhat node and runs a small round.
const { ethers } = require("hardhat");
async function main() {
  const s = await ethers.getSigners();
  const reg = await (await ethers.getContractFactory("MockAgentID")).deploy();
  for (let i = 0; i < 6; i++) await reg.mint(s[i].address, `user${i}`);
  const om = await (await ethers.getContractFactory("Multavox")).deploy(await reg.getAddress());
  const now = (await ethers.provider.getBlock("latest")).timestamp;
  await om.connect(s[0]).createRound("Local demo round", now + 7200, { value: ethers.parseEther("0.002") });
  await om.connect(s[1]).addProject(0, "Alpha tool", "https://github.com/x/alpha", "user1");
  await om.connect(s[2]).addProject(0, "Beta bot", "https://x.com/beta", "");
  for (const i of [3, 4, 5]) await om.connect(s[i]).back(0, 0, `user${i}`, { value: ethers.parseEther("0.0001") });
  await om.connect(s[3]).back(0, 1, "", { value: ethers.parseEther("0.0005") });
  console.log(await om.getAddress());
}
main();
