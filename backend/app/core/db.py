import os
import json
import logging
from bson import ObjectId
from pymongo import MongoClient
import mongomock
from backend.config import Config

logger = logging.getLogger(__name__)

_client = None
_db = None
_is_mock = False

LOCAL_DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".local_db_data"))

def _json_serial(obj):
    if isinstance(obj, ObjectId):
        return {"$oid": str(obj)}
    if hasattr(obj, "isoformat"):
        return {"$date": obj.isoformat()}
    raise TypeError(f"Type {type(obj)} not serializable")

def _json_deserial(dct):
    if "$oid" in dct:
        return ObjectId(dct["$oid"])
    if "$date" in dct:
        from datetime import datetime
        return datetime.fromisoformat(dct["$date"])
    return dct

def save_mock_db():
    global _db, _is_mock
    if not _is_mock or _db is None:
        return
    try:
        os.makedirs(LOCAL_DATA_DIR, exist_ok=True)
        coll_names = [
            "users", "students", "teachers", "courses", "sections",
            "subjects", "assignments", "attendance_sessions",
            "leave_requests", "notices", "audit_logs", "settings"
        ]
        for name in coll_names:
            docs = list(_db[name].find())
            file_path = os.path.join(LOCAL_DATA_DIR, f"{name}.json")
            with open(file_path, "w", encoding="utf-8") as f:
                json.dump(docs, f, default=_json_serial, indent=2)
    except Exception as e:
        logger.warning(f"Error persisting mock DB: {e}")

def load_mock_db():
    global _db, _is_mock
    if not _is_mock or _db is None:
        return
    try:
        if not os.path.exists(LOCAL_DATA_DIR):
            return
        for file_name in os.listdir(LOCAL_DATA_DIR):
            if file_name.endswith(".json"):
                name = file_name[:-5]
                file_path = os.path.join(LOCAL_DATA_DIR, file_name)
                with open(file_path, "r", encoding="utf-8") as f:
                    docs = json.load(f, object_hook=_json_deserial)
                    if docs:
                        _db[name].delete_many({})
                        _db[name].insert_many(docs)
        logger.info("Loaded persisted mock database collections.")
    except Exception as e:
        logger.warning(f"Error loading mock DB: {e}")

def get_db(force_mock=False):
    global _client, _db, _is_mock
    if _db is not None and not force_mock:
        return _db

    if force_mock:
        logger.info("Initializing in-memory mongomock database...")
        _client = mongomock.MongoClient()
        _db = _client[Config.DB_NAME]
        _is_mock = True
        return _db

    try:
        # Attempt to connect to real MongoDB with 1.0s server selection timeout
        client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=1000)
        client.admin.command('ping')
        _client = client
        _db = _client[Config.DB_NAME]
        _is_mock = False
        logger.info(f"Connected to MongoDB at {Config.MONGO_URI} (database: {Config.DB_NAME})")
    except Exception as e:
        logger.warning(f"Could not connect to live MongoDB server ({e}). Utilizing auto-persisted mock database for smooth offline development.")
        _client = mongomock.MongoClient()
        _db = _client[Config.DB_NAME]
        _is_mock = True
        load_mock_db()

    return _db

def create_indexes(db=None):
    if db is None:
        db = get_db()
    try:
        db.users.create_index("username", unique=True)
        db.users.create_index("email", unique=True)
        db.students.create_index("roll_no", unique=True)
        db.students.create_index("section_id")
        db.students.create_index("user_id", unique=True)
        db.teachers.create_index("employee_code", unique=True)
        db.teachers.create_index("user_id", unique=True)
        db.courses.create_index("name", unique=True)
        db.sections.create_index([("course_id", 1), ("semester", 1)])
        db.subjects.create_index("code", unique=True)
        db.subjects.create_index([("course_id", 1), ("semester", 1)])
        db.assignments.create_index([("teacher_id", 1), ("subject_id", 1), ("section_id", 1)], unique=True)
        db.attendance_sessions.create_index([("assignment_id", 1), ("date", 1), ("period", 1)], unique=True)
        db.attendance_sessions.create_index("records.student_id")
        db.leave_requests.create_index([("student_id", 1), ("status", 1)])
        db.notices.create_index("created_at")
        db.notices.create_index([("audience", 1), ("section_id", 1)])
        db.audit_logs.create_index([("timestamp", -1), ("user_id", 1)])

        settings_count = db.settings.count_documents({})
        if settings_count == 0:
            db.settings.insert_one({
                "min_attendance_percent": Config.MIN_ATTENDANCE_PERCENT,
                "teacher_edit_window_hours": Config.TEACHER_EDIT_WINDOW_HOURS,
                "academic_year": Config.ACADEMIC_YEAR
            })

        logger.info("MongoDB indexes and initial settings verified.")
    except Exception as e:
        logger.warning(f"Note on creating indexes: {e}")
