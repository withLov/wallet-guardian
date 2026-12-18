import type { CheckLevel } from "../../shared/types.ts";
import { levelStyles } from "./levels.ts";

export interface LevelBadgeProps {
  level: CheckLevel;
}

/** Round glyph for a level. Shape and fill differ per level, not only colour. */
export function LevelBadge({ level }: LevelBadgeProps) {
  const style = levelStyles[level];
  return (
    <span
      aria-hidden="true"
      className={`flex size-14 shrink-0 items-center justify-center rounded-full text-3xl font-black ${style.badge}`}
    >
      {style.glyph}
    </span>
  );
}
