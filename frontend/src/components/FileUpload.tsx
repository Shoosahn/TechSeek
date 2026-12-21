import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, } from "react";
import { UploadCloud, FileText, FileSpreadsheet, FileCode, File, X, CheckCircle2, AlertCircle, LoaderCircle, type LucideIcon, } from "lucide-react";
import CategoryDropdown from "@/components/CategoryDropdown";
import {
  API_BASE_URL,
  fetchDocumentCategories,
  type DocumentCategory,
} from "@/services/api";

const SUPPORTED_EXTENSIONS = [
  "pdf",
  "txt",
  "docx",
  "doc",
  "md",
  "html",
  "htm",
  "csv",
  "pptx",
  "xlsx",
  "json",
];

const MAX_FILE_SIZE = 50 * 1024 * 1024;

type UploadStatus = "pending" | "uploading" | "success" | "error";

interface UploadFile {
  id: string;
  file: File;
  progress: number;
  status: UploadStatus;
  error?: string;
}

interface UploadResponse {
  success: boolean;
  message: string;
}

interface FileUploadProps {
  onPanelHeightChange: (height: number) => void;
}

function getFileIcon(filename: string): LucideIcon {
  const extension = filename.split(".").pop()?.toLowerCase();

  if (["xlsx", "csv"].includes(extension ?? "")) {
    return FileSpreadsheet;
  }

  if (["html", "htm", "json", "md"].includes(extension ?? "")) {
    return FileCode;
  }

  if (["pdf", "txt", "doc", "docx"].includes(extension ?? "")) {
    return FileText;
  }

  return File;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateFile(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (!extension || !SUPPORTED_EXTENSIONS.includes(extension)) {
    return "Unsupported file format.";
  }

  if (file.size === 0) {
    return "File is empty.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "File exceeds the 50 MB limit.";
  }

  return null;
}

/**
 * Provides click-controlled document upload with dynamic panel height reporting.
 */
export default function FileUpload({
  onPanelHeightChange,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [documentCategories, setDocumentCategories] =
    useState<DocumentCategory[]>([]);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const hasPendingFiles = uploadFiles.some(
    (queuedFile) => queuedFile.status === "pending",
  );

  const isUploading = uploadFiles.some(
    (queuedFile) => queuedFile.status === "uploading",
  );

  useEffect(() => {
    const panelElement = panelRef.current;

    if (!panelElement) return;

    const resizeObserver = new ResizeObserver(([entry]) => {
      onPanelHeightChange(entry.contentRect.height);
    });

    resizeObserver.observe(panelElement);

    return () => {
      resizeObserver.disconnect();
      onPanelHeightChange(0);
    };
  }, [onPanelHeightChange]);

  useEffect(() => {
    const controller = new AbortController();

    fetchDocumentCategories(controller.signal)
      .then(setDocumentCategories)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setCategoryError(
          error instanceof Error
            ? error.message
            : "Gagal mengambil kategori dokumen.",
        );
      });

    return () => controller.abort();
  }, []);

  function updateFile(
    id: string,
    updates: Partial<UploadFile>,
  ): void {
    setUploadFiles((currentFiles) =>
      currentFiles.map((queuedFile) =>
        queuedFile.id === id
          ? { ...queuedFile, ...updates }
          : queuedFile,
      ),
    );
  }

  function addFiles(files: FileList | File[]): void {
    const newFiles = Array.from(files).map((file): UploadFile => {
      const validationError = validateFile(file);

      return {
        id: crypto.randomUUID(),
        file,
        progress: 0,
        status: validationError ? "error" : "pending",
        error: validationError ?? undefined,
      };
    });

    setUploadFiles((currentFiles) => [...currentFiles, ...newFiles]);
  }

  function handleFileSelection(
    event: ChangeEvent<HTMLInputElement>,
  ): void {
    if (event.target.files) {
      addFiles(event.target.files);
    }

    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>): void {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setIsDragging(false);

    if (event.dataTransfer.files.length > 0) {
      addFiles(event.dataTransfer.files);
    }
  }

  function uploadDocumentFile(
    queuedFile: UploadFile,
  ): Promise<void> {
    return new Promise((resolve) => {
      const formData = new FormData();

      formData.append("file", queuedFile.file);
      formData.append("category", selectedCategory);

      const xhr = new XMLHttpRequest();

      updateFile(queuedFile.id, {
        status: "uploading",
        progress: 0,
        error: undefined,
      });

      xhr.open("POST", `${API_BASE_URL}/corpus/documents/upload`);

      xhr.upload.onprogress = (event: ProgressEvent<EventTarget>) => {
        if (event.lengthComputable) {
          updateFile(queuedFile.id, {
            progress: Math.round((event.loaded / event.total) * 100),
          });
        }
      };

      xhr.onload = () => {
        let response: UploadResponse | null;
        try {
          response = JSON.parse(xhr.responseText) as UploadResponse;
        } catch {
          response = null;
        }

        if (xhr.status >= 200 && xhr.status < 300 && response?.success) {
          updateFile(queuedFile.id, {
            status: "success",
            progress: 100,
          });
        } else {
          updateFile(queuedFile.id, {
            status: "error",
            error: response?.message ?? "Failed to upload file.",
          });
        }

        resolve();
      };

      xhr.onerror = () => {
        updateFile(queuedFile.id, {
          status: "error",
          error: "Network error. Please try again.",
        });

        resolve();
      };

      xhr.onabort = () => {
        updateFile(queuedFile.id, {
          status: "error",
          error: "Upload was cancelled.",
        });

        resolve();
      };

      xhr.send(formData);
    });
  }

  async function handleUpload(): Promise<void> {
    if (!selectedCategory || isUploading) return;

    const pendingFiles = uploadFiles.filter(
      (queuedFile) => queuedFile.status === "pending",
    );

    for (const queuedFile of pendingFiles) {
      await uploadDocumentFile(queuedFile);
    }
  }

  function removeFile(id: string): void {
    setUploadFiles((currentFiles) =>
      currentFiles.filter((queuedFile) => queuedFile.id !== id),
    );
  }

  function clearCompletedFiles(): void {
    setUploadFiles((currentFiles) =>
      currentFiles.filter(
        (queuedFile) =>
          queuedFile.status !== "success" &&
          queuedFile.status !== "error",
      ),
    );
  }

  return (
    <section
      className="intro-reveal mt-5 w-full text-left"
      style={{ animationDelay: "3400ms" }}
    >
      <div className="relative w-full">
        <button
          type="button"
          onClick={() => setIsExpanded((current) => !current)}
          aria-expanded={isExpanded}
          aria-controls="file-upload-panel"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-input-background)] px-5 text-xs font-medium text-[var(--color-text-secondary)] transition-all duration-300 hover:border-blue-500/40 hover:bg-white/[0.04] hover:text-[var(--color-text-primary)]"
        >
          <UploadCloud
            size={17}
            strokeWidth={1.8}
            className="transition-transform duration-300"
          />
          <span>Upload Files</span>
        </button>

        <div
          ref={panelRef}
          id="file-upload-panel"
          aria-hidden={!isExpanded}
          className={`absolute left-0 right-0 top-full z-50 mt-3 grid w-full transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
            isExpanded
              ? "grid-rows-[1fr] opacity-100"
              : "pointer-events-none grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-input-background)] p-5">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`rounded-xl border border-dashed p-5 transition-all duration-200 ${
                  isDragging
                    ? "border-blue-500 bg-blue-500/[0.08]"
                    : "border-[var(--color-border)] bg-white/[0.015] hover:border-white/20"
                }`}
              >
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  accept={SUPPORTED_EXTENSIONS.map(
                    (extension) => `.${extension}`,
                  ).join(",")}
                  onChange={handleFileSelection}
                  className="hidden"
                />

                <div className="flex flex-col items-center text-center">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-border)] bg-white/[0.04] text-[var(--color-text-secondary)]">
                    <UploadCloud size={21} strokeWidth={1.7} />
                  </div>

                  <p className="text-sm font-medium text-[var(--color-text-primary)]">
                    Upload your documents
                  </p>

                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    Drag and drop files here, or{" "}
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="font-medium text-blue-400 transition-colors hover:text-blue-300"
                    >
                      browse files
                    </button>
                  </p>

                  <p className="mt-2 text-[10px] text-[var(--color-text-subtle)]">
                    PDF, DOC, DOCX, TXT, MD, HTML, CSV, PPTX, XLSX, JSON · Max
                    50 MB/file
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="upload-category"
                  className="mb-2 block text-xs font-medium text-[var(--color-text-secondary)]"
                >
                  Destination category
                </label>

                <div className="mt-5">
                    <CategoryDropdown
                        categories={documentCategories}
                        value={selectedCategory}
                        onChange={setSelectedCategory}
                    />
                    {categoryError && (
                      <p className="mt-2 text-[10px] text-red-400">
                        {categoryError}
                      </p>
                    )}
                </div>
              </div>

              {uploadFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                      Selected files ({uploadFiles.length})
                    </span>

                    <button
                      type="button"
                      onClick={clearCompletedFiles}
                      className="text-[10px] text-[var(--color-text-muted)] transition-colors hover:text-white"
                    >
                      Clear completed
                    </button>
                  </div>

                  {uploadFiles.map((queuedFile) => {
                    const Icon = getFileIcon(queuedFile.file.name);

                    return (
                      <div
                        key={queuedFile.id}
                        className="rounded-lg border border-[var(--color-border)] bg-white/[0.025] p-3"
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            size={19}
                            className="shrink-0 text-[var(--color-text-muted)]"
                          />

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-[var(--color-text-primary)]">
                              {queuedFile.file.name}
                            </p>

                            <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                              {formatFileSize(queuedFile.file.size)}
                            </p>
                          </div>

                          {queuedFile.status === "uploading" && (
                            <LoaderCircle
                              size={16}
                              className="animate-spin text-blue-400"
                            />
                          )}

                          {queuedFile.status === "success" && (
                            <CheckCircle2
                              size={16}
                              className="text-emerald-400"
                            />
                          )}

                          {queuedFile.status === "error" && (
                            <AlertCircle
                              size={16}
                              className="text-red-400"
                            />
                          )}

                          {queuedFile.status !== "uploading" && (
                            <button
                              type="button"
                              onClick={() => removeFile(queuedFile.id)}
                              aria-label={`Remove ${queuedFile.file.name}`}
                              className="rounded-md p-1 text-[var(--color-text-muted)] transition-colors hover:bg-white/[0.06] hover:text-white"
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>

                        {queuedFile.status === "uploading" && (
                          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              className="h-full rounded-full bg-blue-500 transition-all duration-200"
                              style={{
                                width: `${queuedFile.progress}%`,
                              }}
                            />
                          </div>
                        )}

                        {queuedFile.error && (
                          <p className="mt-2 text-[10px] text-red-400">
                            {queuedFile.error}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={handleUpload}
                disabled={!selectedCategory || !hasPendingFiles || isUploading}
                className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white transition-all duration-200 hover:bg-blue-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-blue-600/30 disabled:text-white/40"
              >
                <UploadCloud size={15} />
                Upload{" "}
                {uploadFiles.filter(
                  (queuedFile) => queuedFile.status === "pending",
                ).length}{" "}
                Files
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
