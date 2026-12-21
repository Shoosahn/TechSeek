import os
import hashlib
from pathlib import Path
from typing import NotRequired, TypedDict
from werkzeug.utils import secure_filename
from werkzeug.datastructures import FileStorage
from app.category_config import (
    CATEGORIES as CATEGORY_CONFIG,
    UPLOAD_EXTENSIONS,
)

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DOCUMENT_ROOT = PROJECT_ROOT / "docs" / "KORPUS_TEKNOLOGI_INFORMASI"
UPLOAD_ROOT = Path(
    os.getenv("TECHSEEK_UPLOAD_ROOT")
    or PROJECT_ROOT / "docs" / "UPLOADS"
).expanduser()

MAX_UPLOAD_SIZE = 50 * 1024 * 1024

SUPPORTED_EXTENSIONS = UPLOAD_EXTENSIONS

EXCLUDED_DIRECTORIES = {
    "_files",
    "assets",
    "images",
    "css",
    "js",
    "__pycache__",
}

class CategoryConfig(TypedDict):
    name: str
    folder: str

class DocumentInfo(TypedDict):
    id: str
    filename: str
    category: str
    extension: str
    size: int
    content_hash: NotRequired[str]
    status: NotRequired[str]

class UnknownCategoryError(ValueError):
    pass

class UploadTooLargeError(ValueError):
    pass

class DuplicateContentError(FileExistsError):
    pass

CATEGORIES: dict[str, CategoryConfig] = {
    category["id"]: {
        "name": category["name"],
        "folder": category["folder"],
    }
    for category in CATEGORY_CONFIG
}

def get_categories() -> list[dict[str, str]]:
    return [
        {
            "id": category_id,
            "name": category["name"],
            "folder": category["folder"],
        }
        for category_id, category in CATEGORIES.items()
    ]

def get_category_path(category_id: str) -> Path:
    category = CATEGORIES.get(category_id)

    if category is None:
        raise UnknownCategoryError("Unknown document category")

    resolved_document_root = DOCUMENT_ROOT.resolve()
    category_path = (
        resolved_document_root / category["folder"]
    ).resolve()

    if not category_path.is_relative_to(resolved_document_root):
        raise ValueError("Invalid document directory")

    return category_path

def _list_documents(category_id: str, category_path: Path) -> list[DocumentInfo]:
    if not category_path.is_dir():
        return []

    documents: list[DocumentInfo] = []

    document_paths = sorted(
        category_path.rglob("*"),
        key=lambda path: path.as_posix().lower()
    )

    for document_path in document_paths:
        if not document_path.is_file():
            continue

        relative_path = document_path.relative_to(category_path)

        if any(
            directory_name.lower() in EXCLUDED_DIRECTORIES
            or directory_name.lower().endswith("_files")
            for directory_name in relative_path.parts[:-1]
        ):
            continue

        if document_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
            continue

        documents.append({
            "id": f"{category_id}/{relative_path.as_posix()}",
            "filename": document_path.name,
            "category": category_id,
            "extension": document_path.suffix.lower(),
            "size": document_path.stat().st_size,
        })

    return documents

def get_documents(category_id: str) -> list[DocumentInfo]:
    category_path = get_category_path(category_id)
    return _list_documents(category_id, category_path)

def get_category_documents(category_id: str) -> list[DocumentInfo]:
    category_path = get_category_path(category_id)
    return _list_documents(category_id, category_path)

def get_document_statistics() -> dict[str, int]:
    categories = get_categories()
    return {
        "total_documents": sum(
            len(get_documents(category["id"]))
            for category in categories
        ),
        "total_categories": len(categories),
    }

def save_uploaded_document(
    uploaded_file: FileStorage,
    category_id: str,
) -> DocumentInfo:

    if category_id not in CATEGORIES:
        raise ValueError("Unknown document category")

    if not uploaded_file.filename:
        raise ValueError("No filename provided")

    filename = secure_filename(uploaded_file.filename)

    if not filename:
        raise ValueError("Invalid filename")

    extension = Path(filename).suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        raise ValueError("Unsupported document extension")

    category = CATEGORIES[category_id]
    resolved_upload_root = UPLOAD_ROOT.resolve()
    category_path = (resolved_upload_root / category["folder"]).resolve()
    uploads_path = (category_path / "uploads").resolve()
    if not uploads_path.is_relative_to(resolved_upload_root):
        raise ValueError("Invalid document directory")
    uploads_path.mkdir(parents=True, exist_ok=True)

    document_path = (uploads_path / filename).resolve()

    if not document_path.is_relative_to(category_path.resolve()):
        raise ValueError("Invalid document path")

    uploaded_file.stream.seek(0, 2)
    file_size = uploaded_file.stream.tell()
    uploaded_file.stream.seek(0)

    if file_size == 0:
        raise ValueError("Uploaded file is empty")

    if file_size > MAX_UPLOAD_SIZE:
        raise UploadTooLargeError("File exceeds the 50 MB limit")

    content_hash = hashlib.sha256()
    uploaded_file.stream.seek(0)
    for chunk in iter(lambda: uploaded_file.stream.read(1024 * 1024), b""):
        content_hash.update(chunk)
    uploaded_file.stream.seek(0)
    digest = content_hash.hexdigest()

    resolved_upload_root = UPLOAD_ROOT.resolve()
    for existing_path in resolved_upload_root.rglob("*"):
        if not existing_path.is_file():
            continue
        existing_hash = hashlib.sha256(existing_path.read_bytes()).hexdigest()
        if existing_hash == digest:
            raise DuplicateContentError(
                "A document with identical content already exists"
            )

    if document_path.exists():
        raise FileExistsError("A document with this filename already exists")

    try:
        with document_path.open("xb") as destination:
            uploaded_file.save(destination)
    except OSError:
        raise

    relative_path = document_path.relative_to(category_path)

    return {
        "id": f"{category_id}/{relative_path.as_posix()}",
        "filename": document_path.name,
        "category": category_id,
        "extension": extension,
        "size": file_size,
        "content_hash": digest,
        "status": "uploaded",
    }
