import { Wallet } from "zksync-ethers";
import { Deployer } from "@matterlabs/hardhat-zksync";
import type { HardhatRuntimeEnvironment } from "hardhat/types";

export default async function (hre: HardhatRuntimeEnvironment) {
  const pk = process.env.PRIVATE_KEY;
  const zkl = process.env.ZKL_ADDRESS;
  const owner = process.env.OWNER_ADDRESS;
  if (!pk) throw new Error("PRIVATE_KEY env var missing");
  if (!zkl) throw new Error("ZKL_ADDRESS env var missing");
  if (!owner) throw new Error("OWNER_ADDRESS env var missing");

  const wallet = new Wallet(pk);
  const deployer = new Deployer(hre, wallet);
  const artifact = await deployer.loadArtifact("Governance");
  const gov = await deployer.deploy(artifact, [zkl, owner]);
  const addr = await gov.getAddress();
  console.log("----------------------------------------");
  console.log("Governance deployed at:", addr);
  console.log("Network:               ", hre.network.name);
  console.log("ZKL token:             ", zkl);
  console.log("Owner:                 ", owner);
  console.log("----------------------------------------");
}
