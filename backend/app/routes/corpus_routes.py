from flask import Blueprint, jsonify, request

from app.services.corpus_reader_service import CorpusReaderService, CorpusUnavailableError
from app.services.corpus_search_service import (
    case_fold, filter_tokens, preprocess, rank_documents, tokenize, word_frequency,
)

corpus_bp = Blueprint("corpus", __name__, url_prefix="/api/corpus")
reader = CorpusReaderService()


@corpus_bp.get("/categories")
def corpus_categories():
    try:
        categories = reader.list_categories()
        return jsonify({"success": True, "total": len(categories), "data": categories})
    except CorpusUnavailableError as error:
        return jsonify({"success": False, "message": str(error), "data": []}), 503


@corpus_bp.get("/documents")
def corpus_documents():
    category = request.args.get("category")
    try:
        documents = reader.list_documents(category)
        return jsonify({"success": True, "total": len(documents), "data": documents})
    except CorpusUnavailableError as error:
        return jsonify({"success": False, "message": str(error), "data": []}), 503


@corpus_bp.get("/documents/<path:document_id>")
def corpus_document(document_id: str):
    try:
        document = reader.get_document(document_id)
        if document is None:
            return jsonify({"success": False, "message": "Corpus document not found"}), 404
        return jsonify({"success": True, "data": document})
    except CorpusUnavailableError as error:
        return jsonify({"success": False, "message": str(error)}), 503
    except Exception as error:
        return jsonify({"success": False, "message": "Document could not be read", "error": str(error)}), 422


@corpus_bp.get("/search")
def corpus_search():
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify({"success": True, "query": query, "total": 0, "data": []})
    limit = min(max(request.args.get("limit", default=10, type=int) or 10, 1), 100)
    try:
        documents = reader.list_documents(include_text=True)
        results = rank_documents(query, documents, limit=limit)
        return jsonify({"success": True, "query": query, "total": len(results), "data": results})
    except CorpusUnavailableError as error:
        return jsonify({"success": False, "message": str(error), "data": []}), 503
    except Exception as error:
        return jsonify({"success": False, "message": "Corpus search failed", "error": str(error)}), 500


@corpus_bp.post("/preprocess")
def corpus_preprocess():
    payload = request.get_json(silent=True) or {}
    text = payload.get("text", "")
    if not isinstance(text, str):
        return jsonify({"success": False, "message": "text must be a string"}), 400
    folded = case_fold(text)
    tokens = tokenize(folded)
    filtered = filter_tokens(tokens)
    stemmed = preprocess(text)
    return jsonify({
        "success": True,
        "data": {
            "input": text,
            "case_folded": folded,
            "tokens": tokens,
            "filtered_tokens": filtered,
            "stemmed_tokens": stemmed,
            "word_frequency": word_frequency(stemmed),
        },
    })


@corpus_bp.get("/documents/<path:document_id>/analysis")
def corpus_document_analysis(document_id: str):
    try:
        document = reader.get_document(document_id)
        if document is None:
            return jsonify({"success": False, "message": "Corpus document not found"}), 404
        tokens = preprocess(document["text"])
        return jsonify({
            "success": True,
            "data": {
                "id": document["id"],
                "filename": document["filename"],
                "category": document["category"],
                "stemmed_tokens": tokens,
                "word_frequency": word_frequency(tokens),
            },
        })
    except CorpusUnavailableError as error:
        return jsonify({"success": False, "message": str(error)}), 503
    except Exception as error:
        return jsonify({"success": False, "message": "Document analysis failed", "error": str(error)}), 422
