import { useCallback, useEffect, useRef, useState, type RefObject, } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, File, FileCode, FileSpreadsheet, FileText, FileType, } from "lucide-react";

const DOCUMENT_EXTENSIONS = [
  { label: "All Formats", value: "", icon: FileType },
  { label: "PDF", value: "pdf", icon: FileText },
  { label: "DOCX", value: "docx", icon: File },
  { label: "DOC", value: "doc", icon: File },
  { label: "TXT", value: "txt", icon: FileText },
  { label: "PPTX", value: "pptx", icon: FileCode },
  { label: "XLSX", value: "xlsx", icon: FileSpreadsheet },
] as const;

export type DocumentExtension = (typeof DOCUMENT_EXTENSIONS)[number]["value"];

interface ExtensionFilterProps {
  selectedExtension: DocumentExtension;
  onExtensionChange: (extension: DocumentExtension) => void;
  anchorRef: RefObject<HTMLFormElement | null>;
}

interface DropdownPosition {
  top: number;
  centerX: number;
  maxWidth: number;
}

interface ScrollState {
  canScrollLeft: boolean;
  canScrollRight: boolean;
  hasOverflow: boolean;
}

const ANIMATION_DURATION = 180;
const VIEWPORT_PADDING = 16;

const INITIAL_SCROLL_STATE: ScrollState = {
  canScrollLeft: false,
  canScrollRight: false,
  hasOverflow: false,
};

export default function ExtensionFilter({
  selectedExtension,
  onExtensionChange,
  anchorRef,
}: ExtensionFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [dropdownPosition, setDropdownPosition] =
    useState<DropdownPosition | null>(null);
  const [scrollState, setScrollState] = useState(INITIAL_SCROLL_STATE);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const optionsContainerRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateDropdownPosition = useCallback(() => {
    const anchorElement = anchorRef.current;

    if (!anchorElement) return;

    const anchorRect = anchorElement.getBoundingClientRect();
    const maxWidth = Math.min(
      anchorRect.width,
      window.innerWidth - VIEWPORT_PADDING * 2,
    );

    setDropdownPosition({
      top: anchorRect.bottom + 10,
      centerX: anchorRect.left + anchorRect.width / 2,
      maxWidth,
    });
  }, [anchorRef]);

  const updateScrollState = useCallback(() => {
    const container = optionsContainerRef.current;

    if (!container) return;

    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    const hasOverflow = maxScrollLeft > 1;

    setScrollState({
      hasOverflow,
      canScrollLeft: hasOverflow && container.scrollLeft > 1,
      canScrollRight:
        hasOverflow && container.scrollLeft < maxScrollLeft - 1,
    });
  }, []);

  const openDropdown = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }

    updateDropdownPosition();
    setShouldRender(true);

    requestAnimationFrame(() => {
      setIsOpen(true);
    });
  }, [updateDropdownPosition]);

  const closeDropdown = useCallback(() => {
    setIsOpen(false);

    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }

    closeTimeoutRef.current = setTimeout(() => {
      setShouldRender(false);
      closeTimeoutRef.current = null;
    }, ANIMATION_DURATION);
  }, []);

  const toggleDropdown = () => {
    if (isOpen) {
      closeDropdown();
    } else {
      openDropdown();
    }
  };

  const handleExtensionChange = (extension: DocumentExtension) => {
    onExtensionChange(extension);
    closeDropdown();
  };

  const scrollOptions = (direction: "left" | "right") => {
    const container = optionsContainerRef.current;

    if (!container) return;

    container.scrollBy({
      left: direction === "left" ? -180 : 180,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        !dropdownRef.current?.contains(target) &&
        !anchorRef.current?.contains(target)
      ) {
        closeDropdown();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDropdown();
      }
    };

    const handlePositionUpdate = () => {
      updateDropdownPosition();
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handlePositionUpdate);
    window.addEventListener("scroll", handlePositionUpdate, true);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handlePositionUpdate);
      window.removeEventListener("scroll", handlePositionUpdate, true);
    };
  }, [isOpen, anchorRef, closeDropdown, updateDropdownPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const container = optionsContainerRef.current;

    if (!container) return;

    const resizeObserver = new ResizeObserver(updateScrollState);

    resizeObserver.observe(container);

    container.addEventListener("scroll", updateScrollState, {
      passive: true,
    });

    updateScrollState();

    return () => {
      resizeObserver.disconnect();
      container.removeEventListener("scroll", updateScrollState);
    };
  }, [isOpen, updateScrollState]);

  useEffect(() => {
    if (!isOpen) return;

    const selectedOption = optionsContainerRef.current?.querySelector(
      '[data-selected="true"]',
    );

    selectedOption?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const selectedOption = DOCUMENT_EXTENSIONS.find(
    (extension) => extension.value === selectedExtension,
  );

  const SelectedIcon = selectedOption?.icon ?? FileType;
  const selectedLabel = selectedOption?.label ?? "All Formats";

  return (
    <>
      <button
        type="button"
        onClick={toggleDropdown}
        aria-label={`File format filter: ${selectedLabel}`}
        aria-expanded={isOpen}
        className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-medium transition-all duration-200 ${
          selectedExtension
            ? "border-white/15 bg-white/[0.08] text-zinc-200"
            : "border-white/10 bg-white/[0.04] text-zinc-400 hover:border-white/20 hover:bg-white/[0.08] hover:text-zinc-200"
        }`}
      >
        <SelectedIcon size={15} strokeWidth={1.8} />
        <span className="whitespace-nowrap">{selectedLabel}</span>
        <ChevronDown
          size={13}
          className={`text-zinc-500 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {shouldRender &&
        dropdownPosition &&
        createPortal(
          <div
            ref={dropdownRef}
            inert={!isOpen}
            aria-hidden={!isOpen}
            style={{
              position: "fixed",
              top: dropdownPosition.top,
              left: dropdownPosition.centerX,
              width: "max-content",
              maxWidth: dropdownPosition.maxWidth,
              transform: isOpen
                ? "translate(-50%, 0) scale(1)"
                : "translate(-50%, -5px) scale(0.97)",
              transformOrigin: "top center",
              transition: `opacity ${ANIMATION_DURATION}ms ease, transform ${ANIMATION_DURATION}ms ease`,
              zIndex: 9999,
            }}
            className={`rounded-xl border border-white/10 bg-[#181818]/95 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl ${
              isOpen ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="flex min-w-0 items-center gap-1.5">
              {scrollState.hasOverflow && (
                <button
                  type="button"
                  onClick={() => scrollOptions("left")}
                  disabled={!scrollState.canScrollLeft}
                  aria-label="Scroll options left"
                  className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.08] hover:text-white disabled:pointer-events-none disabled:opacity-20"
                >
                  <ChevronLeft size={16} />
                </button>
              )}

              <div
                ref={optionsContainerRef}
                className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {DOCUMENT_EXTENSIONS.map((extension) => {
                  const ExtensionIcon = extension.icon;
                  const isSelected =
                    selectedExtension === extension.value;

                  return (
                    <button
                      key={extension.value || "all"}
                      type="button"
                      data-selected={isSelected}
                      onClick={() =>
                        handleExtensionChange(extension.value)
                      }
                      className={`flex h-[62px] w-[68px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border text-[10px] font-medium transition-all duration-150 ${
                        isSelected
                          ? "border-white/20 bg-white/10 text-white"
                          : "border-transparent text-zinc-500 hover:border-white/10 hover:bg-white/[0.06] hover:text-zinc-200"
                      }`}
                    >
                      <ExtensionIcon size={19} strokeWidth={1.7} />
                      <span className="whitespace-nowrap">
                        {extension.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {scrollState.hasOverflow && (
                <button
                  type="button"
                  onClick={() => scrollOptions("right")}
                  disabled={!scrollState.canScrollRight}
                  aria-label="Scroll options right"
                  className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.08] hover:text-white disabled:pointer-events-none disabled:opacity-20"
                >
                  <ChevronRight size={16} />
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
