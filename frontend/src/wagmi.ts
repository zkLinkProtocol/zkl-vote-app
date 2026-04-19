import { createConfig, createStorage, http } from "wagmi";
import { mainnet } from "viem/chains";
import { getDefaultConfig } from "connectkit";
import { DEPLOYMENTS, zklinkNova } from "./config";

const wcProjectId =
  (import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined) ||
  "zkl-governance-placeholder";

// Bump this when structural changes (chains list, connectors, addresses) make
// previously stored wagmi/ConnectKit state invalid. It invalidates old
// localStorage entries and stops stale "already connected" UI after refactors.
const STORAGE_KEY = "zkl-gov.wagmi.v2-dual";

export const wagmiConfig = createConfig({
  ...getDefaultConfig({
    appName: "ZKL Governance",
    appDescription: "Snapshot-style on-chain voting for ZKL holders.",
    walletConnectProjectId: wcProjectId,
    chains: [zklinkNova, mainnet],
    transports: {
      [zklinkNova.id]: http(DEPLOYMENTS[zklinkNova.id].rpcUrl),
      [mainnet.id]: http(DEPLOYMENTS[mainnet.id].rpcUrl),
    },
    ssr: false,
  }),
  storage: createStorage({
    key: STORAGE_KEY,
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
  }),
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
