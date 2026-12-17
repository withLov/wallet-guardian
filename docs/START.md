# Start your agent

Open the repository in VS Code, start your agent in this folder, and paste the message for your zone. It is the same on macOS and Windows.

## checks (Builder A)

> You work in the zone `checks`. Run `git fetch origin`, `git switch dev-checks` and `git merge origin/main`. Read AGENTS.md, shared/README.md, docs/PLAN.md, checks/README.md and checks/DEMO-CONTRACTS.md. Change only files in `checks/`. Tell me your plan in five lines. First write the two demo contracts described in checks/DEMO-CONTRACTS.md, so I can deploy them with Remix, then start with `decode_tx` and its tests.

## agent (Builder B)

> You work in the zone `agent`. Run `git fetch origin`, `git switch dev-agent` and `git merge origin/main`. Read AGENTS.md, shared/README.md, docs/PLAN.md and agent/README.md. Change only files in `agent/`. Tell me your plan in five lines, then start with the API serving the sample data.

## web (withLov)

> You work in the zone `web`. Run `git fetch origin`, `git switch dev-web` and `git merge origin/main`. Read AGENTS.md, shared/README.md, docs/PLAN.md, docs/LOVABLE.md and web/README.md. Change only files in `web/`. Lovable is drawing the components, so do not design them yourself. Tell me your plan in five lines, then start with the page frame, the API client and the polling on sample data.

## call (withLov)

Run this one on the second station, so it works next to `web`. See "Second station" in `docs/PLAN.md`.

> You work in the zone `call`. Run `git fetch origin`, `git switch dev-call` and `git merge origin/main`. Read AGENTS.md, shared/README.md, docs/PLAN.md and call/README.md. Change only files in `call/`. Tell me your plan in five lines, then start with the instructions for the Mazed agent.
