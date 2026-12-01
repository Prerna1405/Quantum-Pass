"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchQuantumStatus } from "@/lib/api";
import type { QuantumStatusResponse } from "@/types/api";

export function useQuantumStatus() {
  const [status, setStatus] = useState<QuantumStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchQuantumStatus();
      setStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backend API unreachable");
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { status, loading, error, refresh };
}
