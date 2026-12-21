import os
from flask import Flask
from flask_cors import CORS
from app.routes.corpus_routes import corpus_bp

def create_app() -> Flask:
    flask_app = Flask(__name__)

    CORS(flask_app, resources={
        r"/api/*": {
            "origins": ["http://localhost:5173", "http://127.0.0.1:5173"]
        }
    })

    flask_app.register_blueprint(corpus_bp)

    return flask_app

app = create_app()

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=os.getenv("FLASK_DEBUG", "0") == "1"
    )
