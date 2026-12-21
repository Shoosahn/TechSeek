import { useRef, useState } from "react";
import { Search, FileText, Database } from "lucide-react";
import TechText from "@/components/TechText";
import ThemeToggle from "@/components/ThemeToggle";
import StatCard from "@/components/StatCard";
import SearchBar from "@/components/SearchBar";
import FileUpload from "@/components/FileUpload";
import { useDashboardStatistics } from "@/hooks/useDashboardStatistics";
import {
  fetchCorpusDocument,
  fetchCorpusDocumentAnalysis,
  searchCorpus,
  type CorpusDocumentAnalysis,
  type CorpusDocumentDetail,
} from "@/services/api";
import type { SearchParams, SearchResult } from "@/types/search";

function App() {
  const { statistics, isLoading, error } = useDashboardStatistics();
  const [uploadPanelHeight, setUploadPanelHeight] = useState(0);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchControllerRef = useRef<AbortController | null>(null);
  const [selectedDocument, setSelectedDocument] =
    useState<CorpusDocumentDetail | null>(null);
  const [selectedAnalysis, setSelectedAnalysis] =
    useState<CorpusDocumentAnalysis | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  async function openDocument(documentId: string): Promise<void> {
    setIsLoadingDetail(true);
    setDetailError(null);
    setSelectedDocument(null);
    setSelectedAnalysis(null);
    try {
      const [detail, analysis] = await Promise.all([
        fetchCorpusDocument(documentId),
        fetchCorpusDocumentAnalysis(documentId),
      ]);
      setSelectedDocument(detail);
      setSelectedAnalysis(analysis);
    } catch (caughtError: unknown) {
      setDetailError(
        caughtError instanceof Error
          ? caughtError.message
          : "Gagal membuka dokumen.",
      );
    } finally {
      setIsLoadingDetail(false);
    }
  }

  async function handleSearch(params: SearchParams): Promise<void> {
    searchControllerRef.current?.abort();
    const controller = new AbortController();
    searchControllerRef.current = controller;
    setIsSearching(true);
    setSearchError(null);
    setSearchQuery(params.query);

    try {
      const result = await searchCorpus(
        params.query,
        100,
        params.extension,
        controller.signal,
      );
      setSearchResults(result.data);
    } catch (caughtError: unknown) {
      if (controller.signal.aborted) return;
      setSearchResults([]);
      setSearchError(
        caughtError instanceof Error
          ? caughtError.message
          : "Pencarian dokumen gagal.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  }

  const totalDocumentsValue = isLoading
    ? "Loading..."
    : error
      ? "Unavailable"
      : (statistics?.total_documents ?? 0).toLocaleString("id-ID");

  return (
    <main className="theme-page relative flex min-h-dvh flex-col overflow-x-hidden">
      <header
        className="intro-reveal absolute right-6 top-6 z-50 sm:right-10 sm:top-8"
        style={{ animationDelay: "3000ms" }}
      >
        <ThemeToggle />
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pt-24 pb-10 sm:px-10 sm:pt-20 sm:pb-12">
        {/* Hero Section */}
        <div className="flex min-h-[clamp(24rem,calc(100dvh-27rem),38rem)] flex-col justify-center">
          <div className="flex w-full flex-col items-center text-center">
            <div className="pointer-events-none relative z-0 h-[110px] w-full max-w-4xl overflow-visible sm:h-[160px]">
              <div className="pointer-events-auto absolute inset-0">
                <TechText
                  text="TechSeek"
                  fontWeight={400}
                  fontSize={150}
                  reveal="letter"
                  dashLength={4}
                  dashGap={2}
                  specks={6}
                  intro="metrics"
                  introDuration={2.8}
                  clickKick={false}
                  guides
                  fontFamily={'Georgia, "Times New Roman", serif'}
                  letterSpacing={-0.03}
                  accentColor="currentColor"
                  reach={200}
                  softness={0.7}
                  lineStyle="solid"
                  strokeWidth={1.25}
                  speed={1}
                  bounce={0.75}
                  selection
                  labels
                  color="currentColor"
                  align="center"
                  draggable={false}
                  sweep
                />
              </div>
            </div>

            <p
              className="intro-reveal mt-5 max-w-lg text-sm leading-7 text-[var(--color-text-secondary)] sm:text-base"
              style={{ animationDelay: "3150ms" }}
            >
              Discover relevant information from a curated collection of
              Information Technology documents.
            </p>

            <SearchBar onSearch={handleSearch} />

            {(isSearching || searchError || searchQuery) && (
              <div
                className="intro-reveal mt-4 w-full max-w-2xl rounded-xl border border-[var(--color-border)] bg-[var(--color-input-background)] p-4 text-left"
                aria-live="polite"
              >
                {isSearching && (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Searching for "{searchQuery}"...
                  </p>
                )}
                {!isSearching && searchError && (
                  <p className="text-xs text-red-400">{searchError}</p>
                )}
                {!isSearching && !searchError && searchResults.length === 0 && (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    No documents found for "{searchQuery}".
                  </p>
                )}
                {!isSearching && searchResults.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                      {searchResults.length} result{searchResults.length === 1 ? "" : "s"} for "{searchQuery}"
                    </p>
                    {searchResults.map((document) => (
                      <article
                        key={document.id}
                        className="rounded-lg border border-[var(--color-border)] bg-white/[0.025] px-3 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => void openDocument(document.id)}
                          className="flex w-full items-start justify-between gap-3 text-left"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                              {document.filename}
                            </p>
                            <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                              {document.category} · {document.extension} · {document.source}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md bg-blue-500/10 px-2 py-1 text-[10px] text-blue-400">
                            {document.score.toFixed(3)}
                          </span>
                        </button>
                        {document.snippet && (
                          <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--color-text-secondary)]">
                            {document.snippet}
                          </p>
                        )}
                        {document.matched_terms?.length > 0 && (
                          <p className="mt-2 text-[10px] text-[var(--color-text-muted)]">
                            Matched: {document.matched_terms.join(", ")}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(isLoadingDetail || detailError || selectedDocument) && (
              <div
                className="mt-4 w-full max-w-2xl rounded-xl border border-[var(--color-border)] bg-[var(--color-input-background)] p-4 text-left"
                aria-live="polite"
              >
                {isLoadingDetail && (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Loading document analysis...
                  </p>
                )}
                {detailError && (
                  <p className="text-xs text-red-400">{detailError}</p>
                )}
                {selectedDocument && selectedAnalysis && (
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[var(--color-text-primary)]">
                          {selectedDocument.filename}
                        </p>
                        <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                          {selectedDocument.category} · {selectedDocument.source} · {selectedDocument.word_count} words
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDocument(null);
                          setSelectedAnalysis(null);
                        }}
                        className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                      >
                        Close
                      </button>
                    </div>
                    <p className="mt-3 line-clamp-4 text-xs leading-5 text-[var(--color-text-secondary)]">
                      {selectedDocument.text}
                    </p>
                    <div className="mt-3">
                      <p className="text-[10px] font-medium text-[var(--color-text-secondary)]">
                        Top terms
                      </p>
                      <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                        {Object.entries(selectedAnalysis.word_frequency)
                          .slice(0, 12)
                          .map(([term, count]) => `${term}:${count}`)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex w-full justify-center">
              <div className="w-full max-w-2xl">
                <FileUpload onPanelHeightChange={setUploadPanelHeight} />
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Space for FileUpload Panel */}
        <div
          aria-hidden="true"
          className="w-full shrink-0"
          style={{
            height:
              uploadPanelHeight > 0
                ? `${uploadPanelHeight + 12}px`
                : "0px",
          }}
        />

        {/* System Overview */}
        <div
          className="intro-reveal mt-8 w-full max-w-4xl self-center sm:mt-10"
          style={{ animationDelay: "3500ms" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="text-left">
              <h2 className="text-sm font-bold tracking-wide text-[var(--color-text-primary)]">
                System Overview
              </h2>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                Current information retrieval statistics
              </p>
            </div>

            <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[10px] font-medium tracking-wide text-[var(--color-text-muted)]">
              LIVE STATUS
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              icon={<FileText size={19} />}
              label="Total Documents"
              value={totalDocumentsValue}
              animationDelay={3750}
            />

            <StatCard
              icon={<Database size={19} />}
              label="Indexed Documents"
              value="Coming Soon"
              animationDelay={3900}
            />

            <StatCard
              icon={<Search size={19} />}
              label="Search Queries"
              value="Coming Soon"
              animationDelay={4050}
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="intro-reveal mt-auto flex min-h-[56px] items-center justify-center border-t border-[var(--color-border)] px-6 py-4"
        style={{ animationDelay: "4200ms" }}
      >
        <p className="text-center text-xs text-[var(--color-text-muted)]">
          © {new Date().getFullYear()} TechSeek. All rights reserved.
        </p>
      </footer>
    </main>
  );
}

export default App;
