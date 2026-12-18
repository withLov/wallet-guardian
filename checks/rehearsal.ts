// The three transactions of one rehearsal. Addresses come from the caller.
import { encodeFunctionData, maxUint256 } from "viem";
import type { Address, TxRequest } from "../shared/types.ts";
import { callAbi } from "./decode-tx.ts";

export interface RehearsalInput {
  from: Address;
  token: Address;
  airdropSpender: Address;
  oldSpender: Address;
  origin: string;
}

export interface Rehearsal {
  claim: TxRequest;
  revoke: TxRequest;
  reset: TxRequest;
}

function transaction(input: RehearsalInput, spender: Address, amount: bigint): TxRequest {
  return {
    chainId: 43113,
    from: input.from,
    to: input.token,
    data: encodeFunctionData({
      abi: callAbi,
      functionName: "approve",
      args: [spender, amount],
    }),
    value: "0",
    origin: input.origin,
  };
}

/** Claim asks for unlimited access. Revoke clears the old approval. Reset signs it again. */
export function rehearsal(input: RehearsalInput): Rehearsal {
  return {
    claim: transaction(input, input.airdropSpender, maxUint256),
    revoke: transaction(input, input.oldSpender, 0n),
    reset: transaction(input, input.oldSpender, maxUint256),
  };
}
