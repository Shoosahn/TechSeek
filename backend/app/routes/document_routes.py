from flask import Blueprint, jsonify, request
from app.services.document_service import (
    CATEGORIES,
    get_categories,
    get_documents,
    save_uploaded_document,
)

document_bp = Blueprint("documents", __name__, url_prefix="/api")

@document_bp.get("/categories")
def categories():
    return jsonify({
        "success": True,
        "data": get_categories(),
    })

@document_bp.get("/categories/<category_id>/documents")
def category_documents(category_id: str):
    if category_id not in CATEGORIES:
        return jsonify({
            "success": False,
            "message": "Category not found",
        }), 404

    documents = get_documents(category_id)

    return jsonify({
        "success": True,
        "category": category_id,
        "total": len(documents),
        "data": documents,
    })

@document_bp.route("/statistics", methods=["GET"])
def get_statistics():
    try:
        categories = get_categories()

        total_documents = sum(
            len(get_documents(category["id"]))
            for category in categories
        )

        return jsonify({
            "success": True,
            "data": {
                "total_documents": total_documents,
                "total_categories": len(categories)
            }
        }), 200

    except Exception as error:
        return jsonify({
            "success": False,
            "message": "Failed to retrieve document statistics.",
            "error": str(error)
        }), 500

@document_bp.post("/documents/upload")
def upload_document():
    uploaded_file = request.files.get("file")
    category_id = request.form.get("category", "").strip()

    if uploaded_file is None:
        return jsonify({
            "success": False,
            "message": "No file was provided.",
        }), 400

    try:
        document = save_uploaded_document(
            uploaded_file,
            category_id,
        )

        return jsonify({
            "success": True,
            "message": "Document uploaded successfully.",
            "data": document,
        }), 201

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error),
        }), 400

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
