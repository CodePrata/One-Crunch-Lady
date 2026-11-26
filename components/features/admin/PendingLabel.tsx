import type { ReactNode } from "react";

interface PendingLabelProps {
  pending: boolean;
  /** What the button normally says. */
  idle: ReactNode;
  /** What it says while its action runs, e.g. "Saving…". */
  busy: string;
}

/**
 * Button content that swaps to a spinner plus `busy` text while the
 * button's action is running. Put `aria-busy` on the button itself.
 * With reduced motion the spinner stays still, and the text change
 * alone shows that something is happening.
 */
export default function PendingLabel({ pending, idle, busy }: PendingLabelProps) {
  if (!pending) {
    return <>{idle}</>;
  }

  return (
    <span className="inline-flex items-center justify-center gap-2">
      <Spinner />
      {busy}
    </span>
  );
}

export function Spinner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 motion-safe:animate-spin"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
