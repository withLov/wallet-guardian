# Zone: checks

Branch `dev-checks`. You turn a transaction into facts. No model calls here, only code and data sources.

## Deliver

`checks/index.ts` exports `runCheck` and `listApprovals` with the types `RunCheck` and `ListApprovals` from `shared/types.ts`.

| Check | What it answers | Source |
|---|---|---|
| `decode_tx` | What does this transaction allow? Unlimited `approve`, `increaseAllowance` and `setApprovalForAll` to an unknown contract are red flags | `viem`, no network |
| `contract_age` | When was the contract created? | Routescan |
| `contract_verified` | Is the source code public? | Routescan |
| `address_reputation` | Is the address known for scams? | GoPlus, mainnets only |
| `web_reports` | Do people report this site or address? | Olostep |

`listApprovals` finds old approvals, reads the current allowance, and marks the dangerous ones.

Build in this order: `decode_tx`, `contract_age`, `contract_verified`, `listApprovals`, `address_reputation`, `web_reports`.

## Also yours

- **Demo contracts on Fuji, by 14:00.** The scene needs a test token and two copies of a fresh contract with unpublished code: one asks for the approval on the airdrop page, the other holds the old approval that the user revokes. Step by step, with no crypto knowledge needed: [DEMO-CONTRACTS.md](DEMO-CONTRACTS.md). Write the contracts first at 12:00, so your human deploys them while you work on `decode_tx`. Export the addresses from `checks/demo-contracts.ts`
- **Demo reset before every rehearsal.** A revoke removes the old approval, so it is signed again before each run. See the end of [DEMO-CONTRACTS.md](DEMO-CONTRACTS.md)
- **Test set, after 15:00.** 10 dangerous and 10 normal transactions with the expected result, run against the real agent. Report the real numbers, including misses

## Data sources, tested on 2026-12-16 without a key

- **Routescan**, Etherscan-compatible:
  - Avalanche: `https://api.routescan.io/v2/network/mainnet/evm/43114/etherscan/api`
  - Fuji testnet: `https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api`
  - Creation: `?module=contract&action=getcontractcreation&contractaddresses=0x...` gives the transaction hash; read its block for the date
  - Public code: `?module=contract&action=getabi&address=0x...`
  - Approvals of one wallet: `?module=logs&action=getLogs&fromBlock=0&toBlock=latest&topic0=0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925&topic1=<owner padded to 32 bytes>&topic0_1_opr=and&page=1&offset=100`. Without `fromBlock` and `toBlock` it fails
- **GoPlus**:
  - Address: `https://api.gopluslabs.io/api/v1/address_security/0x...?chain_id=43114`
  - Contract asking for approval: `https://api.gopluslabs.io/api/v1/approval_security/43114?contract_addresses=0x...`
  - **It does not know Fuji (43113).** Return `unknown` there
- **Fuji node**: `https://api.avax-test.network/ext/bc/C/rpc`
- **Etherscan**: the free plan does not cover Avalanche history. Use it for Ethereum only

Both services answer errors with HTTP 200, so check `status` or `code` in the body. An approval event shows what was once allowed; read `allowance(owner, spender)` from the chain to see what is still open.

## Done when

- Every check returns within 5 seconds and returns `unknown` on failure
- Tests cover `decode_tx`: unlimited approve, small approve, `setApprovalForAll`, plain transfer, unknown call
