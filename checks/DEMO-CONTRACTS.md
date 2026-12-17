# Demo contracts on Fuji, step by step

For Zhenya (`checks`) and the agent working with you. You do not need to know crypto: follow the steps in order. **Deadline 14:00**, because `web` needs the addresses for MetaMask and your checks need real contracts to test against. Start at 12:00: your agent writes the code while you click through Remix.

## Five words you need

- **Wallet:** an account in MetaMask. Its address (`0x...`) is public and safe to share. Its recovery phrase is secret: never type it anywhere, never share it, not even for a test wallet.
- **Test AVAX:** free play money on Fuji, the Avalanche test network. Every transaction costs a small amount of it.
- **Token:** a contract that keeps balances, like our test `USDT`.
- **Approval:** `approve(spender, amount)` on a token. It lets another contract, the spender, take up to `amount` of your tokens without asking again.
- **Unlimited approval:** an approval for the largest possible number. The spender can take every token you have, now and later. This is the danger the demo shows. **Revoking** is `approve(spender, 0)`.

## What you make

| Name | What it is | Role in the demo |
|---|---|---|
| `token` | Test token: name "Test USDT", symbol `USDT`, 6 decimals. 1,000 go to the demo wallet when it is created | "All your USDT" |
| `airdropSpender` | Small contract, deployed today, source code not published | The fake airdrop page asks for an unlimited approval to it. The user rejects |
| `oldSpender` | A second copy of the same contract | The demo wallet already gave it an unlimited approval. The Guardian finds it and the user revokes it (step 5 of the demo) |

Two wallets take part:

- **Your wallet**, in MetaMask on your laptop, deploys the contracts.
- **The demo wallet**, in MetaMask on the demo laptop (withLov's), holds the tokens and signs the old approval, the reject and the revoke.

Each wallet signs only on its own laptop. Both need test AVAX.

## Before 12:00

No code yet, only setup.

1. **MetaMask has a test wallet** with no real money in it.
2. **Add Fuji to MetaMask.** Network settings, add a network manually (the button names change between MetaMask versions):
   - Network name: `Avalanche Fuji C-Chain`
   - RPC URL: `https://api.avax-test.network/ext/bc/C/rpc`
   - Chain ID: `43113`
   - Currency symbol: `AVAX`

   Switch MetaMask to this network.
3. **Test AVAX: at least 0.5 in your wallet and 0.5 in the demo wallet.** germanique collects it before leaving.
   - Avalanche faucet: `https://build.avax.network/console/primary-network/faucet`. We have not checked its conditions; it may ask you to sign in.
   - QuickNode faucet: `https://faucet.quicknode.com/avalanche/fuji`. It needs a small mainnet balance in the wallet and pays once every 12 hours.
   - Once one wallet has test AVAX, send some to the other with MetaMask's Send button.
   - If nothing works, ask the organizers or another team on site. Test AVAX is worth nothing, so people share it.
4. **Copy the demo wallet's address** from MetaMask on the demo laptop. You need it for the token.

## 12:00: the agent writes the contracts

`docs/START.md` tells your agent to write them first. If it did not, paste this:

> Before `decode_tx`, write two small Solidity contracts in `checks/contracts/` for a demo on the Avalanche Fuji testnet. `DemoToken.sol`: an OpenZeppelin ERC-20, name "Test USDT", symbol "USDT", 6 decimals, the constructor takes `address holder` and mints 1,000 tokens to it. `Spender.sol`: an owner set in the constructor and one owner-only function `collect(address token, address from, uint256 amount)` that calls `transferFrom` to the owner. Use `pragma solidity ^0.8.24`. No tests and no deploy scripts: I deploy them with Remix by hand. Then go on with `decode_tx`.

`collect` is what makes the approval dangerous. It is never called in the demo.

## Deploy with Remix, about 20 minutes

Your agent works on `decode_tx` meanwhile.

1. Open `https://remix.ethereum.org` in the Chrome that has MetaMask. In MetaMask: your wallet, network Fuji.
2. In Remix's file explorer, create `DemoToken.sol` and paste the contents of `checks/contracts/DemoToken.sol`. Do the same for `Spender.sol`.
3. **Solidity compiler** tab: pick a compiler version 0.8.24 or newer. Under "Advanced configurations", set the EVM version to `cancun`. Compile each file; a green tick means it worked.
4. **Deploy & run transactions** tab: set Environment to "Injected Provider - MetaMask" (newer Remix versions may list it under "Browser extension"). MetaMask asks to connect: confirm. Remix now shows your address and the chain ID `43113`. Another number means MetaMask is on the wrong network.
5. **Deploy the token.** In the Contract list pick `DemoToken`. Paste the demo wallet's address into the `holder` field next to Deploy. Press Deploy and confirm in MetaMask. When the Remix console shows a green tick, copy the address from "Deployed Contracts" and write it down as `token`.
6. **Deploy the spender twice.** Pick `Spender`, press Deploy and confirm, then write the address down as `airdropSpender`. Press Deploy again and confirm; this address is `oldSpender`. Write each one down right away, so the two never get mixed up.
7. **Never press a "Verify" button.** Routescan must not know the spenders' source code, because "code is hidden" is one of the checks in the demo. Our repository is private, so having the code there is fine.

## The old approval, on the demo laptop, about 5 minutes

The demo wallet signs this, so it happens on the demo laptop. Whoever sits there clicks, and you guide them.

1. Open Remix, paste `DemoToken.sol` and compile it with the same settings as above.
2. MetaMask: the demo wallet, network Fuji. Remix: Environment "Injected Provider - MetaMask".
3. In the Contract list pick `DemoToken`, but **do not press Deploy**. Paste the `token` address into the field next to "At Address" and press it. The token appears under "Deployed Contracts".
4. Open it and find `approve`. Set `spender` to the `oldSpender` address and `value` to the largest possible number:

   ```
   115792089237316195423570985008687907853269984665640564039457584007913129639935
   ```

   Press transact and confirm in MetaMask. If MetaMask warns about the approval, that is expected: it is our own test.
5. Check the result with the blue buttons, which cost nothing:
   - `allowance` with owner = demo wallet and spender = `oldSpender` shows the big number
   - `balanceOf` with the demo wallet shows `1000000000`, which is 1,000 USDT with 6 decimals

## Check that the data sources see it

Open these addresses in a browser and replace `0x...`. Routescan answers with a delay of a minute or two, and it reports errors as normal pages, so read the `status` and `message` fields.

- **Creation, for all three contracts.** The `result` has a `txHash`. This is what `contract_age` reads.
  `https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api?module=contract&action=getcontractcreation&contractaddresses=0x...`
- **Hidden code, for both spenders.** `status` is `"0"` and the result says the source code is not verified. If it returns an ABI instead, tell withLov.
  `https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api?module=contract&action=getabi&address=0x...`
- **The old approval.** The result has an entry whose `address` is the token. Put the demo wallet's address after the 24 zeros, without its `0x` and in lower case.
  `https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api?module=logs&action=getLogs&fromBlock=0&toBlock=latest&topic0=0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925&topic1=0x000000000000000000000000<demo wallet>&topic0_1_opr=and&page=1&offset=100`

## Hand over the addresses

1. Your agent writes `checks/demo-contracts.ts`. It exports one object, `demoContracts`, with `chainId` 43113 and the addresses `token`, `airdropSpender`, `oldSpender` and `demoWallet`, typed with `Address` from `shared/types.ts`. These addresses are public; there is no secret in this file.
2. Commit on `dev-checks`, push, and open a pull request.
3. Post on the team board, `### [DONE] checks -> all`, with the four addresses, so `web` and `agent` can use them.

## Before every rehearsal and before the demo

A rehearsal changes the chain: the revoke removes the old approval. So check both of these on the demo laptop in Remix before each run (At Address as above):

1. `allowance(demo wallet, oldSpender)` must show the big number. If it shows `0`, sign `approve(oldSpender, <big number>)` again.
2. `allowance(demo wallet, airdropSpender)` must show `0`. If someone signed the claim by mistake, sign `approve(airdropSpender, 0)`.

Each fix is one MetaMask confirmation. Keep at least 0.2 test AVAX in the demo wallet for this.

## If something goes wrong

| Problem | What to do |
|---|---|
| Remix shows a chain ID other than 43113 | Switch MetaMask to Fuji; Remix follows |
| "Insufficient funds" | The wallet has no test AVAX: use a faucet, or send some from the other wallet |
| The deploy fails and the error mentions an opcode | Set the EVM version to `shanghai`, compile again and deploy again |
| "At Address" shows the wrong buttons | The wrong contract is picked in the Contract list |
| Not sure which spender is which | Do not guess. Deploy a new copy of `Spender`; it costs almost nothing |
| A check shows the right data in the browser but not in code | Compare the URL character by character, including lower case in `topic1` |
