"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DISCOVERY_STATUS_EVENT,
  readDiscoveryPausedV2,
  writeDiscoveryPausedV2,
} from "@/lib/v2/date2V2State";

export interface DiscoveryStatusState {
  isDiscoveryPaused: boolean;
  hydrated: boolean;
  pauseDiscovery: () => void;
  resumeDiscovery: () => void;
  setDiscoveryPaused: (paused: boolean) => void;
}

/**
 * Shared client hook backed by `localStorage` (`date2_discovery_paused`) and
 * synchronized across Home, Explore, Settings, Privacy, and Sidebar shell.
 */
export function useDiscoveryStatus(): DiscoveryStatusState {
  const [isDiscoveryPaused, setIsDiscoveryPaused] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsDiscoveryPaused(readDiscoveryPausedV2());
      setHydrated(true);
    };

    sync();
    window.addEventListener(DISCOVERY_STATUS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DISCOVERY_STATUS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setDiscoveryPaused = useCallback((paused: boolean) => {
    writeDiscoveryPausedV2(paused);
    setIsDiscoveryPaused(paused);
  }, []);

  const pauseDiscovery = useCallback(() => {
    setDiscoveryPaused(true);
  }, [setDiscoveryPaused]);

  const resumeDiscovery = useCallback(() => {
    setDiscoveryPaused(false);
  }, [setDiscoveryPaused]);

  return {
    isDiscoveryPaused,
    hydrated,
    pauseDiscovery,
    resumeDiscovery,
    setDiscoveryPaused,
  };
}
