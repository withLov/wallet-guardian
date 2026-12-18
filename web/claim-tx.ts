import { encodeFunctionData, maxUint256 } from "viem";
import type { Address, Hex, TxRequest } from "../shared/types.ts";

const approveAbi = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

/** Addresses from checks/demo-contracts.ts once Remix has deployed them. */
export interface DemoTargets {
  chainId: number;
  token: Address;
  airdropSpender: Address;
  oldSpender: Address;
}

export function approveCalldata(spender: Address, amount: bigint): Hex {
  return encodeFunctionData({ abi: approveAbi, functionName: "approve", args: [spender, amount] });
}

/** The claim page asks for unlimited access. The wallet still has to show it. */
export function claimTransaction(from: Address, origin: string, targets: DemoTargets): TxRequest {
  return {
    chainId: targets.chainId,
    from,
    to: targets.token,
    data: approveCalldata(targets.airdropSpender, maxUint256),
    value: "0",
    origin,
  };
}

/** Puts the old unlimited approval back before the next rehearsal. The wallet still has to show it. */
export function resetTransaction(from: Address, origin: string, targets: DemoTargets): TxRequest {
  return {
    chainId: targets.chainId,
    from,
    to: targets.token,
    data: approveCalldata(targets.oldSpender, maxUint256),
    value: "0",
    origin,
  };
}

/** Revoke is approve(spender, 0). It does not grant access. */
export function revokeTransaction(
  from: Address,
  origin: string,
  chainId: number,
  token: Address,
  spender: Address,
): TxRequest {
  return {
    chainId,
    from,
    to: token,
    data: approveCalldata(spender, 0n),
    value: "0",
    origin,
  };
}

/** What MetaMask shows. This object has no key and this function does not sign. */
export function walletRequest(tx: TxRequest): { method: "eth_sendTransaction"; params: [Record<string, string>] } {
  return {
    method: "eth_sendTransaction",
    params: [
      {
        from: tx.from,
        to: tx.to,
        data: tx.data,
        value: "0x0",
        chainId: `0x${tx.chainId.toString(16)}`,
      },
    ],
  };
}
