# TechSeek Indonesian Document Retrieval Pipeline

## Corpus and configuration

The application reads the corpus from `TECHSEEK_CORPUS_ROOT`, defaulting to `C:\PROJECT_IR\CORPUS`. Metadata is read from `TECHSEEK_METADATA_ROOT`, defaulting to `C:\PROJECT_IR\METADATA`. These directories remain external to Git. The metadata JSON/CSV is indexed by category and filename; JSON `document_id` values such as `DOC021` are also accepted as document lookup aliases.

At the audit on 2026-12-21, the external corpus contained 100 PDFs across healthcare, education, culinary, technology, and tourism (20 each). All 100 extracted successfully through the application reader and had metadata records marked `VALID_INDONESIAN`. A separate SHA-256 audit matched every physical file to its metadata hash and found 100 unique hashes. The language classification itself comes from the supplied validation report and was not independently repeated here.

## Document extraction

`CorpusReaderService` recursively scans each category, returns category and document listings, and reads an individual document by `category/relative-path` or metadata ID such as `DOC021`. Listing metadata includes filename, extension, byte size, category, ID, and read status. Text extraction supports PDF through PyMuPDF, TXT through Python's UTF-8 reader, DOCX through the Python standard library ZIP/XML readers, and legacy DOC through `antiword` or `catdoc` on PATH. The live external corpus contains PDF only. DOC is implemented behind an external executable adapter; its test mocks that adapter and does not prove that either executable is installed here.

## Preprocessing and stemming

The pipeline applies Unicode case folding, regular-expression tokenization, stopword and numeric filtering, then stemming. `POST /api/corpus/preprocess` returns each stage and the resulting word-frequency map. `GET /api/corpus/documents/<id>/analysis` returns stemmed tokens and word frequencies for one document.

The pinned library is Sastrawi (`Sastrawi==1.0.1`); no secondary stemming algorithm is used. Example: `Pengolahan datanya sedang dilakukan` becomes tokens `pengolahan`, `datanya`, `sedang`, `dilakukan`; filtering removes `sedang`; Sastrawi returns `olah`, `data`, `laku`. The method is verified from source and the dependency manifest. Group agreement on Sastrawi still needs confirmation because no group decision record was present in this repository.

## Retrieval and scoring

Search preprocesses the query and document text with the same pipeline, then uses `BM25Plus` from `rank-bm25==0.2.2`. Results are sorted by descending BM25+ score and then document ID. Search results expose score, processed query terms, and per-document frequencies for those query terms. `scikit-learn` is present in requirements but is not used by this retrieval implementation.

For a query whose processed terms are `["data"]`, suppose the indexed documents are `D1=["data","data","olah"]` and `D2=["olah","network"]`. The service first drops D2 because it has no query term, so BM25Plus sees `N=1`, `df(data)=1`, `avgdl=3`, and `D1` length `3`. With the library defaults `k1=1.5`, `b=0.75`, and `delta=1`, the score is `ln((N+1)/df) * (delta + f*(k1+1)/(f + k1*(1-b+b*len/avgdl)))` = `ln(2) * (1 + 2*2.5/(2 + 1.5))` = `1.6833574385`. The executed `rank_documents` service returned that same score for D1 and a term frequency of 2.

## API surface

- `GET /api/corpus/categories`
- `GET /api/corpus/documents?category=education`
- `GET /api/corpus/documents/<id>`
- `GET /api/corpus/documents/<id>/analysis`
- `POST /api/corpus/preprocess` with `{"text":"..."}`
- `GET /api/corpus/search?q=...&limit=10`

The existing upload and document service routes are retained independently. The corpus blueprint is registered additively in `backend/main.py`.

## Tests and evidence

Backend tests use `python -m unittest discover -s tests -v` from `backend/` and cover extraction, ID lookup, path traversal, route behavior, preprocessing, frequency, and ranking. The completed run passed 19 tests. `python -m compileall -q .` and the frontend production build also passed.

## Pull request draft

Title: `Implement Indonesian Document Retrieval Pipeline`

### Perubahan

1. **Corpus Dataset Collection** — Reads the external 100-PDF corpus in five categories, with metadata and validation reports kept outside Git.
2. **Document Extraction** — Adds recursive scan, category listing, ID lookup, and PDF, TXT, DOCX, and conditional legacy DOC extraction.
3. **Text Preprocessing** — Exposes case folding, tokenization, filtering, and Indonesian stopword removal.
4. **Stemming & Word Frequency** — Uses Sastrawi and exposes stemmed tokens and word frequencies. Group confirmation of the agreed algorithm remains open.
5. **Information Retrieval & Similarity** — Uses BM25Plus and returns ranked documents, scores, query terms, and query-term frequencies.
6. **Testing & Documentation** — Adds backend unit/API coverage and this technical description of libraries and system flow.

### Pengujian

- [x] Corpus Dataset Collection
- [ ] Document Extraction (legacy DOC executable availability still needs verification)
- [x] Text Preprocessing
- [ ] Stemming & Word Frequency (Sastrawi implementation tested; group agreement still needs confirmation)
- [x] Information Retrieval & Similarity
- [x] Testing & Documentation

Checks should be marked only after the final test and corpus audit results are recorded.

### Lokasi corpus

`C:\PROJECT_IR\CORPUS` (external; not uploaded to GitHub).
