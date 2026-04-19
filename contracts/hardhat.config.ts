import "@matterlabs/hardhat-zksync";
import type { HardhatUserConfig } from "hardhat/config";

const config: HardhatUserConfig = {
  zksolc: {
    version: "1.5.15",
    settings: {
      codegen: "evmla",
      optimizer: { enabled: true, mode: "3" },
    },
  },
  solidity: { version: "0.8.28" },
  paths: {
    sources: "./src",
    artifacts: "./artifacts-zk",
    cache: "./cache-zk",
  },
  networks: {
    zkLinkNova: {
      url: "https://rpc.zklink.io",
      ethNetwork: "mainnet",
      zksync: true,
      chainId: 810180,
    },
    hardhat: { zksync: true },
  },
};

export default config;
