
from flask import Flask, jsonify
from flask_cors import CORS
from app.routes.document_routes import document_bp
from app.routes.corpus_routes import corpus_bp

def create_app() -> Flask:
    flask_app = Flask(__name__)

    CORS(flask_app, resources={
        r"/api/*": {
            "origins": ["http://localhost:5173", "http://127.0.0.1:5173"]
        }
    })

    flask_app.register_blueprint(document_bp)
    flask_app.register_blueprint(corpus_bp)

    @flask_app.get("/api/test")
    def health_check():
        return jsonify({
            "status": "ok",
            "service": "TechSeek API",
            "version": "0.1.0"
        })

    return flask_app

app = create_app()

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
