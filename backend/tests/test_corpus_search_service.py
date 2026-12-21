import unittest

from app.services.corpus_search_service import (
    case_fold,
    filter_tokens,
    preprocess,
    rank_documents,
    tokenize,
    word_frequency,
)


class CorpusSearchTests(unittest.TestCase):
    def test_case_folding_and_tokenization(self):
        self.assertEqual(case_fold("DOKUMEN AI"), "dokumen ai")
        self.assertEqual(tokenize("AI: Dokumen 2026!"), ["ai", "dokumen", "2026"])

    def test_filtering_removes_stop_words_and_numbers(self):
        self.assertEqual(filter_tokens(["dokumen", "dan", "2026"]), ["dokumen"])

    def test_indonesian_preprocessing_stems_common_forms(self):
        tokens = preprocess("Pengolahan datanya sedang dilakukan")
        self.assertIn("olah", tokens)
        self.assertIn("data", tokens)

    def test_word_frequency(self):
        self.assertEqual(word_frequency(["data", "ai", "data"]), {"data": 2, "ai": 1})

    def test_bm25_ranking_orders_relevant_document(self):
        docs = [
            {"id": "a", "text": "kecerdasan buatan dan pembelajaran mesin", "readable": True},
            {"id": "b", "text": "pengelolaan jaringan komputer", "readable": True},
        ]
        results = rank_documents("kecerdasan buatan", docs)
        self.assertEqual(results[0]["id"], "a")
        self.assertGreater(results[0]["score"], 0)
        self.assertNotIn("text", results[0])

    def test_empty_query_returns_no_results(self):
        self.assertEqual(rank_documents("dan 123", [{"id": "a", "text": "dokumen"}]), [])


if __name__ == "__main__":
    unittest.main()
