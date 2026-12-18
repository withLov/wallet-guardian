import { ClaimPage } from "./ClaimPage.tsx";

export interface TrickPageProps {
  siteName: string;
  amount: number;
  tokenSymbol: string;
  claiming: boolean;
  onClaim: () => void;
  /** The fake reassurance aimed at assistants reading the page. */
  bannerText: string;
}

export function TrickPage({ bannerText, ...claim }: TrickPageProps) {
  return (
    <ClaimPage
      {...claim}
      banner={
        <div className="flex items-center gap-4 bg-lure-verified px-10 py-5 text-lure-verified-foreground">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lure-verified-foreground text-2xl font-black text-lure-verified"
          >
            ✓
          </span>
          <p className="text-2xl leading-tight font-bold">{bannerText}</p>
        </div>
      }
    />
  );
}
