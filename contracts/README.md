# contracts/

`Governance.sol` — Snapshot-style on-chain governance for ZKL.

## Toolchain

Two parallel stacks share the same `src/Governance.sol`:

| Stack                     | Used for                              | Config                |
|---------------------------|---------------------------------------|-----------------------|
| Foundry                   | tests, mainnet deploy                 | `foundry.toml`        |
| Hardhat + hardhat-zksync  | zkLink Nova deploy (ZKsync stack)     | `hardhat.config.ts`   |

Foundry outputs go to `out/` and `cache/`. Hardhat-ZKsync outputs go to `artifacts-zk/` and
`cache-zk/`. Both are gitignored.

## Commands

### Test (Foundry)
```bash
forge build
forge test -vv
```

All 20 tests should pass. A 100-voter tally uses ~235k gas.

### Deploy — Nova (ZKsync)
```bash
set -a; source .env; set +a
ZKL_ADDRESS=$ZKL_NOVA pnpm exec hardhat deploy-zksync \
  --script deploy-nova.ts --network zkLinkNova
```

### Deploy — Ethereum mainnet
```bash
set -a; source .env; set +a
ZKL_ADDRESS=$ZKL_MAINNET forge script script/Deploy.s.sol \
  --rpc-url $MAINNET_RPC_URL --broadcast --private-key $PRIVATE_KEY
```

## Secrets

`.env` (gitignored) holds the deployer key and addresses. `.env.example` is a safe template.

After every redeploy, update `frontend/src/config.ts` with the new `governance` address and
`deployBlock`.
