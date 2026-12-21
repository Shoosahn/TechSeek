import type { SearchResponse } from "@/types/search";

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:5000/api";

export interface DocumentCategory {
  id: string;
  name: string;
  folder?: string;
}

interface CategoriesResponse {
  success: boolean;
  data: DocumentCategory[];
  message?: string;
}

export async function fetchDocumentCategories(
  signal?: AbortSignal,
): Promise<DocumentCategory[]> {
  const endpoint = `${API_BASE_URL}/corpus/categories`;
  const response = await fetch(endpoint, { signal });
  const result: CategoriesResponse = await response.json();

  if (!response.ok) {
    throw new Error(result.message ?? `HTTP ${response.status}: ${endpoint}`);
  }
  if (!result.success) {
    throw new Error(result.message ?? "Gagal mengambil kategori dokumen.");
  }
  return result.data;
}

export async function searchCorpus(
  query: string,
  limit = 100,
  extension = "",
  signal?: AbortSignal,
  source = "",
): Promise<SearchResponse> {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
  });
  if (extension) {
    params.set("extension", extension);
  }
  if (source) {
    params.set("source", source);
  }
  const endpoint = `${API_BASE_URL}/corpus/search?${params.toString()}`;
  const response = await fetch(endpoint, { signal });
  const result: SearchResponse = await response.json();

  if (!response.ok) {
    throw new Error(result.message ?? `HTTP ${response.status}: ${endpoint}`);
  }

  if (!result.success) {
    throw new Error(result.message ?? "Pencarian dokumen gagal.");
  }

  return result;
}

export interface CorpusDocumentDetail {
  id: string;
  filename: string;
  category: string;
  extension: string;
  size: number;
  word_count: number;
  character_count: number;
  source: "corpus" | "upload";
  text: string;
  metadata: Record<string, unknown>;
}

export interface CorpusDocumentAnalysis {
  id: string;
  filename: string;
  category: string;
  stemmed_tokens: string[];
  word_frequency: Record<string, number>;
}

interface DetailResponse {
  success: boolean;
  data: CorpusDocumentDetail;
  message?: string;
}

interface AnalysisResponse {
  success: boolean;
  data: CorpusDocumentAnalysis;
  message?: string;
}

export async function fetchCorpusDocument(
  documentId: string,
  signal?: AbortSignal,
): Promise<CorpusDocumentDetail> {
  const endpoint =
    `${API_BASE_URL}/corpus/documents/`
    + documentId.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(endpoint, { signal });
  const result: DetailResponse = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message ?? `HTTP ${response.status}: ${endpoint}`);
  }
  return result.data;
}

export async function fetchCorpusDocumentAnalysis(
  documentId: string,
  signal?: AbortSignal,
): Promise<CorpusDocumentAnalysis> {
  const endpoint =
    `${API_BASE_URL}/corpus/documents/`
    + documentId.split("/").map(encodeURIComponent).join("/")
    + "/analysis";
  const response = await fetch(endpoint, { signal });
  const result: AnalysisResponse = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message ?? `HTTP ${response.status}: ${endpoint}`);
  }
  return result.data;
}
