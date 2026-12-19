import { useState, type FormEvent, type ReactNode } from "react";
import { Search, FileText, Database, ArrowUpRight } from "lucide-react";
import TechText from "@/components/TechText";
{/* import CategoryDocuments from "@/components/CategoryDocuments"; */}

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string;
}

function StatCard({ icon, label, value }: StatCardProps) {
  return (
    <div className="group flex min-h-32 flex-col justify-between rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 text-left transition-all duration-300 hover:border-blue-500/30 hover:bg-white/[0.045] sm:p-5">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-500/15 bg-blue-500/[0.08] text-blue-400 transition-colors duration-300 group-hover:bg-blue-500/[0.14]">
          {icon}
        </div>

        <ArrowUpRight
          size={16}
          className="text-slate-700 transition-colors duration-300 group-hover:text-blue-400"
        />
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium tracking-wide text-slate-500">
          {label}
        </p>

        <p className="mt-1.5 text-lg font-semibold tracking-tight text-slate-200">
          {value}
        </p>
      </div>
    </div>
  );
}

function App() {
  const [searchQuery, setSearchQuery] = useState("");

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) return;

    console.log("Search query:", query);
  }

  return (
    <main className="flex min-h-dvh flex-col bg-[#09090b] text-slate-100">
      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-10 text-center sm:px-10 sm:py-12">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/[0.07] px-4 py-2">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]" />

          <span className="text-[10px] font-semibold tracking-[0.18em] text-blue-400 sm:text-xs">
            INFORMATION RETRIEVAL ENGINE
          </span>
        </div>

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

        <p className="mt-5 max-w-lg text-sm leading-7 text-slate-400 sm:text-base">
          Discover relevant information from a curated collection of
          Information Technology documents.
        </p>

        <form
          onSubmit={handleSearch}
          className="mt-7 flex h-[56px] w-full max-w-2xl items-center gap-3 rounded-xl border border-white/[0.09] bg-white/[0.035] p-1.5 transition-all duration-300 focus-within:border-blue-500/40 focus-within:bg-white/[0.05] focus-within:shadow-[0_0_30px_rgba(37,99,235,0.06)]"
        >
          <Search size={19} className="ml-4 shrink-0 text-slate-500" />

          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search information technology documents..."
            aria-label="Search information technology documents"
            className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-600"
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

        {/* <CategoryDocuments categoryId="ai-machine-learning" /> */}

        <div className="mt-12 w-full max-w-4xl sm:mt-14">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-left">
              <h2 className="text-sm font-semibold tracking-wide text-slate-200">
                System Overview
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Current information retrieval statistics
              </p>
            </div>

            <span className="rounded-md border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-[10px] font-medium tracking-wide text-slate-500">
              LIVE STATUS
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              icon={<FileText size={19} />}
              label="Total Documents"
              value="Coming Soon"
            />

            <StatCard
              icon={<Database size={19} />}
              label="Indexed Documents"
              value="Coming Soon"
            />

            <StatCard
              icon={<Search size={19} />}
              label="Search Queries"
              value="Coming Soon"
            />
          </div>
        </div>
      </section>

      <footer className="flex min-h-[56px] items-center justify-center border-t border-white/[0.08] px-6 py-4">
        <p className="text-center text-xs text-slate-600">
          © {new Date().getFullYear()} TechSeek. All rights reserved.
        </p>
      </footer>
    </main>
  );
}

export default App;
