import tempfile
import unittest
from pathlib import Path

from main import create_app
from app.routes import corpus_routes
from app.services.corpus_reader_service import CorpusReaderService


class CorpusRouteTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        root = Path(self.temporary.name)
        (root / "education").mkdir()
        (root / "education" / "sample.txt").write_text("teks route", encoding="utf-8")
        corpus_routes.reader = CorpusReaderService(root, root / "metadata")
        self.client = create_app().test_client()

    def tearDown(self):
        self.temporary.cleanup()

    def test_categories_endpoint(self):
        response = self.client.get("/api/corpus/categories")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["data"][0]["id"], "education")

    def test_documents_and_document_detail_endpoints(self):
        response = self.client.get("/api/corpus/documents?category=education")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["total"], 1)
        detail = self.client.get("/api/corpus/documents/education/sample.txt")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json["data"]["text"], "teks route")

    def test_missing_document_returns_404(self):
        self.assertEqual(self.client.get("/api/corpus/documents/education/missing.pdf").status_code, 404)

    def test_search_endpoint_uses_bm25_pipeline(self):
        response = self.client.get("/api/corpus/search?q=teks")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["data"][0]["id"], "education/sample.txt")
        self.assertGreater(response.json["data"][0]["score"], 0)
        self.assertEqual(response.json["data"][0]["term_frequencies"], {"teks": 1})

    def test_preprocessing_endpoint_returns_each_stage(self):
        response = self.client.post("/api/corpus/preprocess", json={"text": "Data dan datanya"})
        self.assertEqual(response.status_code, 200)
        data = response.json["data"]
        self.assertEqual(data["case_folded"], "data dan datanya")
        self.assertEqual(data["tokens"], ["data", "dan", "datanya"])
        self.assertEqual(data["filtered_tokens"], ["data", "datanya"])
        self.assertIn("data", data["word_frequency"])

    def test_document_analysis_endpoint_exposes_word_frequency(self):
        response = self.client.get("/api/corpus/documents/education/sample.txt/analysis")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["data"]["word_frequency"], {"teks": 1, "route": 1})


if __name__ == "__main__":
    unittest.main()
