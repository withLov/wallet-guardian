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
| withLov, with Lovable | `web`, then `call` | Mazed, demo script. The only one with Lovable: draws what any zone needs, see `docs/LOVABLE.md` |
| Builder A: Zhenya (`ENUK17-creator`) | `checks` | Demo contracts on Fuji ([step by step](../checks/DEMO-CONTRACTS.md)), demo reset before each rehearsal, test set |
| Builder B: Svyat (`gelium123`) | `agent` | Merges into `main`, owns `shared/` and `package.json`, trick test |
| Away for most of the build: germanique | none | Preparation before 12:00, test user in rehearsals if back |

## Second station

germanique's laptop stays on our table. withLov runs a second agent on it, so `web` and `call` move at the same time, and it is the spare demo laptop.

- It gets long, clear tasks: instructions for the Mazed agent, the connection to our API, the demo script. Hard work, such as MetaMask and moving the Lovable code, stays on withLov's own laptop
- Never more than two agents per person. Unread code costs more time than it saves
- If anyone asks where the fourth person is, say it plainly: they helped prepare and had to leave

**Before its owner leaves:**

- [ ] The owner signs in to Grok and GitHub personally, collects the event credits, and agrees that we use them. No passwords are shared
- [ ] The project is cloned and shows `27 passed`, `.env` is filled in, MetaMask has a test wallet without real money
- [ ] Sleep is off, the charger stays, and withLov can unlock it
- [ ] Private chats and mail are closed, because judges may see this screen
- [ ] In the project folder, `git config user.name` and `git config user.email` are set to withLov, so commits carry the right author. This affects only this project

**If the laptop cannot stay,** make a second working copy on withLov's laptop instead. Both agents then share one Grok limit:

```
git worktree add ../wallet-guardian-call dev-call
cd ../wallet-guardian-call
npm install
```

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
| 12:00-12:30 | Start Lovable with `docs/LOVABLE.md` | Agent writes the demo contracts, then `decode_tx`; Zhenya deploys them with Remix meanwhile | API with sample data |
| 12:30-13:30 | Set up the Mazed agent on the second station while Lovable works | Contract age, public code | Grok loop |
| 13:30-14:00 | Move the Lovable screens into `web/` once; sign the old approval on the demo laptop | Old approval, addresses into `checks/demo-contracts.ts` | `rules.ts` |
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
- [ ] Everyone: Grok Build installed, Chrome with MetaMask and a new test wallet without real money, with the Fuji network added (see `checks/DEMO-CONTRACTS.md`)
- [ ] germanique: at least 0.5 test AVAX on Fuji in the demo wallet and in Zhenya's wallet, Olostep key
- [ ] germanique: 5 to 10 short talks with wallet owners. Ask "Have you ever signed something without understanding it?" and write down the real answers
- [ ] germanique: prepare the second station, see above
- [ ] Be on site at 12:00 with all four people, because teams are locked then
