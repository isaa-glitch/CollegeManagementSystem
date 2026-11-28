import os
import re
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from backend.config import Config
from backend.app.core.db import get_db, create_indexes
from backend.app.core.errors import register_error_handlers
from backend.app.api.auth import auth_bp
from backend.app.api.admin import admin_bp
from backend.app.api.teacher import teacher_bp
from backend.app.api.student import student_bp


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    allowed_origins = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175",
        re.compile(r"^https://college-management-system.*\.vercel\.app$"),
    ]

    raw_client_urls = os.getenv("CLIENT_URL") or app.config.get("CLIENT_URL") or ""
    for url in raw_client_urls.split(","):
        cleaned = url.strip().rstrip("/")
        if cleaned and cleaned not in allowed_origins:
            allowed_origins.append(cleaned)

    CORS(
        app,
        origins=allowed_origins,
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    jwt = JWTManager(app)

    with app.app_context():
        try:
            db = get_db()
            create_indexes(db)
        except Exception as e:
            app.logger.warning(f"DB init warning: {e}")

    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(teacher_bp)
    app.register_blueprint(student_bp)

    register_error_handlers(app)

    @app.route("/api/health")
    def health():
        return {"status": "healthy", "service": "College Attendance Management API"}

    return app