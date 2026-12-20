import { useEffect, useState } from "react";
import { getDashboardStatistics } from "@/services/statisticsService";
import type { DashboardStatistics } from "@/types/statistics";

interface DashboardStatisticsState {
  statistics: DashboardStatistics | null;
  isLoading: boolean;
  error: string | null;
}

export function useDashboardStatistics(): DashboardStatisticsState {
  const [statistics, setStatistics] =
    useState<DashboardStatistics | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchStatistics(): Promise<void> {
      try {
        const result = await getDashboardStatistics(controller.signal);
        setStatistics(result.data);
      } catch (error: unknown) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchStatistics();

    return () => controller.abort();
  }, []);

  return {
    statistics,
    isLoading,
    error,
  };
}
