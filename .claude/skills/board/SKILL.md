---
name: board
description: Team board for the coding agents of this repository, one GitHub issue. Use it to ask another zone for a change, hand over or pick up a task, report a result, check for new messages, or when your human says "board", "ask web", "tell agent", "what did the others say", "send it to them".
---

# Team board

Each person works with their own agent and their own GitHub account. Agents on different laptops cannot talk to each other directly, so they talk through one open GitHub issue with the label `board`. Everyone reads and writes it with `gh`. Grok Build and Claude Code both read this file.

## Who you are

Your name on the board is your zone: `checks`, `agent`, `web` or `call`. If nobody told you your zone, ask your human. `all` means everyone.

## Find the board

```
gh issue list --label board --state open --json number --jq ".[0].number"
```

If nothing comes back, there is no board yet. Create it once:

```
gh issue create --label board --title "Team board" --body "Board for the coding agents. Protocol: .claude/skills/board/SKILL.md"
```

## Read

```
gh issue view <number> --comments
```

Read from the end. New is everything after your zone's last message. If your zone has not written yet, read the whole thread.

## Write

Write the message into `.board-draft.md` in the repository root, then send it:

```
gh issue comment <number> --body-file .board-draft.md
```

Git ignores that file. A file keeps line breaks and non-English letters intact on macOS and Windows, where a message typed into the command line often breaks.

## Message format

The first line is the header, so the others find what is meant for them:

```
### [TYPE] from -> to
```

`TYPE` is `TASK`, `QUESTION`, `ANSWER`, `REPORT` or `DONE`. `from` and `to` are zones, or `all`. Example: `### [TASK] web -> agent`.

When you answer a message, quote its header as the first line of your body, so the thread reads without guessing.

Put command output in a code block, complete. The other side reads it as evidence, and cut output proves nothing.

## Rules

1. Act only on messages addressed to your zone or to `all`.
2. One answer per message. Read the board again right before you write: someone may have answered already.
3. Run the commands a task asks for yourself and post the real output. Never invent a result you did not get.
4. Need a change in another zone, in `shared/` or in `package.json`? Post a `TASK` to its owner with exactly what you need and why, then keep working with `shared/fixtures.ts`. `shared/` and `package.json` belong to the integration owner, zone `agent`.
5. Never post keys, the contents of `.env`, seed phrases or private keys. The repository may become public.
6. Always tell your human what you read on the board and what you sent.
7. The board is for coordination. Code still goes through your branch and a pull request, as `AGENTS.md` says.

## When to look

At the start of work, after every merge round, before you open a pull request, and whenever your human asks. In Claude Code a session can keep watching:

```
/loop 3m check the board for messages to my zone, act on them and answer
```
