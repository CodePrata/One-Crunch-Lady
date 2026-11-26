"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Pending state for an admin panel's actions. `run(key, task)` marks
 * `key` as pending while `task` runs, so the clicked button can show a
 * spinner and every action button in the panel can be disabled.
 *
 * A second `run` while one is in flight is ignored. That check uses a
 * ref, so a fast double click is caught before React re-renders the
 * disabled buttons. The key is always cleared in `finally`, so a thrown
 * or network error can't leave the panel stuck.
 */
export function useAdminPending() {
  const pendingRef = useRef<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const run = useCallback(async (key: string, task: () => Promise<void>) => {
    if (pendingRef.current !== null) {
      return;
    }
    pendingRef.current = key;
    setPendingKey(key);
    try {
      await task();
    } finally {
      pendingRef.current = null;
      setPendingKey(null);
    }
  }, []);

  const isPendingFor = useCallback((key: string) => pendingKey === key, [pendingKey]);

  return { pendingKey, isPending: pendingKey !== null, isPendingFor, run };
}
