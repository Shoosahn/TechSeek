import type { ReactNode, CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  animationDelay: number;
}

export default function StatCard({
  icon,
  label,
  value,
  animationDelay,
}: StatCardProps) {
  const animationStyle: CSSProperties = {
    animationDelay: `${animationDelay}ms`,
  };

  return (
    <div
      style={animationStyle}
      className="intro-reveal group relative flex min-h-32 flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-center transition-all duration-300 hover:border-blue-500/30 hover:bg-[var(--color-surface-hover)]"
    >
      <ArrowUpRight
        size={16}
        className="absolute right-4 top-4 text-[var(--color-text-subtle)] transition-colors duration-300 group-hover:text-blue-500 dark:group-hover:text-blue-400"
      />

      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-500/15 bg-blue-500/[0.08] text-blue-500 transition-colors duration-300 group-hover:bg-blue-500/[0.14] dark:text-blue-400">
        {icon}
      </div>

      <div className="mt-3">
        <p className="text-xs font-medium tracking-wide text-[var(--color-text-muted)]">
          {label}
        </p>

        <p className="mt-1.5 text-lg font-bold tracking-tight text-[var(--color-text-primary)]">
          {value}
        </p>
      </div>
    </div>
  );
}
