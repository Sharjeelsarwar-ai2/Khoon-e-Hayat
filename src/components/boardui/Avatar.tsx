import type { HTMLAttributes } from "react";

/**
 * Initials avatar — adapted from BoardUI's `avatar` component (image
 * or initials on a tinted disc, in several sizes). Only the initials
 * form is needed here; the tint follows our palette.
 */
export type AvatarSize = "sm" | "md" | "lg";
export type AvatarTint = "blood" | "neutral" | "ok";

const AVATAR_SIZES: Record<AvatarSize, string> = {
  sm: "size-6 text-[11px]",
  md: "size-9 text-sm",
  lg: "size-20 text-2xl",
};

const AVATAR_TINTS: Record<AvatarTint, string> = {
  blood: "bg-blood text-white",
  neutral: "bg-ink/10 text-muted",
  ok: "bg-ok text-white",
};

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  size?: AvatarSize;
  tint?: AvatarTint;
  initials: string;
}

export default function Avatar({ size = "md", tint = "blood", initials, className = "", ...props }: AvatarProps) {
  return (
    <span
      className={`inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full text-center font-bold ${AVATAR_SIZES[size]} ${AVATAR_TINTS[tint]} ${className}`}
      {...props}
    >
      {initials}
    </span>
  );
}
