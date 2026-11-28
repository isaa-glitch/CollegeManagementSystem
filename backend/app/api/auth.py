from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, set_access_cookies, unset_jwt_cookies, jwt_required, get_jwt_identity
from backend.app.core.responses import ok, error
from backend.app.core.validators import validate_required, to_object_id
from backend.app.core.db import get_db
from backend.app.services.user_service import authenticate, change_password

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["username", "password"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    username = data.get("username")
    password = data.get("password")

    user, err = authenticate(username, password)
    if err:
        return error(err, "INVALID_CREDENTIALS", 401)

    user_id_str = str(user["_id"])
    additional_claims = {
        "role": user["role"],
        "username": user["username"]
    }
    access_token = create_access_token(identity=user_id_str, additional_claims=additional_claims)

    db = get_db()
    name = user["username"]
    if user["role"] == "teacher":
        t = db.teachers.find_one({"user_id": user["_id"]})
        if t:
            name = t.get("name", name)
    elif user["role"] == "student":
        s = db.students.find_one({"user_id": user["_id"]})
        if s:
            name = s.get("name", name)

    user_info = {
        "id": str(user["_id"]),
        "username": user["username"],
        "email": user.get("email"),
        "name": name,
        "role": user["role"],
        "must_change_password": user.get("must_change_password", False)
    }

    res_body = {
        "success": True,
        "message": "Login successful",
        "data": {
            "user": user_info,
            "token": access_token
        }
    }
    response = jsonify(res_body)
    set_access_cookies(response, access_token)
    return response, 200

@auth_bp.route("/logout", methods=["POST"])
def logout():
    res_body = {
        "success": True,
        "message": "Logged out successfully",
        "data": None
    }
    response = jsonify(res_body)
    unset_jwt_cookies(response)
    return response, 200

@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    identity = get_jwt_identity()
    user_id = identity.get("id") if isinstance(identity, dict) else identity
    db = get_db()
    user = db.users.find_one({"_id": to_object_id(user_id)})
    if not user:
        return error("User not found", "NOT_FOUND", 404)
    if not user.get("is_active", True):
        return error("Account is deactivated", "ACCOUNT_DEACTIVATED", 403)

    name = user["username"]
    role_meta = {}
    if user["role"] == "teacher":
        t = db.teachers.find_one({"user_id": user["_id"]})
        if t:
            name = t.get("name", name)
            role_meta["teacher_id"] = str(t["_id"])
            role_meta["employee_code"] = t.get("employee_code")
            role_meta["department"] = t.get("department")
    elif user["role"] == "student":
        s = db.students.find_one({"user_id": user["_id"]})
        if s:
            name = s.get("name", name)
            role_meta["student_id"] = str(s["_id"])
            role_meta["roll_no"] = s.get("roll_no")
            role_meta["section_id"] = str(s.get("section_id"))

    user_info = {
        "id": str(user["_id"]),
        "username": user["username"],
        "email": user.get("email"),
        "name": name,
        "role": user["role"],
        "must_change_password": user.get("must_change_password", False),
        **role_meta
    }
    return ok(user_info, "Current user retrieved")

@auth_bp.route("/change-password", methods=["POST"])
@jwt_required()
def handle_change_password():
    identity = get_jwt_identity()
    user_id = identity.get("id") if isinstance(identity, dict) else identity
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["old_password", "new_password"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    try:
        change_password(user_id, data["old_password"], data["new_password"])
        return ok(None, "Password updated successfully")
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)
