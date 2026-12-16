# Zone: web

Branch `dev-web`. You build what the judges see. `vite.config.ts` is ready and forwards `/api` to the agent server.

## Deliver

One screen, split in two:

```
+- "Claim airdrop" page ------+- Wallet Guardian ------------+
|                             | (o) Call in progress         |
|  Get 500 USDT!              |                              |
|  [ Claim ]                  | v Read the transaction       |
|                             | v Full access to all USDT    |
|  MetaMask opens here        | v Contract is 2 days old     |
|                             | v Code is hidden             |
|                             |                              |
|                             | DO NOT SIGN                  |
+-----------------------------+------------------------------+
```

1. The fake airdrop page builds the approval, sends it to `POST /api/investigations`, and opens MetaMask
2. The Guardian panel shows checks as they arrive, then the verdict
3. The wallet panel lists old approvals. "Revoke" opens MetaMask with `approve(spender, 0)`, and the card turns green once the chain confirms it
4. A clear space where the Mazed call goes

The airdrop page is a demo prop. Label it "Demo" in a corner, keep it on localhost and the Fuji testnet, and do not copy a real brand.

## Demo contracts on Fuji

The scene needs a test token and a fresh contract with unpublished code that asks for the approval. Deploy both with Remix and write their addresses in `web/README.md`. Test AVAX comes from the Avalanche faucet; get it early, because faucets limit requests.

## Done when

- The flow works in Chrome with MetaMask on Fuji, from Claim to Reject to Revoke
- Text is readable from the back of a room
- `unknown` looks different from safe
