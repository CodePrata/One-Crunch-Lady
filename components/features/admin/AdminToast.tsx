"use client";

import { useEffect } from "react";
import type { AdminFeedback } from "@/types/admin";

export interface AdminToastMessage extends AdminFeedback {
  /** Increments per message, so a repeated message restarts the timer and is announced again. */
  id: number;
}

interface AdminToastProps {
  feedback: AdminToastMessage | null;
  onDismiss: () => void;
}

const SUCCESS_TIMEOUT_MS = 5000;

/**
 * The admin dashboard's success/error message. It's fixed to the
 * viewport, so it's visible however far down a long list the admin
 * has scrolled. Success messages clear themselves after 5s. Errors stay
 * until dismissed, so they can't be missed.
 *
 * Contrast: brown-dark on yellow (success) and flour-white on power-red
 * (error) both pass WCAG AA.
 */
export default function AdminToast({ feedback, onDismiss }: AdminToastProps) {
  const id = feedback?.id;
  const tone = feedback?.tone;

  useEffect(() => {
    if (tone !== "success") {
      return;
    }
    const timer = window.setTimeout(onDismiss, SUCCESS_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [id, tone, onDismiss]);

  const isError = feedback?.tone === "error";

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 z-50 mb-[env(safe-area-inset-bottom)] tablet:left-auto tablet:right-6 tablet:w-full tablet:max-w-md"
    >
      {feedback ? (
        <div
          key={feedback.id}
          role={isError ? "alert" : "status"}
          className={`flex items-center gap-3 rounded-xl border-[3px] py-1 pl-4 pr-1 shadow-[4px_4px_0_0_#6B4F44] ${
            isError
              ? "border-cookie-brown-dark bg-power-red text-flour-white"
              : "border-cookie-brown bg-hero-yellow text-cookie-brown-dark"
          }`}
        >
          {isError ? <AlertIcon /> : <CheckIcon />}
          <p className="flex-1 py-2 text-sm font-semibold">{feedback.message}</p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss message"
            className="tap-target flex shrink-0 items-center justify-center rounded-md"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      ) : null}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" />
      <path
        d="M7.5 12.5l3 3 6-6.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" />
      <path d="M12 7v6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="12" cy="16.75" r="1.5" fill="currentColor" />
    </svg>
  );
}
