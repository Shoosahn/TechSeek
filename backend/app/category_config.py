from typing import TypedDict

class CategoryConfig(TypedDict):
    id: str
    name: str
    folder: str

CATEGORIES: tuple[CategoryConfig, ...] = (
    {
        "id": "ai-machine-learning",
        "name": "AI & Machine Learning",
        "folder": "01_AI_MACHINE_LEARNING",
    },
    {
        "id": "network-cybersecurity",
        "name": "Network & Cybersecurity",
        "folder": "02_NETWORK_CYBERSECURITY",
    },
    {
        "id": "software-programming",
        "name": "Software & Programming",
        "folder": "03_SOFTWARE_PROGRAMMING",
    },
    {
        "id": "database-information-system",
        "name": "Database & Information System",
        "folder": "04_DATABASE_INFORMATION_SYSTEM",
    },
    {
        "id": "computer-infrastructure",
        "name": "Computer Infrastructure",
        "folder": "05_COMPUTER_INFRASTRUCTURE",
    },
)

CATEGORY_BY_ID = {category["id"]: category for category in CATEGORIES}
CATEGORY_BY_FOLDER = {category["folder"].casefold(): category for category in CATEGORIES}

CORPUS_EXTENSIONS = frozenset({
    ".pdf",
    ".doc",
    ".docx",
    ".txt",
    ".md",
    ".html",
    ".htm",
    ".csv",
    ".json",
    ".pptx",
    ".xlsx",
})

UPLOAD_EXTENSIONS = CORPUS_EXTENSIONS

def category_id_from_folder(folder_name: str) -> str:
    category = CATEGORY_BY_FOLDER.get(folder_name.casefold())
    return category["id"] if category else folder_name.casefold()

def folder_from_category_id(category_id: str) -> str | None:
    category = CATEGORY_BY_ID.get(category_id.casefold())
    return category["folder"] if category else None
