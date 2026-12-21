from __future__ import annotations
import re
import hashlib
import json
import os
import math
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable

PROJECT_ROOT = Path(__file__).resolve().parents[3]

TOKEN_PATTERN = re.compile(r"[^\W_]+", re.UNICODE)
INDONESIAN_STOP_WORDS = frozenset(
    "ada adalah adanya adapun agak akan akhirnya aku anda antara atau beliau belum bisa dalam dan dengan dari daripada dirinya dia di ketika ke kepada kita kami kamu kurang lagi lain maka maupun melainkan memang mereka meski oleh pada paling para saat saya sebagai secara sedang setelah setiap semua suatu tanpa tetapi tidak untuk yang agar bahwa ini itu juga karena sudah telah hanya lebih sangat dapat masih jadi jika maka namun seperti serta tentang terhadap tersebut dirinya dirinya"
    .split()
)

def case_fold(text: str) -> str:
    return " ".join(text.casefold().split())

def tokenize(text: str) -> list[str]:
    return TOKEN_PATTERN.findall(case_fold(text))

def filter_tokens(tokens: Iterable[str], stop_words: frozenset[str] = INDONESIAN_STOP_WORDS) -> list[str]:
    return [token for token in tokens if token not in stop_words]

class IndonesianStemmer:
    """Stem Indonesian tokens with the group's declared Sastrawi dependency."""

    def __init__(self) -> None:
        from Sastrawi.Stemmer.StemmerFactory import StemmerFactory

        self._stem = StemmerFactory().create_stemmer().stem

    def stem(self, tokens: Iterable[str]) -> list[str]:
        return [self._stem(token) for token in tokens]

_stemmer = IndonesianStemmer()

def preprocess(text: str) -> list[str]:
    return _stemmer.stem(filter_tokens(tokenize(text)))

def word_frequency(tokens: Iterable[str]) -> dict[str, int]:
    return dict(Counter(tokens).most_common())

def analyze_text(text: str) -> dict[str, Any]:
    folded = case_fold(text)
    tokens = tokenize(folded)
    filtered = filter_tokens(tokens)
    stemmed = _stemmer.stem(filtered)
    return {
        "input": text,
        "case_folded": folded,
        "tokens": tokens,
        "filtered_tokens": filtered,
        "stemmed_tokens": stemmed,
        "word_frequency": word_frequency(stemmed),
    }

def _document_signature(documents: Iterable[dict[str, Any]]) -> str:
    digest = hashlib.sha256()
    for document in documents:
        digest.update(str(document.get("id", "")).encode("utf-8"))
        digest.update(str(document.get("size", 0)).encode("utf-8"))
        digest.update(str(document.get("text", "")).encode("utf-8"))
    return digest.hexdigest()

def make_snippet(text: str, terms: Iterable[str], length: int = 240) -> str:
    normalized = " ".join(text.split())
    if not normalized:
        return ""
    lower = normalized.casefold()
    for term in terms:
        position = lower.find(term.casefold())
        if position >= 0:
            start = max(0, position - 80)
            end = min(len(normalized), start + length)
            snippet = normalized[start:end].strip()
            if start > 0:
                snippet = f"...{snippet}"
            if end < len(normalized):
                snippet = f"{snippet}..."
            return snippet
    return (
        normalized[:length].strip()
        + ("..." if len(normalized) > length else "")
    )

class CorpusSearchIndex:
    """Persistent BM25+ index with exact BM25+ scoring."""

    def __init__(
        self,
        k1: float = 1.5,
        b: float = 0.75,
        delta: float = 1.0,
        index_path: str | Path | None = None,
    ) -> None:
        if k1 < 0:
            raise ValueError("k1 must be greater than or equal to 0")
        if not 0 <= b <= 1:
            raise ValueError("b must be between 0 and 1")
        if delta < 0:
            raise ValueError("delta must be greater than or equal to 0")
        self.k1 = k1
        self.b = b
        self.delta = delta
        self.index_path = Path(
            index_path
            or os.getenv("TECHSEEK_INDEX_PATH")
            or PROJECT_ROOT / "docs" / "indexes" / "bm25-plus.json"
        )
        self._signature: str | None = None
        self._postings: dict[str, dict[str, int]] = {}
        self._document_lengths: dict[str, int] = {}
        self._document_metadata: dict[str, dict[str, Any]] = {}
        self._document_frequency: dict[str, int] = {}
        self._document_count = 0
        self._average_document_length = 0.0

    def _load(self, signature: str) -> bool:
        if not self.index_path.is_file():
            return False
        try:
            payload = json.loads(self.index_path.read_text(encoding="utf-8"))
            if payload.get("signature") != signature:
                return False
            if (
                payload.get("k1") != self.k1
                or payload.get("b") != self.b
                or payload.get("delta") != self.delta
            ):
                return False
            self._postings = payload["postings"]
            self._document_lengths = payload["document_lengths"]
            self._document_metadata = payload["document_metadata"]
            self._document_frequency = payload["document_frequency"]
            self._document_count = payload["document_count"]
            self._average_document_length = payload["average_document_length"]
            self._signature = signature
            return True
        except (OSError, ValueError, KeyError, TypeError):
            return False

    def _save(self) -> None:
        self.index_path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "signature": self._signature,
            "k1": self.k1,
            "b": self.b,
            "delta": self.delta,
            "postings": self._postings,
            "document_lengths": self._document_lengths,
            "document_metadata": self._document_metadata,
            "document_frequency": self._document_frequency,
            "document_count": self._document_count,
            "average_document_length": self._average_document_length,
        }
        temporary = self.index_path.with_suffix(
            f"{self.index_path.suffix}.tmp"
        )
        temporary.write_text(
            json.dumps(payload, ensure_ascii=False),
            encoding="utf-8",
        )
        temporary.replace(self.index_path)

    def _build(self, documents: list[dict[str, Any]]) -> None:
        self._postings = {}
        self._document_lengths = {}
        self._document_metadata = {}
        readable_documents = [
            document
            for document in documents
            if document.get("readable", True)
        ]
        for document in readable_documents:
            document_id = str(document["id"])
            tokens = preprocess(str(document.get("text", "")))
            frequencies = Counter(tokens)
            self._document_lengths[document_id] = len(tokens)
            self._document_metadata[document_id] = {
                key: value
                for key, value in document.items()
                if key != "text"
            }
            for term, frequency in frequencies.items():
                self._postings.setdefault(term, {})[document_id] = frequency
        self._document_count = len(readable_documents)
        self._average_document_length = (
            sum(self._document_lengths.values()) / self._document_count
            if self._document_count
            else 0.0
        )
        self._document_frequency = {
            term: len(postings)
            for term, postings in self._postings.items()
        }
        self._save()

    def search(
        self,
        query: str,
        documents: Iterable[dict[str, Any]],
        limit: int = 10,
    ) -> list[dict[str, Any]]:
        document_list = list(documents)
        signature = _document_signature(document_list)
        if signature != self._signature:
            self._signature = signature
            if not self._load(signature):
                self._build(document_list)

        query_tokens = preprocess(query)
        if not query_tokens or self._document_count == 0:
            return []

        query_frequencies = Counter(query_tokens)
        scores: dict[str, float] = {}
        term_explanations: dict[str, dict[str, dict[str, float | int]]] = {}

        for term, query_frequency in query_frequencies.items():
            postings = self._postings.get(term)
            if not postings:
                continue
            df = len(postings)
            idf = 1.0
            idf = math.log(
                1.0
                + (
                    (self._document_count - df + 0.5)
                    / (df + 0.5)
                )
            )
            for document_id, term_frequency in postings.items():
                document_length = self._document_lengths[document_id]
                length_normalization = (
                    1.0
                    - self.b
                    + self.b * (
                        document_length / self._average_document_length
                        if self._average_document_length > 0
                        else 0.0
                    )
                )
                base = (
                    term_frequency * (self.k1 + 1.0)
                    / (
                        term_frequency
                        + self.k1 * length_normalization
                    )
                    + self.delta
                )
                contribution = idf * base * query_frequency
                scores[document_id] = (
                    scores.get(document_id, 0.0) + contribution
                )
                term_explanations.setdefault(document_id, {})[term] = {
                    "idf": idf,
                    "document_frequency": df,
                    "term_frequency": term_frequency,
                    "document_length": document_length,
                    "contribution": contribution,
                }

        ranked = []
        for document_id, score in scores.items():
            candidate = self._document_metadata[document_id]
            text = next(
                (
                    document.get("text", "")
                    for document in document_list
                    if str(document.get("id", "")) == document_id
                ),
                "",
            )
            matched_terms = [
                term
                for term in query_frequencies
                if term in term_explanations.get(document_id, {})
            ]
            ranked.append({
                **candidate,
                "score": float(score),
                "query_terms": query_tokens,
                "matched_terms": matched_terms,
                "term_frequencies": {
                    term: term_explanations[document_id][term]["term_frequency"]
                    for term in matched_terms
                },
                "term_explanation": term_explanations[document_id],
                "snippet": make_snippet(text, matched_terms),
            })
        ranked.sort(key=lambda item: (-item["score"], item["id"]))
        return ranked[:max(0, limit)]

def rank_documents(query: str, documents: Iterable[dict[str, Any]], limit: int = 10) -> list[dict[str, Any]]:
    return CorpusSearchIndex().search(query, documents, limit)
