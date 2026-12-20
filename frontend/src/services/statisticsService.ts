import type { StatisticsResponse } from "@/types/statistics";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:5000";

export async function getDashboardStatistics(
  signal?: AbortSignal,
): Promise<StatisticsResponse> {
  const response = await fetch(`${API_BASE_URL}/statistics`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch dashboard statistics: HTTP ${response.status}`,
    );
  }

  const result: StatisticsResponse = await response.json();

  if (!result.success) {
    throw new Error(result.message ?? "Failed to retrieve statistics.");
  }

  return result;
}
