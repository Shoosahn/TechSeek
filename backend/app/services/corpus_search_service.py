"""Indonesian text preparation and BM25 ranking for corpus documents."""

from __future__ import annotations

import re
from collections import Counter
from typing import Any, Iterable

from rank_bm25 import BM25Plus

TOKEN_PATTERN = re.compile(r"[^\W_]+", re.UNICODE)
INDONESIAN_STOP_WORDS = frozenset(
    "ada adalah adanya adapun agak akan akhirnya aku anda antara atau beliau belum bisa dalam dan dengan dari daripada dirinya dia di ketika ke kepada kita kami kamu kurang lagi lain maka maupun melainkan memang mereka meski oleh pada paling para saat saya sebagai secara sedang setelah setiap semua suatu tanpa tetapi tidak untuk yang agar bahwa ini itu juga karena sudah telah hanya lebih sangat dapat masih jadi jika maka namun seperti serta tentang terhadap tersebut dirinya dirinya"
    .split()
)


def case_fold(text: str) -> str:
    return text.casefold()


def tokenize(text: str) -> list[str]:
    return TOKEN_PATTERN.findall(case_fold(text))


def filter_tokens(tokens: Iterable[str], stop_words: frozenset[str] = INDONESIAN_STOP_WORDS) -> list[str]:
    return [token for token in tokens if token not in stop_words and not token.isdigit()]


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


def rank_documents(query: str, documents: Iterable[dict[str, Any]], limit: int = 10) -> list[dict[str, Any]]:
    query_tokens = preprocess(query)
    if not query_tokens:
        return []
    prepared = [
        (document, preprocess(str(document.get("text", ""))))
        for document in documents if document.get("readable", True)
    ]
    query_terms = set(query_tokens)
    prepared = [
        (document, tokens)
        for document, tokens in prepared
        if tokens and query_terms.intersection(tokens)
    ]
    if not prepared:
        return []
    candidates = [document for document, _ in prepared]
    tokenized_docs = [tokens for _, tokens in prepared]
    model = BM25Plus(tokenized_docs)
    scores = model.get_scores(query_tokens)
    ranked = []
    for index, score in enumerate(scores):
        if score <= 0:
            continue
        summary = {key: value for key, value in candidates[index].items() if key != "text"}
        frequencies = Counter(tokenized_docs[index])
        ranked.append({
            **summary,
            "score": float(score),
            "query_terms": query_tokens,
            "term_frequencies": {term: frequencies[term] for term in query_terms},
        })
    ranked.sort(key=lambda item: (-item["score"], item["id"]))
    return ranked[:max(0, limit)]
