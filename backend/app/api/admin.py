from flask import Blueprint, request, g, Response
from datetime import datetime, date
from backend.app.core.responses import ok, error
from backend.app.core.decorators import role_required
from backend.app.core.validators import validate_required, to_object_id
from backend.app.core.db import get_db
from backend.app.services import user_service, academic_service, attendance_service, notice_service, report_service, audit_service

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

# 1. Dashboard
@admin_bp.route("/dashboard", methods=["GET"])
@role_required("admin")
def dashboard():
    db = get_db()
    today_str = date.today().isoformat()

    total_students = db.students.count_documents({})
    total_teachers = db.teachers.count_documents({})
    total_courses = db.courses.count_documents({})
    total_subjects = db.subjects.count_documents({})
    today_sessions = db.attendance_sessions.count_documents({"date": today_str})

    defaulters = attendance_service.get_defaulters()
    recent_logs = audit_service.get_audit_logs(limit=8)
    college_rep = report_service.get_college_report()

    return ok({
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_courses": total_courses,
        "total_subjects": total_subjects,
        "today_sessions_count": today_sessions,
        "defaulters_count": len(defaulters),
        "overall_attendance_percent": college_rep.get("overall_attendance_percent", 0.0),
        "recent_logs": recent_logs
    })

# 2. Teachers
@admin_bp.route("/teachers", methods=["GET"])
@role_required("admin")
def list_teachers():
    teachers = user_service.list_teachers()
    return ok(teachers)

@admin_bp.route("/teachers", methods=["POST"])
@role_required("admin")
def add_teacher():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["name", "email", "employee_code"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    try:
        user_data = {
            "username": data.get("username") or data["employee_code"].lower(),
            "email": data["email"],
            "password": data.get("password") or "Teacher@123"
        }
        teacher_data = {
            "name": data["name"],
            "employee_code": data["employee_code"],
            "department": data.get("department", "Computer Applications"),
            "phone": data.get("phone", "")
        }
        teacher_id = user_service.create_teacher(user_data, teacher_data)
        audit_service.log_action(g.current_user_id, "CREATE_TEACHER", "teachers", teacher_id, new_value={"name": data["name"], "code": data["employee_code"]})
        return ok({"id": teacher_id}, "Teacher created successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

@admin_bp.route("/teachers/<teacher_id>", methods=["PUT"])
@role_required("admin")
def update_teacher(teacher_id):
    data = request.get_json(silent=True) or {}
    try:
        updated = user_service.update_teacher(teacher_id, data)
        audit_service.log_action(g.current_user_id, "UPDATE_TEACHER", "teachers", teacher_id, new_value=data)
        return ok(updated, "Teacher updated successfully")
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

@admin_bp.route("/teachers/<teacher_id>/reset-password", methods=["POST"])
@role_required("admin")
def reset_teacher_password(teacher_id):
    db = get_db()
    teacher = db.teachers.find_one({"_id": to_object_id(teacher_id)})
    if not teacher:
        return error("Teacher not found", "NOT_FOUND", 404)
    data = request.get_json(silent=True) or {}
    new_pw = data.get("new_password", "Teacher@123")
    user_service.reset_password(teacher["user_id"], new_pw)
    audit_service.log_action(g.current_user_id, "RESET_PASSWORD", "users", teacher["user_id"])
    return ok(None, f"Password reset to '{new_pw}'. Teacher will be prompted to change it.")

@admin_bp.route("/teachers/<teacher_id>/status", methods=["PUT"])
@role_required("admin")
def toggle_teacher_status(teacher_id):
    db = get_db()
    teacher = db.teachers.find_one({"_id": to_object_id(teacher_id)})
    if not teacher:
        return error("Teacher not found", "NOT_FOUND", 404)
    data = request.get_json(silent=True) or {}
    is_active = data.get("is_active", True)
    user_service.toggle_user_status(teacher["user_id"], is_active)
    return ok(None, f"Teacher account {'activated' if is_active else 'deactivated'} successfully")

# 3. Students
@admin_bp.route("/students", methods=["GET"])
@role_required("admin")
def list_students():
    course_id = request.args.get("course_id")
    section_id = request.args.get("section_id")
    semester = request.args.get("semester")
    search = request.args.get("search")
    students = user_service.list_students(course_id, section_id, semester, search)
    return ok(students)

@admin_bp.route("/students", methods=["POST"])
@role_required("admin")
def add_student():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["roll_no", "name", "email", "course_id", "section_id", "semester"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    try:
        user_data = {
            "username": data.get("username") or data["roll_no"].lower(),
            "email": data["email"],
            "password": data.get("password") or f"{data['roll_no']}@123"
        }
        student_data = {
            "roll_no": data["roll_no"],
            "name": data["name"],
            "course_id": data["course_id"],
            "section_id": data["section_id"],
            "semester": data["semester"],
            "phone": data.get("phone", ""),
            "guardian_email": data.get("guardian_email", "")
        }
        student_id = user_service.create_student(user_data, student_data)
        audit_service.log_action(g.current_user_id, "CREATE_STUDENT", "students", student_id, new_value={"roll_no": data["roll_no"], "name": data["name"]})
        return ok({"id": student_id}, "Student added successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

@admin_bp.route("/students/<student_id>", methods=["PUT"])
@role_required("admin")
def update_student(student_id):
    data = request.get_json(silent=True) or {}
    try:
        updated = user_service.update_student(student_id, data)
        audit_service.log_action(g.current_user_id, "UPDATE_STUDENT", "students", student_id, new_value=data)
        return ok(updated, "Student updated successfully")
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

@admin_bp.route("/students/import", methods=["POST"])
@role_required("admin")
def import_students_csv():
    if "file" not in request.files:
        data = request.get_json(silent=True) or {}
        csv_text = data.get("csv_content")
        if not csv_text:
            return error("No CSV file or csv_content provided", "VALIDATION_ERROR", 400)
    else:
        file = request.files["file"]
        csv_text = file.read().decode("utf-8", errors="ignore")

    res = user_service.bulk_import_students_csv(csv_text)
    audit_service.log_action(g.current_user_id, "BULK_IMPORT_STUDENTS", "students", None, new_value=res)
    return ok(res, f"Import completed: {res['imported']} created, {res['skipped_count']} skipped")

# 4. Courses & Sections
@admin_bp.route("/courses", methods=["GET"])
@role_required("admin")
def list_courses():
    courses = academic_service.list_courses()
    return ok(courses)

@admin_bp.route("/courses", methods=["POST"])
@role_required("admin")
def add_course():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["name", "duration_years"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)
    try:
        cid = academic_service.create_course(data["name"], data["duration_years"])
        audit_service.log_action(g.current_user_id, "CREATE_COURSE", "courses", cid, new_value=data)
        return ok({"id": cid}, "Course created successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

@admin_bp.route("/sections", methods=["GET"])
@role_required("admin")
def list_sections():
    cid = request.args.get("course_id")
    sem = request.args.get("semester")
    sections = academic_service.list_sections(cid, sem)
    return ok(sections)

@admin_bp.route("/sections", methods=["POST"])
@role_required("admin")
def add_section():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["course_id", "semester", "name"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)
    try:
        sec_id = academic_service.create_section(data["course_id"], data["semester"], data["name"])
        audit_service.log_action(g.current_user_id, "CREATE_SECTION", "sections", sec_id, new_value=data)
        return ok({"id": sec_id}, "Section created successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 5. Subjects
@admin_bp.route("/subjects", methods=["GET"])
@role_required("admin")
def list_subjects():
    cid = request.args.get("course_id")
    sem = request.args.get("semester")
    subs = academic_service.list_subjects(cid, sem)
    return ok(subs)

@admin_bp.route("/subjects", methods=["POST"])
@role_required("admin")
def add_subject():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["course_id", "semester", "code", "name"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)
    try:
        sub_id = academic_service.create_subject(data["course_id"], data["semester"], data["code"], data["name"])
        audit_service.log_action(g.current_user_id, "CREATE_SUBJECT", "subjects", sub_id, new_value=data)
        return ok({"id": sub_id}, "Subject created successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 6. Assignments
@admin_bp.route("/assignments", methods=["GET"])
@role_required("admin")
def list_assignments():
    tid = request.args.get("teacher_id")
    sec_id = request.args.get("section_id")
    assignments = academic_service.list_assignments(tid, sec_id)
    return ok(assignments)

@admin_bp.route("/assignments", methods=["POST"])
@role_required("admin")
def add_assignment():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["teacher_id", "subject_id", "section_id"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)
    try:
        aid = academic_service.create_assignment(data["teacher_id"], data["subject_id"], data["section_id"])
        audit_service.log_action(g.current_user_id, "CREATE_ASSIGNMENT", "assignments", aid, new_value=data)
        return ok({"id": aid}, "Assignment created successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

@admin_bp.route("/assignments/<assignment_id>", methods=["DELETE"])
@role_required("admin")
def delete_assignment(assignment_id):
    academic_service.delete_assignment(assignment_id)
    audit_service.log_action(g.current_user_id, "DELETE_ASSIGNMENT", "assignments", assignment_id)
    return ok(None, "Assignment removed successfully")

# 7. Settings
@admin_bp.route("/settings", methods=["GET"])
@role_required("admin")
def get_settings():
    s = attendance_service.get_settings()
    return ok({
        "min_attendance_percent": s.get("min_attendance_percent", 75.0),
        "teacher_edit_window_hours": s.get("teacher_edit_window_hours", 24),
        "academic_year": s.get("academic_year", "2026-2027")
    })

@admin_bp.route("/settings", methods=["PUT"])
@role_required("admin")
def update_settings():
    db = get_db()
    data = request.get_json(silent=True) or {}
    updates = {}
    if "min_attendance_percent" in data:
        updates["min_attendance_percent"] = float(data["min_attendance_percent"])
    if "teacher_edit_window_hours" in data:
        updates["teacher_edit_window_hours"] = int(data["teacher_edit_window_hours"])
    if "academic_year" in data:
        updates["academic_year"] = str(data["academic_year"]).strip()

    db.settings.update_one({}, {"$set": updates}, upsert=True)
    audit_service.log_action(g.current_user_id, "UPDATE_SETTINGS", "settings", None, new_value=updates)
    return ok(updates, "Settings updated successfully")

# 8. Attendance Correction (after teacher window closes or admin override)
@admin_bp.route("/attendance/<session_id>", methods=["PUT"])
@role_required("admin")
def correct_attendance(session_id):
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["records"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    reason = data.get("reason", "Admin correction")
    try:
        attendance_service.edit_session(session_id, g.current_user_id, "admin", data["records"], reason=reason)
        return ok(None, "Attendance session corrected and audit log updated successfully")
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 9. Reports
@admin_bp.route("/reports", methods=["GET"])
@role_required("admin")
def college_reports():
    rep = report_service.get_college_report()
    defaulters = attendance_service.get_defaulters()
    rep["defaulters"] = defaulters
    return ok(rep)

@admin_bp.route("/reports/export", methods=["GET"])
@role_required("admin")
def export_reports():
    csv_str = report_service.export_college_report_csv()
    return Response(
        csv_str,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment;filename=college_attendance_report.csv"}
    )

# 10. Notices
@admin_bp.route("/notices", methods=["GET"])
@role_required("admin")
def list_notices():
    notices = notice_service.list_all_notices()
    return ok(notices)

@admin_bp.route("/notices", methods=["POST"])
@role_required("admin")
def post_notice():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["title", "body"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    try:
        nid = notice_service.create_notice(
            title=data["title"],
            body=data["body"],
            posted_by_user_id=g.current_user_id,
            audience=data.get("audience", "all"),
            section_id=data.get("section_id")
        )
        return ok({"id": nid}, "Notice published successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 11. Audit Log
@admin_bp.route("/audit-log", methods=["GET"])
@role_required("admin")
def view_audit_log():
    limit = int(request.args.get("limit", 100))
    action = request.args.get("action")
    logs = audit_service.get_audit_logs(limit=limit, action=action)
    return ok(logs)

