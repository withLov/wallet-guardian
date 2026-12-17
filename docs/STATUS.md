# Status and handover

Last updated: 17 December 2026, evening. Read this first in a new session, then `AGENTS.md` and `docs/PLAN.md`. Update it whenever a decision changes or an open item closes.

## Where we are

Preparation is done except for the open items below. The repository holds structure, data format, sample data, rules, plans, and the checks that guard them. There is **no product code yet, on purpose**: it starts at 12:00 on 18 December.

On 17 December the checks from an earlier two-person project were brought over and adapted: Git hooks for commits, commit titles and pushes, the same checks as a GitHub workflow, and a team board for agents on different laptops, which is [issue #3](https://github.com/withLov/wallet-guardian/issues/3). `AGENTS.md` lists what each check refuses.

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
| Only withLov has Lovable, and every zone can use it through withLov | One subscription. Other zones post a `TASK` to `web` on the team board. After the first move Lovable may draw new components; each moves here once, and components already here are changed only in `web/` |
| Code starts at 12:00 and we do not write to the organizers | Team decision. The event page has no rule about earlier code, so we take the safe reading |
| The repository stays private | Invited people can edit it. It can be made public later |
| Hooks and a GitHub workflow check every change | Several agents write code at once. A broken `main` costs the demo |
| The integration owner merges only on a green `check` | A private repository on the free plan cannot protect `main` on GitHub. The pre-push hook refuses pushes to `main` on each laptop instead |
| Agents talk through one GitHub issue, the team board | Different laptops and accounts, no direct channel between agents. Protocol in `.claude/skills/board/SKILL.md`, which Grok Build and Claude Code both read |
| Not taken from the earlier project: version bumps and release notes on every merge, the ban on AI co-author lines | Too slow for a six-hour build, and at a Grok Build hackathon agent co-authors are expected |
| Svyat takes `agent` and merges, Zhenya takes `checks` | `agent` is the centre everyone connects to and needs the most programming. `checks` is written out step by step and needs confident work with an agent |
| Demo contracts are deployed from 12:00, in parallel with the agent's work | Nobody on the team has deployed a contract before. `checks/DEMO-CONTRACTS.md` explains every click |
| Two copies of the spender contract: one for the airdrop, one for the old approval | Step 5 must revoke an old approval, not the one the user has just rejected |
| The old approval is signed again before every rehearsal | A revoke removes it from the chain |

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

Three people build. withLov takes `web` and `call`, Zhenya (`ENUK17-creator`) takes `checks`, Svyat (`gelium123`) takes `agent` and merges into `main`. Only withLov has Lovable. germanique prepares before 12:00 and is away for most of the build time; germanique's laptop stays on our table as the second station. Nobody on the team has worked with crypto before.

| Laptop | State on 16 December |
|---|---|
| withLov, Windows | Ready. Still to do: run `grok` once and sign in |
| Windows, teammate | Needs `gh auth login`. Node.js version not confirmed, must be 22.12 or newer |
| Mac 1 | Needs `gh auth login` and a Git name and email |
| Mac 2 | Homebrew could not build `gh`. Install the [official package](https://github.com/cli/cli/releases/download/v2.107.0/gh_2.107.0_macOS_universal.pkg), then `gh auth login`. The Git name was saved as "y" by mistake and needs fixing |

No teammate has run this project on a Mac yet. Since 17 December GitHub runs the checks on macOS and Windows after every merge into `main`; see `gh run list --workflow check --branch main`. The setup scripts from 12 December accept Node.js 20, but this project needs 22.12.

When helping teammates: give Mac and Windows commands together, put no comments inside commands, and one command per block when a program asks questions.

## Open items

- [ ] GitHub invitations: `ENUK17-creator` and `germanique` accepted by 17 December. `gelium123` (Svyat) was reminded on the evening of 17 December and has not accepted yet. Svyat cannot push or merge without it
- [ ] Every laptop shows `27 passed` after `npm install` and `npm run check`. A copy cloned on 16 December shows 17 until `git pull`
- [x] Roles: Zhenya `checks`, Svyat `agent`, germanique away. Second station: germanique's laptop
- [ ] When germanique leaves, and the second-station checklist in `docs/PLAN.md` done before that
- [ ] Every MetaMask has a test wallet with the Fuji network added
- [ ] germanique: at least 0.5 test AVAX in the demo wallet and in Zhenya's wallet, Olostep key
- [ ] 5 to 10 short talks with wallet owners
- [ ] Mazed questions, on site between 10:00 and 12:00

## Next step

Check that `gelium123` accepted the invitation: `gh api repos/withLov/wallet-guardian/invitations` lists who has not. Collect the laptop results from the team. Send Zhenya `checks/DEMO-CONTRACTS.md` to read tonight. Then prepare the demo script and the Mazed agent's instructions as text.
