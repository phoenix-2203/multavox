require("@nomicfoundation/hardhat-toolbox");

const PK = process.env.DEPLOYER_PRIVATE_KEY; // never commit this; set it in your shell only
const FORK = process.env.FORK === "1";

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "cancun" },
  },
  networks: {
    hardhat: FORK
      ? { chainId: 56, forking: { url: process.env.BSC_RPC || "https://bsc-rpc.publicnode.com" } }
      : {},
    bsc: {
      url: process.env.BSC_RPC || "https://bsc-dataseed.bnbchain.org",
      chainId: 56,
      accounts: PK ? [PK] : [],
    },
  },
  etherscan: {
    // An Etherscan V2 API key (free at etherscan.io) works for BscScan verification.
    apiKey: process.env.ETHERSCAN_API_KEY || "",
  },
  sourcify: { enabled: true },
};
