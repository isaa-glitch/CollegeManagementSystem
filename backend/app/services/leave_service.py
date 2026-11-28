from datetime import datetime
from backend.app.core.db import get_db
from backend.app.core.validators import to_object_id, serialize_doc, serialize_docs
from backend.app.services.audit_service import log_action

def apply_leave(student_id, from_date, to_date, reason):
    db = get_db()
    sid = to_object_id(student_id)
    student = db.students.find_one({"_id": sid})
    if not student:
        raise ValueError("Student not found")

    if not from_date or not to_date or not reason:
        raise ValueError("From date, to date, and reason are required")

    now = datetime.utcnow()
    doc = {
        "student_id": sid,
        "from_date": str(from_date),
        "to_date": str(to_date),
        "reason": reason.strip(),
        "status": "pending",  # pending, approved, rejected
        "reviewed_by": None,
        "review_note": "",
        "created_at": now,
        "updated_at": now
    }
    res = db.leave_requests.insert_one(doc)
    return str(res.inserted_id)

def get_student_leaves(student_id):
    db = get_db()
    sid = to_object_id(student_id)
    leaves = list(db.leave_requests.find({"student_id": sid}).sort("created_at", -1))

    # Preload reviewers
    reviewer_ids = [l["reviewed_by"] for l in leaves if l.get("reviewed_by")]
    teachers = {str(t["user_id"]): t["name"] for t in db.teachers.find({"user_id": {"$in": reviewer_ids}})}

    for l in leaves:
        rid_str = str(l.get("reviewed_by"))
        l["reviewer_name"] = teachers.get(rid_str, "Teacher / Admin" if l.get("reviewed_by") else "Pending")

    return serialize_docs(leaves)

def get_teacher_leaves(teacher_id):
    db = get_db()
    tid = to_object_id(teacher_id)

    # Find all sections taught by this teacher
    assignments = list(db.assignments.find({"teacher_id": tid}))
    section_ids = list(set([a["section_id"] for a in assignments]))

    # Find all students in these sections
    students = list(db.students.find({"section_id": {"$in": section_ids}}))
    student_map = {str(s["_id"]): s for s in students}

    student_oids = [s["_id"] for s in students]
    leaves = list(db.leave_requests.find({"student_id": {"$in": student_oids}}).sort("created_at", -1))

    # Preload sections
    sections = {str(sec["_id"]): sec.get("name") for sec in db.sections.find()}

    for l in leaves:
        sid_str = str(l.get("student_id"))
        st = student_map.get(sid_str, {})
        l["student_name"] = st.get("name", "Unknown")
        l["roll_no"] = st.get("roll_no", "")
        sec_id_str = str(st.get("section_id"))
        l["section_name"] = sections.get(sec_id_str, "N/A")

    return serialize_docs(leaves)

def review_leave(leave_id, reviewer_user_id, status, review_note=""):
    db = get_db()
    lid = to_object_id(leave_id)
    uid = to_object_id(reviewer_user_id)

    status = status.lower()
    if status not in ["approved", "rejected", "pending"]:
        raise ValueError("Invalid status: must be approved or rejected")

    leave = db.leave_requests.find_one({"_id": lid})
    if not leave:
        raise ValueError("Leave request not found")

    old_status = leave.get("status")
    now = datetime.utcnow()
    db.leave_requests.update_one(
        {"_id": lid},
        {"$set": {
            "status": status,
            "reviewed_by": uid,
            "review_note": review_note.strip(),
            "updated_at": now
        }}
    )

    log_action(
        user_id=uid,
        action=f"LEAVE_{status.upper()}",
        collection="leave_requests",
        doc_id=lid,
        old_value={"status": old_status},
        new_value={"status": status, "note": review_note}
    )
    return True

