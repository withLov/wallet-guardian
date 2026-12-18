// What a transaction allows. No network: only the call data.
import { decodeFunctionData, maxUint256, type Hex } from "viem";
import type { CheckResult, TxRequest } from "../shared/types.ts";

/** Calls this check understands. Selectors come from these signatures. */
export const callAbi = [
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
  {
    type: "function",
    name: "increaseAllowance",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "addedValue", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "setApprovalForAll",
    stateMutability: "nonpayable",
    inputs: [
      { name: "operator", type: "address" },
      { name: "approved", type: "bool" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "transferFrom",
    stateMutability: "nonpayable",
    inputs: [
      { name: "from", type: "address" },
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

const SOURCE = "Transaction data";

/** OpenZeppelin treats exactly 2^256-1 as an infinite allowance. */
function isUnlimited(amount: bigint): boolean {
  return amount === maxUint256;
}

function fact(level: CheckResult["level"], title: string, detail: string, redFlag: boolean): CheckResult {
  return { id: "decode_tx", level, title, detail, source: SOURCE, redFlag };
}

function unreadable(detail: string): CheckResult {
  return fact("unknown", "Cannot read this transaction", detail, false);
}

function nativeValue(value: string): bigint {
  try {
    return BigInt(value);
  } catch {
    return 0n;
  }
}

function readApprove(amount: bigint): CheckResult {
  if (amount === 0n) {
    return fact(
      "safe",
      "This removes a token approval",
      "The allowance becomes zero. The contract can no longer take this token.",
      false,
    );
  }
  if (isUnlimited(amount)) {
    return fact(
      "danger",
      "Full access to all of this token",
      "This is an unlimited approval. The contract could take every token you hold now or receive later.",
      true,
    );
  }
  return fact(
    "safe",
    "Limited token approval",
    `The approval is capped at ${amount.toString()} raw token units. It does not grant access to the whole balance.`,
    false,
  );
}

function readIncrease(added: bigint): CheckResult {
  if (isUnlimited(added)) {
    return fact(
      "danger",
      "Full access to all of this token",
      "This raises an allowance by the largest possible amount. The contract could take every token you hold now or receive later.",
      true,
    );
  }
  if (added === 0n) {
    return fact("safe", "This does not raise the allowance", "The added amount is zero, so the approval does not grow.", false);
  }
  return fact(
    "caution",
    "This raises a token approval",
    `This adds ${added.toString()} raw token units to an existing allowance. The new total is not in the transaction, so this check cannot call it safe.`,
    false,
  );
}

function readOperator(approved: boolean): CheckResult {
  if (approved) {
    return fact(
      "danger",
      "Full access to this whole collection",
      "This lets the contract move every token in the collection, including ones you receive later.",
      true,
    );
  }
  return fact(
    "safe",
    "This removes collection access",
    "The contract can no longer move this collection.",
    false,
  );
}

/** Reads an approval or a transfer out of the transaction. Never throws. */
export function decodeTx(tx: TxRequest): CheckResult {
  const data: Hex = tx.data;
  if (data === "0x" || data === "0x0") {
    if (nativeValue(tx.value) > 0n) {
      return fact(
        "safe",
        "This sends the chain's coin",
        "The transaction transfers native coins and does not grant a contract access to your tokens.",
        false,
      );
    }
    return unreadable("The transaction has no call data, so this check says nothing about safety.");
  }

  try {
    const decoded = decodeFunctionData({ abi: callAbi, data });
    switch (decoded.functionName) {
      case "approve":
        return readApprove(decoded.args[1]);
      case "increaseAllowance":
        return readIncrease(decoded.args[1]);
      case "setApprovalForAll":
        return readOperator(decoded.args[1]);
      case "transfer":
      case "transferFrom":
        return fact(
          "safe",
          "This sends tokens",
          "The transaction moves tokens. It does not let a contract take more later.",
          false,
        );
      default:
        return unreadable("The call is not a known approval or transfer, so this check says nothing about safety.");
    }
  } catch {
    return unreadable("The call is not a known approval or transfer, so this check says nothing about safety.");
  }
}
