from flask import Blueprint, request, g, Response
from datetime import date
from backend.app.core.responses import ok, error
from backend.app.core.decorators import role_required, owns_assignment
from backend.app.core.validators import validate_required, to_object_id
from backend.app.core.db import get_db
from backend.app.services import attendance_service, academic_service, leave_service, notice_service, report_service, user_service

teacher_bp = Blueprint("teacher", __name__, url_prefix="/api/teacher")

# 1. Dashboard
@teacher_bp.route("/dashboard", methods=["GET"])
@role_required("teacher")
def dashboard():
    teacher = getattr(g, "current_teacher", None)
    if not teacher:
        return error("Teacher record not linked to user", "FORBIDDEN", 403)

    tid = teacher["_id"]
    assignments = academic_service.list_assignments(teacher_id=tid)
    today_str = date.today().isoformat()

    db = get_db()
    # Today's marked sessions
    assignment_ids = [to_object_id(a["id"]) for a in assignments]
    today_sessions = list(db.attendance_sessions.find({
        "assignment_id": {"$in": assignment_ids},
        "date": today_str
    }))

    leaves = leave_service.get_teacher_leaves(tid)
    pending_leaves = [l for l in leaves if l.get("status") == "pending"]

    # Defaulters in teacher's sections
    section_ids = list(set([a["section_id"] for a in assignments]))
    all_defaulters = attendance_service.get_defaulters()
    teacher_defaulters = [d for d in all_defaulters if d.get("section_id") in [str(s) for s in section_ids]]

    return ok({
        "teacher": {
            "id": str(tid),
            "name": teacher.get("name"),
            "employee_code": teacher.get("employee_code"),
            "department": teacher.get("department")
        },
        "assigned_classes_count": len(assignments),
        "today_lectures_marked": len(today_sessions),
        "pending_leaves_count": len(pending_leaves),
        "defaulters_count": len(teacher_defaulters),
        "assignments": assignments
    })

# 2. Assignments
@teacher_bp.route("/assignments", methods=["GET"])
@role_required("teacher")
def list_assignments():
    teacher = g.current_teacher
    assignments = academic_service.list_assignments(teacher_id=teacher["_id"])
    return ok(assignments)

# 3. Students for an assignment (to mark attendance)
@teacher_bp.route("/assignments/<id>/students", methods=["GET"])
@role_required("teacher")
@owns_assignment
def get_assignment_students(id):
    assignment = g.target_assignment
    students = user_service.list_students(section_id=assignment["section_id"])
    return ok(students)

# 4. Mark attendance
@teacher_bp.route("/attendance", methods=["POST"])
@role_required("teacher")
def mark_attendance():
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["assignment_id", "date", "period", "records"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    db = get_db()
    aid = to_object_id(data["assignment_id"])
    assignment = db.assignments.find_one({"_id": aid})
    if not assignment:
        return error("Assignment not found", "NOT_FOUND", 404)

    # Check ownership
    if str(assignment["teacher_id"]) != str(g.current_teacher["_id"]):
        return error("Forbidden: You are not assigned to this class", "FORBIDDEN", 403)

    try:
        session_id = attendance_service.save_session(
            assignment_id=aid,
            date_str=data["date"],
            period=data["period"],
            marked_by_user_id=g.current_user_id,
            records=data["records"]
        )
        return ok({"id": session_id}, "Attendance marked successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 5. Read / Edit attendance session
@teacher_bp.route("/attendance/<session_id>", methods=["GET"])
@role_required("teacher", "admin")
def get_attendance_session(session_id):
    sess = attendance_service.get_session(session_id)
    if not sess:
        return error("Attendance session not found", "NOT_FOUND", 404)
    return ok(sess)

@teacher_bp.route("/attendance/<session_id>", methods=["PUT"])
@role_required("teacher")
def edit_attendance_session(session_id):
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["records"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    # Verify teacher owns this assignment
    db = get_db()
    sess = db.attendance_sessions.find_one({"_id": to_object_id(session_id)})
    if not sess:
        return error("Attendance session not found", "NOT_FOUND", 404)

    assignment = db.assignments.find_one({"_id": sess["assignment_id"]})
    if not assignment or str(assignment["teacher_id"]) != str(g.current_teacher["_id"]):
        return error("Forbidden: You do not own this session's assignment", "FORBIDDEN", 403)

    try:
        attendance_service.edit_session(
            session_id=session_id,
            user_id=g.current_user_id,
            user_role="teacher",
            records=data["records"],
            reason=data.get("reason", "Teacher correction")
        )
        return ok(None, "Attendance updated successfully")
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 6. History
@teacher_bp.route("/history", methods=["GET"])
@role_required("teacher", "admin")
def history():
    aid = request.args.get("assignment_id")
    date_from = request.args.get("date_from")
    date_to = request.args.get("date_to")

    teacher = getattr(g, "current_teacher", None)
    teacher_id = teacher["_id"] if teacher else request.args.get("teacher_id")

    history_list = attendance_service.get_history(
        teacher_id=teacher_id,
        assignment_id=aid,
        date_from=date_from,
        date_to=date_to
    )
    return ok(history_list)

# 7. Class Report
@teacher_bp.route("/assignments/<id>/report", methods=["GET"])
@role_required("teacher")
@owns_assignment
def class_report(id):
    report = attendance_service.get_class_report(id)
    return ok(report)

# 8. Export Report
@teacher_bp.route("/assignments/<id>/report/export", methods=["GET"])
@role_required("teacher")
@owns_assignment
def export_class_report(id):
    fmt = request.args.get("format", "csv").lower()
    if fmt == "pdf":
        pdf_bytes = report_service.export_class_report_pdf(id)
        return Response(
            pdf_bytes,
            mimetype="application/pdf",
            headers={"Content-Disposition": f"attachment;filename=class_report_{id}.pdf"}
        )
    else:
        csv_str = report_service.export_class_report_csv(id)
        return Response(
            csv_str,
            mimetype="text/csv",
            headers={"Content-Disposition": f"attachment;filename=class_report_{id}.csv"}
        )

# 9. Defaulters
@teacher_bp.route("/defaulters", methods=["GET"])
@role_required("teacher")
def defaulters():
    assignments = academic_service.list_assignments(teacher_id=g.current_teacher["_id"])
    section_ids = [str(a["section_id"]) for a in assignments]

    all_defaulters = attendance_service.get_defaulters()
    filtered = [d for d in all_defaulters if str(d.get("section_id")) in section_ids or any(a.get("section_name") == d.get("section_name") for a in assignments)]
    return ok(filtered)

# 10. Leaves
@teacher_bp.route("/leaves", methods=["GET"])
@role_required("teacher")
def list_leaves():
    leaves = leave_service.get_teacher_leaves(g.current_teacher["_id"])
    return ok(leaves)

@teacher_bp.route("/leaves/<id>", methods=["PUT"])
@role_required("teacher")
def review_leave(id):
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["status"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    try:
        leave_service.review_leave(
            leave_id=id,
            reviewer_user_id=g.current_user_id,
            status=data["status"],
            review_note=data.get("review_note", "")
        )
        return ok(None, f"Leave {data['status']} successfully")
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 11. Notices
@teacher_bp.route("/notices", methods=["GET"])
@role_required("teacher")
def get_notices():
    notices = notice_service.get_notices_for_user(g.current_user_id, "teacher")
    return ok(notices)

@teacher_bp.route("/notices", methods=["POST"])
@role_required("teacher")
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
            audience=data.get("audience", "section"),
            section_id=data.get("section_id")
        )
        return ok({"id": nid}, "Notice published successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 12. Profile
@teacher_bp.route("/profile", methods=["GET"])
@role_required("teacher")
def get_profile():
    t = user_service.get_teacher_by_id(g.current_teacher["_id"])
    return ok(t)

@teacher_bp.route("/profile", methods=["PUT"])
@role_required("teacher")
def update_profile():
    data = request.get_json(silent=True) or {}
    updated = user_service.update_teacher(g.current_teacher["_id"], data)
    return ok(updated, "Profile updated successfully")