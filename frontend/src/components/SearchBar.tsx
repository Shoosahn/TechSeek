import { useRef, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import ExtensionFilter, { type DocumentExtension, } from "@/components/ExtensionFilter";
import type { SearchParams } from "@/types/search";

interface SearchBarProps {
  onSearch: (params: SearchParams) => void;
}

export default function SearchBar({ onSearch }: SearchBarProps) {
  const searchBarRef = useRef<HTMLFormElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedExtension, setSelectedExtension] =
    useState<DocumentExtension>("");

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) return;

    onSearch({
      query,
      extension: selectedExtension,
    });
  }

  return (
    <form
      ref={searchBarRef}
      onSubmit={handleSubmit}
      className="intro-reveal relative mt-7 flex h-[56px] w-full max-w-2xl items-center gap-3 overflow-visible rounded-xl border border-[var(--color-border)] bg-[var(--color-input-background)] p-1.5 transition-all duration-300"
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

      <ExtensionFilter
        selectedExtension={selectedExtension}
        onExtensionChange={setSelectedExtension}
        anchorRef={searchBarRef}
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
  );
}
