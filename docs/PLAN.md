# Plan for 18 December 2026

Build time is 12:00 to 18:00. Live demo only, no slides. Three people build, Lovable draws the screens. Product code and Lovable screens start at 12:00.

## What we show

1. A fake airdrop page asks for a signature
2. The user calls the Guardian: "They promise me 500 USDT. Should I sign?"
3. The checks appear one by one on screen
4. The Guardian answers by voice: "Do not sign. You would give this site access to all your USDT. Press Reject."
5. It finds an old dangerous approval and helps the user revoke it. The card turns green

Step 5 is the one to protect: the judges see a result, not just advice.

## Roles

| Person | Zones | Also does |
|---|---|---|
| withLov, with Lovable | `web`, then `call` | Mazed, demo script |
| Builder A: _name_ | `checks` | Demo contracts on Fuji, test set |
| Builder B: _name_ | `agent` | Merges into `main`, owns `shared/` and `package.json`, trick test |
| Away for most of the build: _name_ | none | Preparation before 12:00, test user in rehearsals if back |

## Queue

Nothing is cut. We build in this order and show what works at 16:30. Do not start a later step while an earlier one is broken.

1. **By 14:00:** transaction decoding, contract age, public code, the Grok investigation, the live screen
2. **By 15:00:** the Mazed call, finding and revoking an approval
3. **By 16:00:** trick test, test set of 20 transactions, web reports through Olostep, address reputation through GoPlus on mainnet, checking an address before a transfer

**Not building:** PDF reports, money flow graphs, MetaMask Snap, round-the-clock monitoring, token scanner, tax reports.

## Prizes we aim for

| Prize | What has to be true |
|---|---|
| Best overall AI agent | Grok decides what to investigate, and the judges can see it |
| Mazed | The call is how people use the product, not an extra |
| Crypto | A real on-chain result on Avalanche Fuji |

## Timeline

| Time | withLov + Lovable | Builder A | Builder B |
|---|---|---|---|
| 10:00-12:00 | Ask the Mazed team the four questions in `call/README.md` | Keys, wallets, Wi-Fi | Keys, xAI model name |
| 12:00-12:30 | Start Lovable with `docs/LOVABLE.md` | `decode_tx` | API with sample data |
| 12:30-13:30 | Set up the Mazed agent while Lovable works | Contract age, public code | Grok loop |
| 13:30-14:00 | Move the Lovable screens into `web/` once | Demo contracts on Fuji | `rules.ts` |
| **14:00** | **Merge 1:** Claim, investigation, verdict on screen. **Decide on Mazed** | same | merges |
| 14:00-15:00 | MetaMask, then the call on the page | `listApprovals` | `/api/ask`, real checks connected |
| **15:00** | **Merge 2:** revoke works, the call speaks the verdict | same | merges |
| 15:00-16:00 | Revoke card, demo script | Test set, GoPlus, Olostep | Trick test, speed |
| **16:00** | **Merge 3:** the whole demo runs from `main` | same | merges |
| **16:30** | **Feature freeze.** Only fixes from here | same | same |
| 17:00-17:40 | Rehearse three times on the demo laptop | same | same |
| **17:45** | Submit. Nobody touches `main` after this | same | same |

**If `web` is late at 14:00,** Builder A takes the call, because the demo fails without a screen but can survive a simpler call.

## Before Friday

- [ ] Everyone: accept the GitHub invitation, then `npm install` and `npm run check` pass, so nobody downloads packages on event Wi-Fi
- [ ] Everyone: Grok Build installed, Chrome with MetaMask and a new test wallet without real money
- [ ] The person who will be away: test AVAX on Fuji in the demo wallet, Olostep key
- [ ] The person who will be away: 5 to 10 short talks with wallet owners. Ask "Have you ever signed something without understanding it?" and write down the real answers
- [ ] Be on site at 12:00 with all four people, because teams are locked then
