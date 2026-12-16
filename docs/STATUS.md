# Status and handover

Last updated: 16 December 2026, evening. Read this first in a new session, then `AGENTS.md` and `docs/PLAN.md`. Update it whenever a decision changes or an open item closes.

## Where we are

Preparation is done except for the open items below. The repository holds structure, data format, sample data, rules and plans. There is **no product code yet, on purpose**: it starts at 12:00 on 18 December.

## The idea

**Wallet Guardian is an AI agent you call right before you sign a crypto transaction.** It investigates, says what you would lose, and talks you to a safe exit. It advises; the person decides and signs. It never has keys.

Pitch, about 25 seconds:

> In 2025, phishing hit 106,000 crypto wallet owners. A wallet can show a warning, but a beginner may not understand it. Wallet Guardian is an agent you call at that moment. It sees your screen, investigates, and talks you to safety. It's free for users; wallets and exchanges pay to protect their customers.

## Decisions and why

| Decision | Why |
|---|---|
| The call is the centre of the product | MetaMask already simulates transactions and warns by default, also on Avalanche. A warning cannot answer questions or lead someone out; we can. This also fits the Mazed prize |
| For ordinary wallet owners who do not understand what they sign | They need it most. Do not claim that experts never fall for phishing; they do |
| Wallets and exchanges pay, users do not | Beginners are unlikely to pay. This is a hypothesis, so present it as one |
| Grok leads the investigation, code has the last word on red flags | "Best AI agent" needs real choices by the model. Safety needs a rule the model cannot undo |
| The web page sends the transaction, nobody reads it off the screen | MetaMask shortens addresses |
| Live signing on Avalanche Fuji | No real money, and it fits the crypto prize |
| Nothing is cut, everything is queued | See the queue in `docs/PLAN.md` |
| No tax reports, no Imploa challenge | Different products |
| Olostep stays, in step 3 of the queue | It answers "is this airdrop official?" |
| Lovable draws screens only | It cannot open this repository, so its code is moved here once |
| Code starts at 12:00 and we do not write to the organizers | Team decision. The event page has no rule about earlier code, so we take the safe reading |
| The repository stays private | Invited people can edit it. It can be made public later |

## What judges seem to care about

From the event page and the notes the team collected: a real and confirmed problem, something that works beyond the demo, a clear business, and good engineering. So we show a trick test, honest numbers from the test set, and quotes from real wallet owners. One pitch for everyone.

The event page lists no judging criteria and no demo length. It says "No pitch decks. No slideware."

## Facts to have ready

- 2025: about $84 million lost and 106,106 victims of wallet phishing on Ethereum-type chains, [down 83% from 2024](https://cointelegraph.com/news/crypto-phishing-losses-fell-83-percent-2025-wallet-drainers). Name the drop yourself if asked
- January 2026: losses [rose 207% against December](https://decrypt.co/357450/signature-phishing-up-200-as-january-losses-pass-6m)
- Do not say that most stolen crypto is lost to phishing. By amount, large hacks are bigger
- [MetaMask security alerts](https://support.metamask.com/configure/wallet/security-alerts/): on by default, they warn but do not block
- Mazed [says its agents can see a shared screen](https://www.mazed.ai/), but its documentation is not published yet. We have not tested it
- The data sources we tested are listed in `checks/README.md`

## People and laptops

Three people build. The fourth prepares before 12:00 and is away for most of the build time. withLov takes `web` and `call`. **Still open: who takes `checks`, who takes `agent`, who is away and when.**

| Laptop | State on 16 December |
|---|---|
| withLov, Windows | Ready. Still to do: run `grok` once and sign in |
| Windows, teammate | Needs `gh auth login`. Node.js version not confirmed, must be 22.12 or newer |
| Mac 1 | Needs `gh auth login` and a Git name and email |
| Mac 2 | Homebrew could not build `gh`. Install the [official package](https://github.com/cli/cli/releases/download/v2.107.0/gh_2.107.0_macOS_universal.pkg), then `gh auth login`. The Git name was saved as "y" by mistake and needs fixing |

Nobody has run this project on a Mac yet. The setup scripts from 12 December accept Node.js 20, but this project needs 22.12.

When helping teammates: give Mac and Windows commands together, put no comments inside commands, and one command per block when a program asks questions.

## Open items

- [ ] Three GitHub invitations are sent and not accepted yet
- [ ] Every laptop shows `17 passed` after `npm install` and `npm run check`
- [ ] Names for `checks`, `agent` and the person who is away, into `docs/PLAN.md`
- [ ] Which laptop becomes the second station, see `docs/PLAN.md`
- [ ] Test wallet, test AVAX, Olostep key
- [ ] 5 to 10 short talks with wallet owners
- [ ] Mazed questions, on site between 10:00 and 12:00

## Next step

Collect the names and the laptop results from the team, fill them in here and in `docs/PLAN.md`, then prepare the demo script and the Mazed agent's instructions as text.
