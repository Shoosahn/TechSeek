import os
from flask import Blueprint, current_app, jsonify, request
from app.services.corpus_reader_service import CorpusReaderService, CorpusUnavailableError
from app.services.corpus_search_service import (
    analyze_text, CorpusSearchIndex,
)
from app.services.document_service import (
    DuplicateContentError,
    UploadTooLargeError,
    get_document_statistics,
    save_uploaded_document,
)

corpus_bp = Blueprint("corpus", __name__, url_prefix="/api/corpus")
reader = CorpusReaderService()
search_index = CorpusSearchIndex(
    k1=float(os.getenv("TECHSEEK_BM25_K1", "1.5")),
    b=float(os.getenv("TECHSEEK_BM25_B", "0.75")),
    delta=float(os.getenv("TECHSEEK_BM25_DELTA", "1.0")),
)
MAX_PREPROCESS_TEXT_LENGTH = 100_000
MAX_SEARCH_QUERY_LENGTH = 500

class CorpusDocumentNotFoundError(LookupError):
    pass

def _require_corpus_document(document_id: str) -> dict:
    document = reader.get_document(document_id)
    if document is None:
        raise CorpusDocumentNotFoundError
    return document

def _document_not_found_response():
    return jsonify({
        "success": False,
        "message": "Corpus document not found",
        "data": None,
    }), 404

def _corpus_unavailable_response(include_data: bool = False):
    return jsonify({
        "success": False,
        "message": "Corpus directory is unavailable",
        **({"data": []} if include_data else {}),
    }), 503

@corpus_bp.get("/categories")
def corpus_categories():
    try:
        categories = reader.list_categories()
        return jsonify({"success": True, "total": len(categories), "data": categories})
    except CorpusUnavailableError:
        return _corpus_unavailable_response(include_data=True)

@corpus_bp.get("/statistics")
def corpus_statistics():
    try:
        documents = reader.list_documents()
        categories = reader.list_categories()
        document_statistics = get_document_statistics()
        return jsonify({
            "success": True,
            "data": {
                "total_documents": len(documents),
                "total_categories": len(categories),
                "readable_documents": sum(
                    1 for document in documents
                    if document.get("readable", False)
                ),
                "upload_documents": document_statistics["total_documents"],
            },
        })
    except CorpusUnavailableError:
        return _corpus_unavailable_response(include_data=False)

@corpus_bp.post("/documents/upload")
def corpus_upload_document():
    uploaded_file = request.files.get("file")
    category_id = request.form.get("category", "").strip()
    if uploaded_file is None:
        return jsonify({
            "success": False,
            "message": "No file was provided.",
        }), 400
    try:
        document = save_uploaded_document(uploaded_file, category_id)
        return jsonify({
            "success": True,
            "message": "Document uploaded successfully.",
            "data": document,
        }), 201
    except UploadTooLargeError as error:
        return jsonify({"success": False, "message": str(error)}), 413
    except DuplicateContentError as error:
        return jsonify({"success": False, "message": str(error)}), 409
    except ValueError as error:
        return jsonify({"success": False, "message": str(error)}), 400
    except FileExistsError:
        return jsonify({
            "success": False,
            "message": "A document with this filename already exists.",
        }), 409
    except OSError:
        return jsonify({
            "success": False,
            "message": "Failed to save the uploaded document.",
        }), 500

@corpus_bp.get("/documents")
def corpus_documents():
    category = request.args.get("category")
    try:
        documents = reader.list_documents(category)
        return jsonify({"success": True, "total": len(documents), "data": documents})
    except CorpusUnavailableError:
        return _corpus_unavailable_response(include_data=True)

@corpus_bp.get("/documents/<path:document_id>")
def corpus_document(document_id: str):
    try:
        document = _require_corpus_document(document_id)
        return jsonify({"success": True, "data": document})
    except CorpusDocumentNotFoundError:
        return _document_not_found_response()
    except CorpusUnavailableError:
        return _corpus_unavailable_response()
    except Exception:
        current_app.logger.exception("Failed to read corpus document %s", document_id)
        return jsonify({"success": False, "message": "Document could not be read"}), 422

@corpus_bp.get("/search")
def corpus_search():
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify({"success": True, "query": query, "total": 0, "data": []})
    if len(query) > MAX_SEARCH_QUERY_LENGTH:
        return jsonify({
            "success": False,
            "message": f"q must be at most {MAX_SEARCH_QUERY_LENGTH} characters",
        }), 400
    limit = min(max(request.args.get("limit", default=10, type=int) or 10, 1), 100)
    extension = request.args.get("extension", "").strip().casefold()
    source = request.args.get("source", "").strip().casefold()
    if source not in {"", "corpus", "upload"}:
        return jsonify({
            "success": False,
            "message": "source must be corpus or upload",
        }), 400
    if extension:
        extension = extension if extension.startswith(".") else f".{extension}"
    try:
        documents = reader.list_documents(include_text=True)
        if extension:
            documents = [
                document for document in documents
                if document.get("extension", "").casefold() == extension
            ]
        if source:
            documents = [
                document for document in documents
                if document.get("source", "").casefold() == source
            ]
        results = search_index.search(query, documents, limit=limit)
        return jsonify({"success": True, "query": query, "total": len(results), "data": results})
    except CorpusUnavailableError:
        return _corpus_unavailable_response(include_data=True)
    except Exception:
        current_app.logger.exception("Corpus search failed")
        return jsonify({"success": False, "message": "Corpus search failed"}), 500

@corpus_bp.post("/preprocess")
def corpus_preprocess():
    payload = request.get_json(silent=True) or {}
    if not isinstance(payload, dict):
        return jsonify({"success": False, "message": "request body must be a JSON object"}), 400
    text = payload.get("text", "")
    if not isinstance(text, str):
        return jsonify({"success": False, "message": "text must be a string"}), 400
    if len(text) > MAX_PREPROCESS_TEXT_LENGTH:
        return jsonify({
            "success": False,
            "message": f"text must be at most {MAX_PREPROCESS_TEXT_LENGTH} characters",
        }), 400
    analysis = analyze_text(text)
    return jsonify({
        "success": True,
        "data": analysis,
    })

@corpus_bp.get("/documents/<path:document_id>/analysis")
def corpus_document_analysis(document_id: str):
    try:
        document = _require_corpus_document(document_id)
        analysis = analyze_text(document["text"])
        return jsonify({
            "success": True,
            "data": {
                "id": document["id"],
                "filename": document["filename"],
                "category": document["category"],
                "stemmed_tokens": analysis["stemmed_tokens"],
                "word_frequency": analysis["word_frequency"],
            },
        })
    except CorpusDocumentNotFoundError:
        return _document_not_found_response()
    except CorpusUnavailableError:
        return _corpus_unavailable_response()
    except Exception:
        current_app.logger.exception("Failed to analyze corpus document %s", document_id)
        return jsonify({"success": False, "message": "Document analysis failed"}), 422
