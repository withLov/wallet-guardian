# Zone: web

Branch `dev-web`. You build what the judges see. `vite.config.ts` is ready: it forwards `/api` to the agent server and has Tailwind on. Put `@import "tailwindcss";` in your CSS file.

Lovable draws the components, see `docs/LOVABLE.md`. They go into `web/ui/`. This zone adds the page frame, the API client, MetaMask and the revoke flow.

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

The person in `checks` deploys them and puts the addresses in `checks/demo-contracts.ts`. Import them from there.

Rehearsal, from the repo root: `npm run dev`. Open `http://localhost:5173/?page=trick`. Restart Vite after `checks/demo-contracts.ts` appears. Until that file exists, Claim stays on the sample and does not open the wallet.

## Done when

- The flow works in Chrome with MetaMask on Fuji, from Claim to Reject to Revoke
- Text is readable from the back of a room
- `unknown` looks different from safe
