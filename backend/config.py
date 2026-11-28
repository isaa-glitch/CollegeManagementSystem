import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "cms-super-secret-key-2026-production-long-secure-32bytes")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "jwt-super-secret-key-2026-production-long-secure-32bytes")
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/attendance_portal")
    DB_NAME = os.getenv("DB_NAME", "collegemanagementsystemDB")
    
    # JWT Configuration
    JWT_TOKEN_LOCATION = ["headers", "cookies"]
    JWT_HEADER_NAME = "Authorization"
    JWT_HEADER_TYPE = "Bearer"
    JWT_ACCESS_COOKIE_NAME = "access_token_cookie"
    JWT_COOKIE_CSRF_PROTECT = False  # Keep false for seamless SPA cross-origin/proxy workflows
    JWT_COOKIE_SECURE = os.getenv("FLASK_ENV") == "production"
    JWT_COOKIE_SAMESITE = "Lax"
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    
    # Business Rules
    TEACHER_EDIT_WINDOW_HOURS = int(os.getenv("TEACHER_EDIT_WINDOW_HOURS", 24))
    MIN_ATTENDANCE_PERCENT = float(os.getenv("MIN_ATTENDANCE_PERCENT", 75.0))
    ACADEMIC_YEAR = os.getenv("ACADEMIC_YEAR", "2026-2027")
