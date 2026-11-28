import pytest
import os
import sys

# Ensure backend root is on path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from backend.config import Config

class TestConfig(Config):
    TESTING = True
    DB_NAME = "attendance_portal_test"
    JWT_SECRET_KEY = "test-jwt-secret-key-super-secure-long-32bytes"
    SECRET_KEY = "test-secret-key-super-secure-long-32bytes"

@pytest.fixture(scope="session")
def app():
    # Force in-memory db for testing
    from backend.app.core.db import get_db
    get_db(force_mock=True)

    from backend.app import create_app
    app = create_app(TestConfig)
    return app

@pytest.fixture(scope="function")
def client(app):
    with app.test_client() as client:
        with app.app_context():
            from backend.app.core.db import get_db, create_indexes
            db = get_db()
            # Clear test collections
            for coll in ["users", "students", "teachers", "courses", "sections", "subjects", "assignments", "attendance_sessions", "leave_requests", "notices", "audit_logs", "settings"]:
                db[coll].delete_many({})
            create_indexes(db)
        yield client

@pytest.fixture
def auth_tokens(client):
    """Creates admin, teacher, student and returns their credentials & tokens"""
    from backend.app.services.user_service import create_user, create_teacher, create_student
    from backend.app.services.academic_service import create_course, create_section, create_subject, create_assignment

    admin_id = create_user("admin", "admin@test.com", "Admin@123", "admin")

    t_id = create_teacher(
        user_data={"username": "teacher1", "email": "t1@test.com", "password": "Teacher@123"},
        teacher_data={"employee_code": "T100", "name": "Prof T1", "department": "CS"}
    )

    c_id = create_course("BCA", 3)
    sec_id = create_section(c_id, 1, "Section A")
    sub_id = create_subject(c_id, 1, "CS101", "Programming")
    assign_id = create_assignment(t_id, sub_id, sec_id)

    s_id = create_student(
        user_data={"username": "student1", "email": "s1@test.com", "password": "Student@123"},
        student_data={"roll_no": "R001", "name": "Student One", "course_id": c_id, "section_id": sec_id, "semester": 1}
    )

    # Login and get tokens
    def get_token(username, password):
        resp = client.post("/api/auth/login", json={"username": username, "password": password})
        assert resp.status_code == 200
        return resp.get_json()["data"]["token"]

    return {
        "admin_token": get_token("admin", "Admin@123"),
        "teacher_token": get_token("teacher1", "Teacher@123"),
        "student_token": get_token("student1", "Student@123"),
        "assignment_id": assign_id,
        "student_id": s_id,
        "teacher_id": t_id,
        "section_id": sec_id,
        "subject_id": sub_id
    }
