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

    # Enable CORS for Vite frontend (all localhost ports)
    CORS(
        app,
        origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175",
                 "http://127.0.0.1:5173", "http://127.0.0.1:5174", "http://127.0.0.1:5175"],
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    )

    # JWT
    jwt = JWTManager(app)

    # Initialize DB & Indexes
    with app.app_context():
        try:
            db = get_db()
            create_indexes(db)
        except Exception as e:
            app.logger.warning(f"DB init warning: {e}")

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(teacher_bp)
    app.register_blueprint(student_bp)

    # Register error handlers
    register_error_handlers(app)

    @app.route("/api/health")
    def health():
        return {"status": "healthy", "service": "College Attendance Management API"}

    return app
