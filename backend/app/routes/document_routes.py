from flask import Blueprint, jsonify
from app.services.document_service import (
    CATEGORIES,
    get_categories,
    get_documents,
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
