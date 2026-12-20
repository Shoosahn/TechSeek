export interface DashboardStatistics {
  total_documents: number;
  total_indexed_documents: number;
  total_search_queries: number;
}

export interface StatisticsResponse {
  success: boolean;
  data: DashboardStatistics;
  message?: string;
}
