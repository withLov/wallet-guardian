# Plan for 18 December 2026

Build time is 12:00 to 18:00. Live demo only, no slides.

## What we show

1. A fake airdrop page asks for a signature
2. The user calls the Guardian: "They promise me 500 USDT. Should I sign?"
3. The checks appear one by one on screen
4. The Guardian answers by voice: "Do not sign. You would give this site access to all your USDT. Press Reject."
5. It finds an old dangerous approval and helps the user revoke it. The card turns green

Step 5 is the one to protect: the judges see a result, not just advice.

## Scope

**Must work:** transaction decoding, contract age and public code, the Grok investigation, the live screen, the Mazed call, finding and revoking an approval.

**Only if all of that works by 16:00:** web reports through Olostep, checking an address before a transfer.

**Not building:** PDF reports, money flow graphs, MetaMask Snap, round-the-clock monitoring, token scanner, tax reports.

## Prizes we aim for

| Prize | What has to be true |
|---|---|
| Best overall AI agent | Grok decides what to investigate, and the judges can see it |
| Mazed | The call is how people use the product, not an extra |
| Crypto | A real on-chain result on Avalanche Fuji |

## Timeline

| Time | What | Who |
|---|---|---|
| 12:00-12:30 | Keys into `.env`, confirm `shared/types.ts`, ask Mazed the four questions | everyone |
| 12:30-14:00 | Build against the sample data. The agent serves sample data by 13:00 | each zone |
| 14:00 | **Merge 1:** Claim, investigation and verdict on screen. Decide on Mazed | integration owner |
| 14:00-15:00 | Real checks, approval list, call connected | each zone |
| 15:00 | **Merge 2:** revoke works, the call speaks the verdict | integration owner |
| 15:00-16:00 | Test set, trick test, demo contracts | each zone |
| 16:00 | **Merge 3:** the whole demo runs from `main` | everyone |
| 16:30 | **Feature freeze.** Only fixes from here | everyone |
| 17:00-17:40 | Rehearse three times on the demo laptop | everyone |
| 17:45 | Submit. Nobody touches `main` after this | integration owner |

The integration owner merges pull requests, owns `shared/` and `package.json`, and keeps `main` running.

## Before Friday

- [ ] Ask the organizers: is code written before 12:00 allowed? Until they answer, this repository holds only structure, data format and tools
- [ ] Ask the organizers: can one project win several prizes, what are the judging criteria, how long is the demo?
- [ ] Ask the organizers: may a team linked to Crypto Club Vienna enter the crypto challenge?
- [ ] Every laptop: `npm install` and `npm run check` pass, so nobody downloads packages on event Wi-Fi
- [ ] Every laptop: Grok Build installed, Chrome with MetaMask and a new test wallet
- [ ] Test AVAX on Fuji in the demo wallet
- [ ] Olostep key
- [ ] 5 to 10 short talks with wallet owners: "Have you ever signed something without understanding it?" Write down the real answers

## Roles

| Zone | Person |
|---|---|
| checks | |
| agent | |
| web | |
| call | |
| Integration owner | |
