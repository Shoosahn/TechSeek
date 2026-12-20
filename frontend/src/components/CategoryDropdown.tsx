import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

interface DocumentCategory {
  id: string;
  name: string;
}

interface CategoryDropdownProps {
  categories: readonly DocumentCategory[];
  value: string;
  onChange: (value: string) => void;
}

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
}

export default function CategoryDropdown({
  categories,
  value,
  onChange,
}: CategoryDropdownProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<DropdownPosition>({
    top: 0,
    left: 0,
    width: 0,
  });

  const selectedCategory = categories.find(
    (category) => category.id === value,
  );

  function updatePosition(): void {
    const trigger = triggerRef.current;

    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();

    setPosition({
      top: rect.bottom + 8,
      left: rect.left,
      width: rect.width,
    });
  }

  useEffect(() => {
    if (!isOpen) return;

    updatePosition();

    function handleOutsideClick(event: MouseEvent): void {
      const target = event.target as Node;

      if (
        !triggerRef.current?.contains(target) &&
        !dropdownRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    }

    function handlePositionUpdate(): void {
      updatePosition();
    }

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("resize", handlePositionUpdate);
    window.addEventListener("scroll", handlePositionUpdate, true);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("resize", handlePositionUpdate);
      window.removeEventListener("scroll", handlePositionUpdate, true);
    };
  }, [isOpen]);

  const dropdownContent = isOpen
    ? createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: "fixed",
            top: position.top,
            left: position.left,
            width: position.width,
            zIndex: 9999,
          }}
          className="overflow-hidden rounded-lg border border-white/10 bg-[#17191E] shadow-2xl shadow-black/50"
        >
          <div
            role="listbox"
            aria-label="Document categories"
            className="max-h-52 overflow-y-auto p-1.5"
          >
            {categories.map((category) => {
              const isSelected = category.id === value;

              return (
                <button
                  key={category.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(category.id);
                    setIsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-xs transition-colors duration-150 ${
                    isSelected
                      ? "bg-blue-500/15 text-blue-400"
                      : "text-gray-300 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  <span>{category.name}</span>

                  {isSelected && (
                    <Check
                      size={14}
                      strokeWidth={2}
                      className="shrink-0 text-blue-400"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className={`flex h-10 w-full items-center justify-between rounded-lg border px-3 text-xs outline-none transition-all duration-200 ${
          isOpen
            ? "border-blue-500/50 bg-white/[0.05]"
            : "border-[var(--color-border)] bg-[var(--color-input-background)] hover:border-white/20"
        }`}
      >
        <span
          className={
            selectedCategory
              ? "text-[var(--color-text-primary)]"
              : "text-[var(--color-text-muted)]"
          }
        >
          {selectedCategory?.name ?? "Select document category"}
        </span>

        <ChevronDown
          size={15}
          strokeWidth={1.8}
          className={`text-[var(--color-text-muted)] transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {dropdownContent}
    </>
  );
}
