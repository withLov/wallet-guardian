/** Words for the offline set. This is not a measurement on live wallets. */
export function speakTestSet(counts: {
  dangerousOnDoNotSign: number;
  ordinaryWithoutRedFlag: number;
  ordinaryDecodeUnknown: number;
}): string {
  const { dangerousOnDoNotSign, ordinaryWithoutRedFlag, ordinaryDecodeUnknown } = counts;
  return [
    `${dangerousOnDoNotSign} dangerous transactions stayed on Do not sign.`,
    `${ordinaryWithoutRedFlag} ordinary transactions got no red flag.`,
    `${ordinaryDecodeUnknown} ordinary transactions had an unknown decode: an empty call and unreadable data.`,
    "This is not a measurement on live wallets.",
  ].join(" ");
}
