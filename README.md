# Wallet Guardian

An AI agent you call right before you sign a crypto transaction. It investigates the transaction, tells you in plain words what you would lose, and talks you to a safe exit. It never holds your keys and never signs for you: the decision is always yours.

Built for people who already have a crypto wallet but do not understand what they are asked to sign.

## Start

You need Node.js 22.12 or newer and access to this repository. The commands are the same on macOS and Windows.

```
gh repo clone withLov/wallet-guardian
cd wallet-guardian
npm install
npm run check
```

Then create your `.env` file:

- macOS: `cp .env.example .env`
- Windows PowerShell: `Copy-Item .env.example .env`

## Layout

| Folder | What lives there | Branch |
|---|---|---|
| `checks/` | Facts about a transaction: decoding, contract age, reputation, approvals | `dev-checks` |
| `agent/` | The Grok agent, the rules that set red flags, the HTTP API | `dev-agent` |
| `web/` | Demo airdrop page, MetaMask, live investigation screen | `dev-web` |
| `call/` | Mazed voice and video call, test set, demo script | `dev-call` |
| `shared/` | Data format and sample data used by every folder | `dev-shared` |

- [docs/STATUS.md](docs/STATUS.md): where we are, decisions and open items. Start here
- [AGENTS.md](AGENTS.md): rules for every coding agent and person, and what the Git hooks check
- [Team board](.claude/skills/board/SKILL.md): how agents on different laptops talk to each other
- [docs/PLAN.md](docs/PLAN.md): roles, queue, timeline and demo
- [docs/START.md](docs/START.md): first message for each agent
- [docs/LOVABLE.md](docs/LOVABLE.md): what Lovable draws and how its code gets here
- [shared/README.md](shared/README.md): data format and HTTP API

## Commands

| Command | What it does |
|---|---|
| `npm run check` | Type check and tests. Git hooks run it before every commit, and GitHub runs it on every pull request |
| `npm run dev` | Agent server on port 8787 and web page on port 5173 (works once `agent/server.ts` and `web/index.html` exist) |
