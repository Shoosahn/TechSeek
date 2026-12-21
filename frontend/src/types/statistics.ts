export interface DashboardStatistics {
  total_documents: number;
  total_categories: number;
}

export interface StatisticsResponse {
  success: boolean;
  data: DashboardStatistics;
  message?: string;
}
