from pathlib import Path
from typing import TypedDict
from werkzeug.utils import secure_filename
from werkzeug.datastructures import FileStorage

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DOCUMENT_ROOT = PROJECT_ROOT / "docs" / "KORPUS_TEKNOLOGI_INFORMASI"

MAX_UPLOAD_SIZE = 50 * 1024 * 1024

SUPPORTED_EXTENSIONS = {
    ".pdf",
    ".txt",
    ".docx",
    ".doc",
    ".md",
    ".html",
    ".htm",
    ".csv",
    ".pptx",
    ".xlsx",
    ".json",
}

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

CATEGORIES: dict[str, CategoryConfig] = {
    "ai-machine-learning": {
        "name": "AI & Machine Learning",
        "folder": "01_AI_MACHINE_LEARNING",
    },
    "network-cybersecurity": {
        "name": "Network & Cybersecurity",
        "folder": "02_NETWORK_CYBERSECURITY",
    },
    "software-programming": {
        "name": "Software & Programming",
        "folder": "03_SOFTWARE_PROGRAMMING",
    },
    "database-information-system": {
        "name": "Database & Information System",
        "folder": "04_DATABASE_INFORMATION_SYSTEM",
    },
    "computer-infrastructure": {
        "name": "Computer Infrastructure",
        "folder": "05_COMPUTER_INFRASTRUCTURE",
    },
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
        raise ValueError("Unknown document category")

    resolved_document_root = DOCUMENT_ROOT.resolve()
    category_path = (
        resolved_document_root / category["folder"]
    ).resolve()

    if not category_path.is_relative_to(resolved_document_root):
        raise ValueError("Invalid document directory")

    return category_path


def get_documents(category_id: str) -> list[DocumentInfo]:
    category_path = get_category_path(category_id)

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
            "id": f"{category_id}:{relative_path.as_posix()}",
            "filename": document_path.name,
            "category": category_id,
            "extension": document_path.suffix.lower(),
            "size": document_path.stat().st_size,
        })

    return documents

def get_document_by_id(document_id: str) -> DocumentInfo | None:
    category_id, separator, relative_path = document_id.partition(":")

    if not separator or category_id not in CATEGORIES:
        return None

    category_path = get_category_path(category_id)
    document_path = (category_path / relative_path).resolve()

    if not document_path.is_relative_to(category_path.resolve()):
        return None

    if not document_path.is_file():
        return None

    if document_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
        return None

    return {
        "id": document_id,
        "filename": document_path.name,
        "category": category_id,
        "extension": document_path.suffix.lower(),
        "size": document_path.stat().st_size,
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

    category_path = get_category_path(category_id)
    category_path.mkdir(parents=True, exist_ok=True)

    document_path = (category_path / filename).resolve()

    if not document_path.is_relative_to(category_path.resolve()):
        raise ValueError("Invalid document path")

    uploaded_file.stream.seek(0, 2)
    file_size = uploaded_file.stream.tell()
    uploaded_file.stream.seek(0)

    if file_size == 0:
        raise ValueError("Uploaded file is empty")

    if file_size > MAX_UPLOAD_SIZE:
        raise ValueError("File exceeds the 50 MB limit")

    if document_path.exists():
        raise FileExistsError("A document with this filename already exists")

    try:
        with document_path.open("xb") as destination:
            uploaded_file.save(destination)
    except OSError:
        raise

    relative_path = document_path.relative_to(category_path)

    return {
        "id": f"{category_id}:{relative_path.as_posix()}",
        "filename": document_path.name,
        "category": category_id,
        "extension": extension,
        "size": file_size,
    }
