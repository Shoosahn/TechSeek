import { useState } from "react";
import { Search, FileText, Database } from "lucide-react";
import TechText from "@/components/TechText";
import ThemeToggle from "@/components/ThemeToggle";
import StatCard from "@/components/StatCard";
import SearchBar from "@/components/SearchBar";
import FileUpload from "@/components/FileUpload";
import { useDashboardStatistics } from "@/hooks/useDashboardStatistics";
import type { SearchParams } from "@/types/search";

function App() {
  const { statistics, isLoading, error } = useDashboardStatistics();
  const [uploadPanelHeight, setUploadPanelHeight] = useState(0);

  function handleSearch(params: SearchParams): void {
    const searchUrl = new URLSearchParams({
      q: params.query,
    });

    if (params.extension) {
      searchUrl.set("extension", params.extension);
    }

    window.location.href = `/search?${searchUrl.toString()}`;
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
