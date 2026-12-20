
import { useState, type FormEvent } from "react";
import {
  Search,
  FileText,
  Database,
} from "lucide-react";
import TechText from "@/components/TechText";
import ThemeToggle from "@/components/ThemeToggle";
import StatCard from "@/components/StatCard";
import { useDashboardStatistics } from "@/hooks/useDashboardStatistics";

function App() {
  const [searchQuery, setSearchQuery] = useState("");

  const {
    statistics,
    isLoading,
    error,
  } = useDashboardStatistics();

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) return;

    console.log("Search query:", query);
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

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pb-12 pt-24 sm:px-10 sm:pb-24 sm:pt-4">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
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

          <form
            onSubmit={handleSearch}
            className="intro-reveal mt-7 flex h-[56px] w-full max-w-2xl items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-input-background)] p-1.5 transition-all duration-300"
            style={{ animationDelay: "3300ms" }}
          >
            <Search
              size={19}
              className="ml-4 shrink-0 text-[var(--color-text-muted)]"
            />

            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search information technology documents..."
              aria-label="Search information technology documents"
              className="h-full min-w-0 flex-1 appearance-none border-0 bg-transparent text-sm text-[var(--color-text-primary)] outline-0 shadow-none ring-0 placeholder:text-[var(--color-text-subtle)] focus:border-0 focus:outline-0 focus:ring-0 focus:shadow-none focus-visible:outline-0"
            />

            <button
              type="submit"
              disabled={!searchQuery.trim()}
              className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition-all duration-200 hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-blue-600/40 disabled:text-white/50"
            >
              <span>Search</span>
              <Search size={15} />
            </button>
          </form>
        </div>

        <div
          className="intro-reveal mt-auto w-full max-w-4xl self-center pt-12"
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

      <footer
        className="intro-reveal flex min-h-[56px] items-center justify-center border-t border-[var(--color-border)] px-6 py-4"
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
