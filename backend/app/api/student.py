from flask import Blueprint, request, g, Response
from backend.app.core.responses import ok, error
from backend.app.core.decorators import role_required
from backend.app.core.validators import validate_required
from backend.app.services import attendance_service, leave_service, notice_service, report_service, user_service

student_bp = Blueprint("student", __name__, url_prefix="/api/student")

# 1. Summary
@student_bp.route("/summary", methods=["GET"])
@role_required("student")
def summary():
    student = g.current_student
    if not student:
        return error("Student record not linked to user", "FORBIDDEN", 403)
    data = attendance_service.get_student_summary(student["_id"])
    return ok(data)

# 2. Subject-wise
@student_bp.route("/subjects", methods=["GET"])
@role_required("student")
def subjects():
    student = g.current_student
    data = attendance_service.get_student_subjects(student["_id"])
    return ok(data)

# 3. Subject Detail & date-wise lectures + classes_needed
@student_bp.route("/subjects/<subject_id>", methods=["GET"])
@role_required("student")
def subject_detail(subject_id):
    student = g.current_student
    data = attendance_service.get_student_subject_detail(student["_id"], subject_id)
    return ok(data)

# 4. Monthly Calendar
@student_bp.route("/calendar", methods=["GET"])
@role_required("student")
def calendar():
    student = g.current_student
    year = request.args.get("year")
    month = request.args.get("month")
    data = attendance_service.get_student_calendar(student["_id"], year, month)
    return ok(data)

# 5. Apply for leave
@student_bp.route("/leaves", methods=["POST"])
@role_required("student")
def apply_leave():
    student = g.current_student
    data = request.get_json(silent=True) or {}
    valid, msg = validate_required(data, ["from_date", "to_date", "reason"])
    if not valid:
        return error(msg, "VALIDATION_ERROR", 400)

    try:
        lid = leave_service.apply_leave(
            student_id=student["_id"],
            from_date=data["from_date"],
            to_date=data["to_date"],
            reason=data["reason"]
        )
        return ok({"id": lid}, "Leave application submitted successfully", 201)
    except ValueError as e:
        return error(str(e), "BAD_REQUEST", 400)

# 6. Track leaves
@student_bp.route("/leaves", methods=["GET"])
@role_required("student")
def list_leaves():
    student = g.current_student
    leaves = leave_service.get_student_leaves(student["_id"])
    return ok(leaves)

# 7. Notices
@student_bp.route("/notices", methods=["GET"])
@role_required("student")
def notices():
    student = g.current_student
    notices_list = notice_service.get_notices_for_user(
        user_id=g.current_user_id,
        role="student",
        section_id=student.get("section_id")
    )
    return ok(notices_list)

# 8. Download attendance report PDF
@student_bp.route("/report/download", methods=["GET"])
@role_required("student")
def download_report():
    student = g.current_student
    pdf_bytes = report_service.export_student_report_pdf(student["_id"])
    return Response(
        pdf_bytes,
        mimetype="application/pdf",
        headers={"Content-Disposition": f"attachment;filename=attendance_report_{student.get('roll_no', 'student')}.pdf"}
    )

# 9. Profile
@student_bp.route("/profile", methods=["GET"])
@role_required("student")
def get_profile():
    st = user_service.get_student_by_id(g.current_student["_id"])
    return ok(st)

@student_bp.route("/profile", methods=["PUT"])
@role_required("student")
def update_profile():
    data = request.get_json(silent=True) or {}
    # Allow student to update contact info
    allowed = {}
    if "phone" in data:
        allowed["phone"] = data["phone"]
    if "guardian_email" in data:
        allowed["guardian_email"] = data["guardian_email"]

    updated = user_service.update_student(g.current_student["_id"], allowed)
    return ok(updated, "Profile updated successfully")

