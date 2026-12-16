# Shared data format

`types.ts` is the contract and `fixtures.ts` has sample data. Frozen at 12:30 on hackathon day; after that only the integration owner changes it, on `dev-shared`.

## How data flows

```
web page --TxRequest--> agent server --RunCheck--> checks
   ^                        |
   +------Investigation-----+-----Investigation-----> call (Mazed)
```

The web page sends the transaction itself. Nobody reads addresses from the shared screen, because MetaMask shortens them and a misread character would point at another contract.

## HTTP API, served by `agent/` on port 8787

| Request | Returns | Used by |
|---|---|---|
| `POST /api/investigations` with a `TxRequest` | `Investigation`, status `running` | web |
| `GET /api/investigations/:id` | `Investigation`. Poll every 500 ms until status is not `running` | web |
| `GET /api/investigations/latest` | The newest `Investigation`, or 404 | call |
| `POST /api/ask` with `{ "question": string }` | `{ "answer": string }` about the newest investigation | call |
| `GET /api/approvals?chainId=43113&owner=0x...` | `TokenApproval[]` | web, call |

Errors return a 4xx or 5xx status and `{ "error": string }`.

## Rules

- `verdict` is `null` until status is `done`.
- Any check with `redFlag: true` means the verdict is `danger` and the next step is `reject`.
- `unknown` is never shown as safe and never sets a red flag.
