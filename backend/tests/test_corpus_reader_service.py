import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

from app.services.corpus_reader_service import CorpusReaderService


class CorpusReaderTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name)
        self.corpus = self.root / "corpus"
        self.metadata = self.root / "metadata"
        (self.corpus / "education").mkdir(parents=True)
        self.metadata.mkdir()

    def tearDown(self):
        self.temporary.cleanup()

    def reader(self):
        return CorpusReaderService(self.corpus, self.metadata)

    def test_txt_extraction_counts_and_metadata(self):
        (self.corpus / "education" / "sample.txt").write_text("Halo dunia\nTechSeek", encoding="utf-8")
        (self.metadata / "metadata_corpus.json").write_text(json.dumps([
            {"category": "education", "filename": "sample.txt", "title": "Sampel"}
        ]), encoding="utf-8")
        result = self.reader().get_document("education/sample.txt")
        self.assertEqual(result["text"], "Halo dunia\nTechSeek")
        self.assertEqual(result["word_count"], 3)
        self.assertEqual(result["character_count"], 19)
        self.assertEqual(result["metadata"]["title"], "Sampel")

    def test_dataset_document_id_resolves_to_category_file(self):
        (self.corpus / "education" / "DOC021.txt").write_text("teks dokumen", encoding="utf-8")
        (self.metadata / "metadata_corpus.json").write_text(json.dumps([
            {"document_id": "DOC021", "category": "education", "filename": "DOC021.txt"}
        ]), encoding="utf-8")
        result = self.reader().get_document("DOC021")
        self.assertEqual(result["id"], "education/DOC021.txt")
        self.assertEqual(result["text"], "teks dokumen")

    def test_docx_extraction(self):
        path = self.corpus / "education" / "sample.docx"
        with zipfile.ZipFile(path, "w") as archive:
            archive.writestr("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Belajar teknologi</w:t></w:r></w:p></w:body></w:document>')
        self.assertEqual(self.reader().get_document("education/sample.docx")["text"], "Belajar teknologi")

    def test_pdf_extraction(self):
        import pymupdf
        path = self.corpus / "education" / "sample.pdf"
        with pymupdf.open() as pdf:
            page = pdf.new_page()
            page.insert_text((72, 72), "Dokumen PDF")
            pdf.save(path)
        self.assertIn("Dokumen PDF", self.reader().get_document("education/sample.pdf")["text"])

    def test_legacy_doc_extraction_uses_antiword_adapter(self):
        path = self.corpus / "education" / "sample.doc"
        path.touch()
        reader = self.reader()
        with patch.object(CorpusReaderService, "_extract_doc", return_value="Dokumen Word lama"):
            self.assertEqual(reader.get_document("education/sample.doc")["text"], "Dokumen Word lama")

    def test_invalid_file_is_reported_without_stopping_listing(self):
        (self.corpus / "education" / "broken.pdf").write_bytes(b"invalid")
        (self.corpus / "education" / "ok.txt").write_text("valid text", encoding="utf-8")
        documents = self.reader().list_documents()
        self.assertEqual(len(documents), 2)
        self.assertFalse(next(item for item in documents if item["filename"] == "broken.pdf")["readable"])
        self.assertTrue(next(item for item in documents if item["filename"] == "ok.txt")["readable"])

    def test_path_traversal_is_rejected(self):
        self.assertIsNone(self.reader().get_document("education/../outside.txt"))


if __name__ == "__main__":
    unittest.main()
