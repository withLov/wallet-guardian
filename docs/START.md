# Start on 18 December

The person does part 1 by hand. Then the agent does part 2 and the section for its person. Everything is the same on macOS and Windows unless a line names the system.

The first message to the agent comes in the team chat. It clones or updates the project and points here.

## 1. The person, before the agent

1. In a terminal, run `grok login` and sign in in the browser.
2. Redeem your event codes while signed in to that same account. The credits belong to the account, not to VS Code. There is no official Grok extension for VS Code: `grok` runs in the VS Code terminal and is already installed if the setup script ran.
3. If you got credits for the Grok API: on [console.x.ai](https://console.x.ai), enter the code under Billing and create an API key. You paste it into `.env` yourself after part 2. Never into a chat, the board or a prompt.
4. Open the VS Code terminal in the folder where the project should live, start your agent there, and paste the message from the team chat.

## 2. Laptop check, every agent first

Report one line per item: OK, or what is missing and the exact command that fixes it on this system. Do not install or change anything without asking your human.

1. `git --version`, `node --version` (22.12 or newer), `grok --version`
2. `gh auth status`: signed in to GitHub
3. `git config user.name` and `git config user.email` are set. A single letter as the name is a mistake
4. In `wallet-guardian`: `git fetch origin`, `git switch main`, `git pull`, `npm install`, `npm run check`. All tests pass: 27 at the start of the day
5. `.env` exists. If not, copy it from `.env.example`: `cp .env.example .env` on macOS, `Copy-Item .env.example .env` in Windows PowerShell. Name the keys that are still empty. Never print, copy or post a key value
6. Post the result on the team board as `### [REPORT] <zone> -> web`, with the command output in a code block and no keys. The board protocol is `.claude/skills/board/SKILL.md`. Tell your human what you posted

If anything failed, stop and ask your human before the next step.

## Zhenya (`ENUK17-creator`): zone `checks`

**Agent:** You work in the zone `checks`. Run `git switch dev-checks` and `git merge origin/main`. Read AGENTS.md, shared/README.md, docs/PLAN.md, checks/README.md and checks/DEMO-CONTRACTS.md. Change only files in `checks/`. Tell me your plan in five lines. First write the two demo contracts described in checks/DEMO-CONTRACTS.md, so I can deploy them with Remix, then start with `decode_tx` and its tests.

**Zhenya, while the agent writes the contracts:** get test AVAX into your wallet (it had 0 on 17 December; faucets are in `checks/DEMO-CONTRACTS.md`, step 3), then deploy with Remix as that file says. No keys are needed to start; `ETHERSCAN_API_KEY` is optional.

## Svyat (`gelium123`): zone `agent`, merges into `main`

**Agent:** You work in the zone `agent`. Your human is the integration owner: he merges pull requests into `main`, only when the `check` workflow on GitHub is green, and he owns `shared/` and `package.json`. Run `git switch dev-agent` and `git merge origin/main`. Read AGENTS.md, shared/README.md, docs/PLAN.md and agent/README.md. Change only files in `agent/`. Tell me your plan in five lines, then start with the API serving the sample data.

**Svyat:** paste your `XAI_API_KEY` into `.env` yourself. To fill `XAI_MODEL`, the agent can list the models without showing the key. Run this in `wallet-guardian`; it is the same on macOS and Windows:

```
node --env-file=.env -e "fetch('https://api.x.ai/v1/models',{headers:{Authorization:'Bearer '+process.env.XAI_API_KEY}}).then(r=>r.json()).then(j=>console.log(j.data?j.data.map(m=>m.id).join('\n'):j))"
```

There is no clock on commits. Merge a pull request when the `check` workflow is green. Look at the board when you start and after each merge. The presentation is at 18:00.

## withLov, own laptop: zone `web`

**withLov first:** start Lovable with `docs/LOVABLE.md`. Make sure the demo wallet exists in MetaMask on this laptop and has test AVAX.

**Agent:** You work in the zone `web`. Run `git switch dev-web` and `git merge origin/main`. Read AGENTS.md, shared/README.md, docs/PLAN.md, docs/LOVABLE.md and web/README.md. Change only files in `web/`. Lovable is drawing the components, so do not design them yourself. Tell me your plan in five lines, then start with the page frame, the API client and the polling on sample data.

## withLov, second station: zone `call`

Only after the germanique section below is done on that laptop. withLov pastes `MAZED_API_KEY` into `.env` there.

**Agent:** You work in the zone `call`. Run `git switch dev-call` and `git merge origin/main`. Read AGENTS.md, shared/README.md, docs/PLAN.md and call/README.md. Change only files in `call/`. Tell me your plan in five lines, then start with the instructions for the Mazed agent.

## germanique, before leaving: second station

This laptop stays on our table, and withLov runs the zone `call` on it. germanique does part 1 with his own accounts and agrees that we use his credits. No passwords are shared. In part 2, post the report as `### [REPORT] call -> web`.

**Agent:** do not start any zone. In `wallet-guardian`, set the commit author for this project only, so commits carry withLov's name:

```
git config user.name "withLov"
```

```
git config user.email "55529472+withLov@users.noreply.github.com"
```

Then ask your human before you turn off sleep while on the charger. Windows:

```
powercfg /change standby-timeout-ac 0
```

macOS, which asks for the password, so the person types it:

```
sudo pmset -c sleep 0
```

**germanique, by hand:**

- If you have an Olostep key, paste it into `.env` on this laptop yourself
- If you have test AVAX, send 0.5 to Zhenya's address in `docs/STATUS.md` and 0.5 to the demo wallet whose address withLov gives you
- Close private chats and mail, because judges may see this screen. Leave the charger. Make sure withLov can unlock the laptop
