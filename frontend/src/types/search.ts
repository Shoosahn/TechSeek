import type { DocumentExtension } from "@/components/ExtensionFilter";

export interface SearchParams {
  query: string;
  extension: DocumentExtension;
}
