import { useEffect, useState } from "react";
import {
  fetchCategoryDocuments,
  type DocumentInfo
} from "@/services/api";

interface CategoryDocumentsProps {
  categoryId: string;
}

export default function CategoryDocuments({
  categoryId
}: CategoryDocumentsProps) {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDocuments(): Promise<void> {
      try {
        setLoading(true);
        setError(null);

        const result = await fetchCategoryDocuments(categoryId);
        setDocuments(result.data);
      } catch (error: unknown) {
        setError(
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengambil dokumen."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDocuments();
  }, [categoryId]);

  if (loading) {
    return <p>Memuat dokumen...</p>;
  }

  if (error) {
    return <p>Error: {error}</p>;
  }

  if (documents.length === 0) {
    return <p>Belum ada dokumen dalam kategori ini.</p>;
  }

  return (
    <div>
      <h2>Daftar Dokumen ({documents.length})</h2>
      <ul>
        {documents.map((document) => (
          <li key={document.id}>
            {document.filename}
          </li>
        ))}
      </ul>
    </div>
  );
}
