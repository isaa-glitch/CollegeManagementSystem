from functools import wraps
from flask import g
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from backend.app.core.db import get_db
from backend.app.core.responses import error
from backend.app.core.validators import to_object_id

def role_required(*allowed_roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            try:
                verify_jwt_in_request()
            except Exception as e:
                return error("Unauthorized: Missing or invalid token", "UNAUTHORIZED", 401, details=str(e))

            identity = get_jwt_identity()
            if not identity:
                return error("Unauthorized: Invalid token identity", "UNAUTHORIZED", 401)

            user_id = identity.get("id") if isinstance(identity, dict) else identity
            db = get_db()
            user = db.users.find_one({"_id": to_object_id(user_id)})
            if not user:
                return error("User not found or deleted", "USER_NOT_FOUND", 401)

            if not user.get("is_active", True):
                return error("Account is deactivated. Please contact administrator.", "ACCOUNT_DEACTIVATED", 403)

            role = user.get("role")
            if role not in allowed_roles:
                return error(f"Forbidden: Access restricted to [{', '.join(allowed_roles)}]", "FORBIDDEN", 403)

            g.current_user = user
            g.current_user_id = str(user["_id"])
            g.current_role = role

            # If teacher, attach teacher document
            if role == "teacher":
                g.current_teacher = db.teachers.find_one({"user_id": user["_id"]})
            # If student, attach student document
            elif role == "student":
                g.current_student = db.students.find_one({"user_id": user["_id"]})

            return fn(*args, **kwargs)
        return wrapper
    return decorator

def owns_assignment(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        assignment_id_str = kwargs.get("id") or kwargs.get("assignment_id")
        if not assignment_id_str:
            return fn(*args, **kwargs)

        db = get_db()
        try:
            assignment_oid = to_object_id(assignment_id_str)
        except ValueError:
            return error("Invalid assignment ID format", "INVALID_ID", 400)

        assignment = db.assignments.find_one({"_id": assignment_oid})
        if not assignment:
            return error("Assignment not found", "NOT_FOUND", 404)

        current_role = getattr(g, "current_role", None)
        if current_role == "admin":
            g.target_assignment = assignment
            return fn(*args, **kwargs)

        teacher = getattr(g, "current_teacher", None)
        if not teacher:
            return error("Teacher profile not linked to user", "FORBIDDEN", 403)

        if str(assignment["teacher_id"]) != str(teacher["_id"]):
            return error("Access denied: You do not own this assignment", "FORBIDDEN", 403)

        g.target_assignment = assignment
        return fn(*args, **kwargs)
    return wrapper

