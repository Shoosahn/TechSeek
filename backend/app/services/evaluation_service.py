from __future__ import annotations
import math
from collections.abc import Iterable, Mapping, Sequence

def precision_at_k(ranked: Sequence[str], relevant: set[str], k: int) -> float:
    if k <= 0:
        return 0.0
    top_k = ranked[:k]
    if not top_k:
        return 0.0
    return sum(document_id in relevant for document_id in top_k) / len(top_k)

def recall_at_k(ranked: Sequence[str], relevant: set[str], k: int) -> float:
    if not relevant:
        return 0.0
    top_k = set(ranked[:k])
    return len(top_k.intersection(relevant)) / len(relevant)

def f1_score(precision: float, recall: float) -> float:
    if precision + recall == 0:
        return 0.0
    return 2 * precision * recall / (precision + recall)

def reciprocal_rank(ranked: Sequence[str], relevant: set[str]) -> float:
    for index, document_id in enumerate(ranked, start=1):
        if document_id in relevant:
            return 1.0 / index
    return 0.0

def average_precision(ranked: Sequence[str], relevant: set[str]) -> float:
    if not relevant:
        return 0.0
    relevant_seen = 0
    precision_sum = 0.0
    for index, document_id in enumerate(ranked, start=1):
        if document_id in relevant:
            relevant_seen += 1
            precision_sum += relevant_seen / index
    return precision_sum / len(relevant)

def mean_average_precision(
    rankings: Iterable[Sequence[str]],
    judgments: Iterable[set[str]],
) -> float:
    ranking_list = list(rankings)
    judgment_list = list(judgments)
    if not ranking_list or len(ranking_list) != len(judgment_list):
        return 0.0
    return sum(
        average_precision(ranking, relevant)
        for ranking, relevant in zip(ranking_list, judgment_list)
    ) / len(ranking_list)

def dcg_at_k(grades: Sequence[float], k: int) -> float:
    return sum(
        (2.0 ** grade - 1.0) / math.log2(index + 2)
        for index, grade in enumerate(grades[:k])
    )

def ndcg_at_k(
    ranked_grades: Sequence[float],
    ideal_grades: Sequence[float],
    k: int,
) -> float:
    ideal_dcg = dcg_at_k(sorted(ideal_grades, reverse=True), k)
    if ideal_dcg == 0:
        return 0.0
    return dcg_at_k(ranked_grades, k) / ideal_dcg

def evaluate_query(
    ranked_ids: Sequence[str],
    relevant_ids: set[str],
    k: int = 10,
    relevance_grades: Mapping[str, float] | None = None,
) -> dict[str, float]:
    precision = precision_at_k(ranked_ids, relevant_ids, k)
    recall = recall_at_k(ranked_ids, relevant_ids, k)
    grades = (
        [
            relevance_grades.get(document_id, 0.0)
            for document_id in ranked_ids
        ]
        if relevance_grades
        else []
    )
    ideal_grades = (
        sorted(relevance_grades.values(), reverse=True)
        if relevance_grades
        else []
    )
    return {
        f"precision@{k}": precision,
        f"recall@{k}": recall,
        f"f1@{k}": f1_score(precision, recall),
        "mrr": reciprocal_rank(ranked_ids, relevant_ids),
        "map": average_precision(ranked_ids, relevant_ids),
        f"ndcg@{k}": ndcg_at_k(grades, ideal_grades, k),
    }
