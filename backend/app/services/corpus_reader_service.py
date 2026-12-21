from __future__ import annotations
import csv
import html
import json
import os
import re
import shutil
import subprocess
import zipfile
from pathlib import Path
from typing import Any
from xml.etree import ElementTree
from app.category_config import (
    CORPUS_EXTENSIONS,
    CATEGORY_BY_ID,
    category_id_from_folder,
    folder_from_category_id,
)

SUPPORTED_EXTENSIONS = CORPUS_EXTENSIONS
PROJECT_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_CORPUS_ROOT = PROJECT_ROOT / "docs" / "KORPUS_TEKNOLOGI_INFORMASI"
DEFAULT_METADATA_ROOT = PROJECT_ROOT / "docs" / "METADATA"
WORD_PATTERN = re.compile(r"\b[\w]+(?:['’][\w]+)*\b", re.UNICODE)

class CorpusUnavailableError(RuntimeError):
    """Raised when the configured corpus root does not exist."""

class CorpusReaderService:
    def __init__(
        self,
        corpus_root: str | Path | None = None,
        metadata_root: str | Path | None = None,
        upload_root: str | Path | None = None,
    ) -> None:
        self.corpus_root = Path(
            corpus_root or os.getenv("TECHSEEK_CORPUS_ROOT") or DEFAULT_CORPUS_ROOT
        ).expanduser()
        self.upload_root = Path(
            upload_root
            or os.getenv("TECHSEEK_UPLOAD_ROOT")
            or PROJECT_ROOT / "docs" / "UPLOADS"
        ).expanduser()
        self.metadata_root = Path(
            metadata_root or os.getenv("TECHSEEK_METADATA_ROOT") or DEFAULT_METADATA_ROOT
        ).expanduser()
        self._metadata: dict[tuple[str, str], dict[str, Any]] | None = None
        self._metadata_ids: dict[str, dict[str, Any]] | None = None

    def _category_dirs(self) -> list[Path]:
        if not self.corpus_root.is_dir():
            raise CorpusUnavailableError(f"Corpus directory is unavailable: {self.corpus_root}")
        roots = [self.corpus_root]
        if self.upload_root.is_dir():
            roots.append(self.upload_root)

        category_dirs = []
        seen = set()
        for root in roots:
            for path in root.iterdir():
                if not path.is_dir():
                    continue
                category_id = self._category_id(path)
                key = (category_id, path.resolve())
                if key in seen:
                    continue
                seen.add(key)
                category_dirs.append(path)
        return sorted(
            category_dirs,
            key=lambda path: path.name.casefold(),
        )

    @staticmethod
    def _category_id(path: Path) -> str:
        return category_id_from_folder(path.name)

    @staticmethod
    def _plain_text(path: Path) -> str:
        return path.read_text(encoding="utf-8-sig", errors="replace")

    @staticmethod
    def _html_text(path: Path) -> str:
        raw = path.read_text(encoding="utf-8-sig", errors="replace")
        text = re.sub(r"<script\b[^>]*>.*?</script>", " ", raw, flags=re.I | re.S)
        text = re.sub(r"<style\b[^>]*>.*?</style>", " ", text, flags=re.I | re.S)
        text = re.sub(r"<[^>]+>", " ", text)
        return html.unescape(re.sub(r"\s+", " ", text)).strip()

    @staticmethod
    def _office_xml_text(path: Path) -> str:
        with zipfile.ZipFile(path) as archive:
            parts = []
            for member in sorted(archive.namelist()):
                if not member.endswith(".xml"):
                    continue
                if "/slide" in f"/{member}" and not member.startswith("ppt/slides/"):
                    continue
                if not (
                    member.startswith("ppt/slides/")
                    or member.startswith("xl/")
                    or member.startswith("word/")
                ):
                    continue
                try:
                    xml = ElementTree.fromstring(archive.read(member))
                except ElementTree.ParseError:
                    continue
                parts.extend(
                    (node.text or "").strip()
                    for node in xml.iter()
                    if node.tag.rsplit("}", 1)[-1] in {"t", "text"}
                    and (node.text or "").strip()
                )
        return "\n".join(parts)

    def _load_metadata(self) -> dict[tuple[str, str], dict[str, Any]]:
        if self._metadata is not None:
            return self._metadata

        records: list[dict[str, Any]] = []
        json_path = self.metadata_root / "metadata_corpus.json"
        csv_path = self.metadata_root / "metadata_corpus.csv"
        if json_path.is_file():
            try:
                value = json.loads(json_path.read_text(encoding="utf-8-sig"))
                if isinstance(value, list):
                    records = [item for item in value if isinstance(item, dict)]
                elif isinstance(value, dict):
                    candidate = value.get("data", value.get("documents", []))
                    if isinstance(candidate, list):
                        records = [item for item in candidate if isinstance(item, dict)]
            except (OSError, ValueError):
                records = []
        if not records and csv_path.is_file():
            try:
                with csv_path.open(encoding="utf-8-sig", newline="") as source:
                    records = list(csv.DictReader(source))
            except (OSError, csv.Error):
                records = []

        indexed: dict[tuple[str, str], dict[str, Any]] = {}
        indexed_ids: dict[str, dict[str, Any]] = {}
        for record in records:
            filename = str(record.get("filename", "")).strip()
            category_value = str(record.get("category", "")).strip()
            category = category_id_from_folder(category_value)
            if filename:
                indexed[(category, Path(filename).name.casefold())] = record
            document_id = str(record.get("document_id", record.get("id", ""))).strip()
            if document_id:
                indexed_ids[document_id.casefold()] = record
        self._metadata = indexed
        self._metadata_ids = indexed_ids
        return indexed

    def list_categories(self) -> list[dict[str, Any]]:
        categories_by_id: dict[str, dict[str, Any]] = {}
        for path in self._category_dirs():
            count = sum(
                1 for item in path.rglob("*")
                if item.is_file() and item.suffix.casefold() in SUPPORTED_EXTENSIONS
            )
            category_id = self._category_id(path)
            category_config = CATEGORY_BY_ID.get(category_id)
            if category_id not in categories_by_id:
                categories_by_id[category_id] = {
                    "id": category_id,
                    "name": category_config["name"] if category_config else path.name,
                    "document_count": 0,
                }
            categories_by_id[category_id]["document_count"] += count
        return [
            categories_by_id[category_id]
            for category_id in sorted(categories_by_id)
        ]

    def _iter_paths(self, category_id: str | None = None):
        for category_path in self._category_dirs():
            category = self._category_id(category_path)
            if category_id and category != category_id.casefold():
                continue
            for path in sorted(category_path.rglob("*"), key=lambda item: item.as_posix().casefold()):
                if path.is_file() and path.suffix.casefold() in SUPPORTED_EXTENSIONS:
                    yield category_path, path

    @staticmethod
    def _extract_docx(path: Path) -> str:
        with zipfile.ZipFile(path) as archive:
            xml = ElementTree.fromstring(archive.read("word/document.xml"))
        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        paragraphs = []
        for paragraph in xml.findall(".//w:p", ns):
            value = "".join(node.text or "" for node in paragraph.findall(".//w:t", ns))
            if value:
                paragraphs.append(value)
        return "\n".join(paragraphs)

    @staticmethod
    def _extract_doc(path: Path) -> str:
        executable = shutil.which("antiword") or shutil.which("catdoc")
        if not executable:
            raise RuntimeError("DOC extraction requires antiword or catdoc on PATH")
        result = subprocess.run(
            [executable, str(path)], capture_output=True, check=True, timeout=60
        )
        return result.stdout.decode("utf-8", errors="replace")

    @classmethod
    def extract_text(cls, path: str | Path) -> str:
        document_path = Path(path)
        extension = document_path.suffix.casefold()
        if extension == ".txt":
            return cls._plain_text(document_path)
        if extension in {".md"}:
            return cls._plain_text(document_path)
        if extension in {".html", ".htm"}:
            return cls._html_text(document_path)
        if extension in {".csv", ".json"}:
            return cls._plain_text(document_path)
        if extension == ".docx":
            return cls._extract_docx(document_path)
        if extension == ".doc":
            return cls._extract_doc(document_path)
        if extension in {".pptx", ".xlsx"}:
            return cls._office_xml_text(document_path)
        if extension == ".pdf":
            import pymupdf

            with pymupdf.open(document_path) as document:
                return "\n".join(page.get_text("text") for page in document)
        raise ValueError(f"Unsupported document extension: {extension}")

    @staticmethod
    def _counts(text: str) -> tuple[int, int]:
        return len(WORD_PATTERN.findall(text)), len(text)

    def list_documents(
        self, category_id: str | None = None, *, include_text: bool = False
    ) -> list[dict[str, Any]]:
        categories = {category["id"] for category in self.list_categories()}
        if category_id and category_id.casefold() not in categories:
            return []

        metadata = self._load_metadata()
        documents = []
        for category_path, path in self._iter_paths(category_id):
            category = self._category_id(category_path)
            relative = path.relative_to(category_path).as_posix()
            document_id = f"{category}/{relative}"
            item: dict[str, Any] = {
                "id": document_id,
                "filename": path.name,
                "category": category,
                "extension": path.suffix.casefold(),
                "size": path.stat().st_size,
                "source": (
                    "upload"
                    if path.resolve().is_relative_to(self.upload_root.resolve())
                    else "corpus"
                ),
                "metadata": metadata.get((category, path.name.casefold()), {}),
            }
            try:
                text = self.extract_text(path)
                item["word_count"], item["character_count"] = self._counts(text)
                item["readable"] = True
                if include_text:
                    item["text"] = text
            except Exception as error:  # An individual corrupt file must not stop the corpus scan.
                item["word_count"] = 0
                item["character_count"] = 0
                item["readable"] = False
                item["read_error"] = str(error)
            documents.append(item)
        return documents

    def get_document(self, document_id: str) -> dict[str, Any] | None:
        self._load_metadata()
        assert self._metadata_ids is not None
        record = self._metadata_ids.get(document_id.casefold())
        if record:
            category_id = str(record.get("category", "")).casefold()
            filename = str(record.get("filename", ""))
            if category_id and filename:
                document_id = f"{category_id}/{Path(filename).name}"
        category, separator, relative = document_id.partition("/")
        if not separator or not category or not relative:
            return None
        category_paths = [
            path for path in self._category_dirs()
            if self._category_id(path) == category.casefold()
        ]
        if not category_paths:
            folder_name = folder_from_category_id(category)
            if folder_name:
                category_paths = [
                    path for path in self._category_dirs()
                    if path.name.casefold() == folder_name.casefold()
                ]

        path = None
        category_path = None
        for candidate_category in category_paths:
            resolved_category = candidate_category.resolve()
            candidate_path = (candidate_category / relative).resolve()
            if candidate_path.is_relative_to(resolved_category) and candidate_path.is_file():
                path = candidate_path
                category_path = candidate_category
                break
        if path is None or category_path is None:
            return None
        if path.suffix.casefold() not in SUPPORTED_EXTENSIONS:
            return None
        text = self.extract_text(path)
        word_count, character_count = self._counts(text)
        metadata = self._load_metadata().get((category.casefold(), path.name.casefold()), {})
        return {
            "id": f"{category.casefold()}/{path.relative_to(category_path).as_posix()}",
            "filename": path.name,
            "category": category.casefold(),
            "extension": path.suffix.casefold(),
            "size": path.stat().st_size,
            "source": (
                "upload"
                if path.resolve().is_relative_to(self.upload_root.resolve())
                else "corpus"
            ),
            "word_count": word_count,
            "character_count": character_count,
            "metadata": metadata,
            "text": text,
        }
