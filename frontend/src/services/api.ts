const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL;

export interface DocumentInfo {
  id: string;
  filename: string;
  category: string;
  extension: string;
  size: number;
}

export interface CategoryInfo {
  id: string;
  name: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  total?: number;
  category?: string;
  message?: string;
}

export async function fetchCategories(): Promise<ApiResponse<CategoryInfo[]>> {
  const endpoint = `${API_BASE_URL}/categories`;

  const response = await fetch(endpoint);
  const result: ApiResponse<CategoryInfo[]> = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message ?? `HTTP ${response.status}: ${endpoint}`
    );
  }

  if (!result.success) {
    throw new Error(result.message ?? "Gagal mengambil kategori.");
  }

  return result;
}

export async function fetchCategoryDocuments(
  categoryId: string
): Promise<ApiResponse<DocumentInfo[]>> {
  const endpoint = `${API_BASE_URL}/categories/${encodeURIComponent(categoryId)}/documents`;

  const response = await fetch(endpoint);
  const result: ApiResponse<DocumentInfo[]> = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message ?? `HTTP ${response.status}: ${endpoint}`
    );
  }

  if (!result.success) {
    throw new Error(result.message ?? "Gagal mengambil dokumen.");
  }

  return result;
}
