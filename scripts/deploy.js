// Deploy Multavox to BNB Chain mainnet and write the address into the site and the agent skill.
// Usage (your own computer; the key never leaves it):
//   DEPLOYER_PRIVATE_KEY=0x... npx hardhat run scripts/deploy.js --network bsc
// Or deploy with Remix (see README) and then run:  node scripts/set-address.js 0xYourContract phoenix-2203/multavox
const { ethers, network } = require("hardhat");
const { setAddress } = require("./set-address");

const AGENT_ID_REGISTRY = "0x60b9262456de011f7d15a54cdd8c48baaa8b022f";

async function main() {
  if (network.name !== "bsc") throw new Error("Run with --network bsc");
  const [deployer] = await ethers.getSigners();
  const bal = await ethers.provider.getBalance(deployer.address);
  console.log("Deployer:", deployer.address, "balance:", ethers.formatEther(bal), "BNB");
  const om = await (await ethers.getContractFactory("Multavox")).deploy(AGENT_ID_REGISTRY);
  await om.waitForDeployment();
  const addr = await om.getAddress();
  console.log("Multavox deployed at:", addr);
  console.log("Deploy tx:", om.deploymentTransaction().hash);
  setAddress(addr, process.env.REPO_SLUG);
  console.log("\nVerify on BscScan:");
  console.log(`  npx hardhat verify --network bsc ${addr} ${AGENT_ID_REGISTRY}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
