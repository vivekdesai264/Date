"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_V2_APP_STATE,
  readV2State,
  writeV2State,
  type V2AppState,
} from "@/lib/v2/v2AppState";

export function useV2State() {
  const [state, setState] = useState<V2AppState>(DEFAULT_V2_APP_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readV2State());
    setHydrated(true);
  }, []);

  const updateState = useCallback(
    (updater: (prev: V2AppState) => V2AppState) => {
      setState((prev) => {
        const next = updater(prev);
        writeV2State(next);
        return next;
      });
    },
    []
  );

  return { state, hydrated, updateState };
}
