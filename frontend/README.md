# frontend/

Vite + React 19 + wagmi 2 + ConnectKit. Reads the on-chain Governance contracts directly —
no backend.

## Dev
```bash
pnpm install
cp .env.example .env.local   # optional
pnpm dev --host              # http://localhost:5173/
```

## Env (`.env.local`)

Both optional; both are `.gitignored`.

| Var                              | Effect                                                              |
|----------------------------------|---------------------------------------------------------------------|
| `VITE_WALLETCONNECT_PROJECT_ID`  | Unlocks WalletConnect modal & mobile QR. Injected wallets work w/o. |
| `VITE_LAUNCH_AT`                 | ISO-8601 UTC cutoff. Hides test proposals with earlier `startTime`. |

## Build
```bash
pnpm build         # tsc -b && vite build → dist/
pnpm preview       # serve the built dist/
```

## Architecture notes

- All queries go through wagmi's `useReadContracts` hitting the on-chain contract. There is **no
  `eth_getLogs` scanning** — vote history is served by the contract's `getVoteHistory(id, offset,
  limit)` view.
- RPC is pinned in `src/config.ts` (`rpcUrl` per chain) and threaded into wagmi's `transports` so
  ConnectKit's ENS reverse lookup never falls back to viem's default `eth.merkle.io`.
- The wagmi storage key is versioned (`zkl-gov.wagmi.v2-dual` in `src/wagmi.ts`) so local wallet
  state from an older config does not leak forward. Bump it whenever chains / connectors change.
- `public/snapshot-history.json` snapshots the previous off-chain Snapshot space; merged into the
  proposal list under the "Historical" pill.

See the repo-root `README.md` for the full governance flow and deployed contract addresses.
