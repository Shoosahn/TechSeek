import type { DocumentExtension } from "@/components/ExtensionFilter";

export interface SearchParams {
  query: string;
  extension: DocumentExtension;
}

export interface SearchResult {
  id: string;
  filename: string;
  category: string;
  extension: string;
  size: number;
  word_count: number;
  character_count: number;
  score: number;
  query_terms: string[];
  term_frequencies: Record<string, number>;
  source: "corpus" | "upload";
  snippet: string;
  matched_terms: string[];
  term_explanation: Record<
    string,
    {
      idf: number;
      document_frequency: number;
      term_frequency: number;
      document_length: number;
      contribution: number;
    }
  >;
}

export interface SearchResponse {
  success: boolean;
  query: string;
  total: number;
  data: SearchResult[];
  message?: string;
}
