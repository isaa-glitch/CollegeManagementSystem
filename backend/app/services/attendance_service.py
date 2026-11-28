import math
from datetime import datetime, date, timedelta
from backend.app.core.db import get_db
from backend.app.core.validators import to_object_id, serialize_doc, serialize_docs
from backend.app.services.audit_service import log_action

def get_settings():
    db = get_db()
    s = db.settings.find_one({})
    if not s:
        return {"min_attendance_percent": 75.0, "teacher_edit_window_hours": 24, "academic_year": "2026-2027"}
    return s

def save_session(assignment_id, date_str, period, marked_by_user_id, records):
    """
    records: list of {"student_id": "...", "status": "Present" | "Absent"}
    """
    db = get_db()
    aid = to_object_id(assignment_id)
    uid = to_object_id(marked_by_user_id)

    assignment = db.assignments.find_one({"_id": aid})
    if not assignment:
        raise ValueError("Assignment not found")

    existing = db.attendance_sessions.find_one({
        "assignment_id": aid,
        "date": date_str,
        "period": int(period)
    })
    if existing:
        raise ValueError(f"Attendance for this assignment on {date_str} (Period {period}) is already marked. Use edit session.")

    formatted_records = []
    for r in records:
        sid = to_object_id(r.get("student_id"))
        status = r.get("status", "Present").capitalize()
        if status not in ["Present", "Absent"]:
            status = "Present"
        formatted_records.append({"student_id": sid, "status": status})

    now = datetime.utcnow()
    doc = {
        "assignment_id": aid,
        "date": date_str,
        "period": int(period),
        "marked_by": uid,
        "records": formatted_records,
        "created_at": now,
        "updated_at": now
    }
    res = db.attendance_sessions.insert_one(doc)
    session_id = res.inserted_id

    # Log action
    present_cnt = sum(1 for r in formatted_records if r["status"] == "Present")
    log_action(
        user_id=uid,
        action="CREATE_ATTENDANCE",
        collection="attendance_sessions",
        doc_id=session_id,
        new_value={"date": date_str, "period": period, "total": len(formatted_records), "present": present_cnt}
    )

    return str(session_id)

def edit_session(session_id, user_id, user_role, records, reason=""):
    db = get_db()
    sid = to_object_id(session_id)
    session = db.attendance_sessions.find_one({"_id": sid})
    if not session:
        raise ValueError("Attendance session not found")

    settings = get_settings()
    window_hours = settings.get("teacher_edit_window_hours", 24)

    # Check edit window for teachers
    if user_role == "teacher":
        created_at = session.get("created_at", datetime.utcnow())
        elapsed_hours = (datetime.utcnow() - created_at).total_seconds() / 3600.0
        if elapsed_hours > window_hours:
            raise ValueError(f"Edit window closed ({window_hours} hours passed). Please request an Admin correction.")

    old_records = session.get("records", [])

    formatted_records = []
    for r in records:
        stud_id = to_object_id(r.get("student_id"))
        status = r.get("status", "Present").capitalize()
        if status not in ["Present", "Absent"]:
            status = "Present"
        formatted_records.append({"student_id": stud_id, "status": status})

    now = datetime.utcnow()
    db.attendance_sessions.update_one(
        {"_id": sid},
        {"$set": {
            "records": formatted_records,
            "updated_at": now,
            "last_edited_by": to_object_id(user_id)
        }}
    )

    # Log audit
    log_action(
        user_id=user_id,
        action="CORRECT_ATTENDANCE" if user_role == "admin" else "EDIT_ATTENDANCE",
        collection="attendance_sessions",
        doc_id=sid,
        old_value={"records_count": len(old_records), "reason": reason},
        new_value={"records_count": len(formatted_records), "reason": reason}
    )
    return True

def get_session(session_id):
    db = get_db()
    s = db.attendance_sessions.find_one({"_id": to_object_id(session_id)})
    if not s:
        return None

    # Enrich with assignment and students
    assignment = db.assignments.find_one({"_id": s["assignment_id"]})
    if assignment:
        sub = db.subjects.find_one({"_id": assignment["subject_id"]})
        sec = db.sections.find_one({"_id": assignment["section_id"]})
        s["subject_name"] = sub["name"] if sub else "N/A"
        s["subject_code"] = sub["code"] if sub else "N/A"
        s["section_name"] = sec["name"] if sec else "N/A"

    # Preload student info
    student_ids = [r["student_id"] for r in s.get("records", [])]
    students = {str(st["_id"]): st for st in db.students.find({"_id": {"$in": student_ids}})}

    enriched_records = []
    for r in s.get("records", []):
        sid_str = str(r["student_id"])
        st = students.get(sid_str, {})
        enriched_records.append({
            "student_id": sid_str,
            "roll_no": st.get("roll_no", ""),
            "name": st.get("name", "Unknown"),
            "status": r.get("status", "Absent")
        })

    s["records"] = enriched_records
    return serialize_doc(s)

def get_history(teacher_id=None, assignment_id=None, date_from=None, date_to=None):
    db = get_db()
    query = {}

    if assignment_id:
        query["assignment_id"] = to_object_id(assignment_id)
    elif teacher_id:
        assignments = list(db.assignments.find({"teacher_id": to_object_id(teacher_id)}))
        query["assignment_id"] = {"$in": [a["_id"] for a in assignments]}

    if date_from or date_to:
        d_query = {}
        if date_from:
            d_query["$gte"] = str(date_from)
        if date_to:
            d_query["$lte"] = str(date_to)
        query["date"] = d_query

    sessions = list(db.attendance_sessions.find(query).sort([("date", -1), ("period", -1)]))

    # Preload metadata
    assignments = {str(a["_id"]): a for a in db.assignments.find()}
    subjects = {str(s["_id"]): s for s in db.subjects.find()}
    sections = {str(sec["_id"]): sec for sec in db.sections.find()}

    settings = get_settings()
    window_hours = settings.get("teacher_edit_window_hours", 24)

    for s in sessions:
        aid_str = str(s.get("assignment_id"))
        a = assignments.get(aid_str, {})
        sub = subjects.get(str(a.get("subject_id")), {})
        sec = sections.get(str(a.get("section_id")), {})

        s["subject_name"] = sub.get("name", "N/A")
        s["subject_code"] = sub.get("code", "")
        s["section_name"] = sec.get("name", "N/A")
        s["semester"] = sec.get("semester", "")

        records = s.get("records", [])
        total = len(records)
        present = sum(1 for r in records if r.get("status") == "Present")
        s["total_students"] = total
        s["present_count"] = present
        s["absent_count"] = total - present
        s["percentage"] = round((present / total * 100), 1) if total > 0 else 0

        created = s.get("created_at", datetime.utcnow())
        elapsed = (datetime.utcnow() - created).total_seconds() / 3600.0
        s["can_edit"] = elapsed <= window_hours

    return serialize_docs(sessions)

def get_class_report(assignment_id):
    db = get_db()
    aid = to_object_id(assignment_id)
    assignment = db.assignments.find_one({"_id": aid})
    if not assignment:
        raise ValueError("Assignment not found")

    sec = db.sections.find_one({"_id": assignment["section_id"]})
    sub = db.subjects.find_one({"_id": assignment["subject_id"]})
    teacher = db.teachers.find_one({"_id": assignment["teacher_id"]})

    students = list(db.students.find({"section_id": assignment["section_id"]}).sort("roll_no", 1))
    sessions = list(db.attendance_sessions.find({"assignment_id": aid}).sort("date", 1))

    total_lectures = len(sessions)
    student_stats = []

    settings = get_settings()
    min_pct = settings.get("min_attendance_percent", 75.0)

    for st in students:
        sid = st["_id"]
        attended = 0
        for sess in sessions:
            for r in sess.get("records", []):
                if str(r.get("student_id")) == str(sid) and r.get("status") == "Present":
                    attended += 1
                    break

        pct = round((attended / total_lectures * 100), 1) if total_lectures > 0 else 0.0
        absent = total_lectures - attended

        # Calculate shortfall or safe margin
        classes_needed = 0
        safe_misses = 0
        t_target = min_pct / 100.0
        if total_lectures > 0:
            if pct < min_pct:
                # Need (attended + X) / (total + X) >= t_target => X >= (t_target * total - attended) / (1 - t_target)
                if t_target < 1.0:
                    needed = (t_target * total_lectures - attended) / (1.0 - t_target)
                    classes_needed = max(0, math.ceil(needed))
                else:
                    classes_needed = 0
            else:
                # Safe misses: attended / (total + M) >= t_target => M <= (attended / t_target) - total
                if t_target > 0:
                    margin = (attended / t_target) - total_lectures
                    safe_misses = max(0, math.floor(margin))

        student_stats.append({
            "student_id": str(st["_id"]),
            "roll_no": st.get("roll_no"),
            "name": st.get("name"),
            "phone": st.get("phone", ""),
            "guardian_email": st.get("guardian_email", ""),
            "attended": attended,
            "absent": absent,
            "total_classes": total_lectures,
            "percentage": pct,
            "is_defaulter": pct < min_pct if total_lectures > 0 else False,
            "classes_needed": classes_needed,
            "safe_misses": safe_misses
        })

    class_avg = round(sum(s["percentage"] for s in student_stats) / len(student_stats), 1) if student_stats else 0.0

    return {
        "assignment": {
            "id": str(aid),
            "subject_name": sub.get("name", "N/A") if sub else "N/A",
            "subject_code": sub.get("code", "") if sub else "",
            "section_name": sec.get("name", "N/A") if sec else "N/A",
            "semester": sec.get("semester", "") if sec else "",
            "teacher_name": teacher.get("name", "N/A") if teacher else "N/A"
        },
        "total_lectures": total_lectures,
        "class_average": class_avg,
        "min_attendance_percent": min_pct,
        "students": student_stats
    }

def get_defaulters(min_percent=None, course_id=None, section_id=None):
    db = get_db()
    if min_percent is None:
        settings = get_settings()
        min_percent = settings.get("min_attendance_percent", 75.0)
    else:
        min_percent = float(min_percent)

    query = {}
    if course_id:
        query["course_id"] = to_object_id(course_id)
    if section_id:
        query["section_id"] = to_object_id(section_id)

    students = list(db.students.find(query).sort("roll_no", 1))
    sections = {str(sec["_id"]): sec for sec in db.sections.find()}
    courses = {str(c["_id"]): c["name"] for c in db.courses.find()}

    # All sessions
    all_sessions = list(db.attendance_sessions.find())

    # Precompute student attended / total across all sessions
    student_records = {str(s["_id"]): {"attended": 0, "total": 0} for s in students}

    for sess in all_sessions:
        for r in sess.get("records", []):
            sid_str = str(r.get("student_id"))
            if sid_str in student_records:
                student_records[sid_str]["total"] += 1
                if r.get("status") == "Present":
                    student_records[sid_str]["attended"] += 1

    defaulters = []
    t_target = min_percent / 100.0

    for st in students:
        sid_str = str(st["_id"])
        stats = student_records[sid_str]
        tot = stats["total"]
        att = stats["attended"]

        if tot == 0:
            continue

        pct = round((att / tot * 100), 1)
        if pct < min_percent:
            sec = sections.get(str(st.get("section_id")), {})
            cid = str(st.get("course_id"))

            classes_needed = 0
            if t_target < 1.0:
                needed = (t_target * tot - att) / (1.0 - t_target)
                classes_needed = max(0, math.ceil(needed))

            defaulters.append({
                "student_id": sid_str,
                "roll_no": st.get("roll_no"),
                "name": st.get("name"),
                "phone": st.get("phone", ""),
                "guardian_email": st.get("guardian_email", ""),
                "course_name": courses.get(cid, "N/A"),
                "section_name": sec.get("name", "N/A"),
                "semester": sec.get("semester", ""),
                "attended": att,
                "total": tot,
                "percentage": pct,
                "shortfall": round(min_percent - pct, 1),
                "classes_needed": classes_needed
            })

    return defaulters

def get_student_summary(student_id):
    db = get_db()
    sid = to_object_id(student_id)
    student = db.students.find_one({"_id": sid})
    if not student:
        raise ValueError("Student not found")

    settings = get_settings()
    min_pct = settings.get("min_attendance_percent", 75.0)

    # Find all sessions that contain this student
    sessions = list(db.attendance_sessions.find({"records.student_id": sid}))
    total_lectures = len(sessions)
    attended = 0

    for sess in sessions:
        for r in sess.get("records", []):
            if str(r.get("student_id")) == str(sid) and r.get("status") == "Present":
                attended += 1
                break

    overall_pct = round((attended / total_lectures * 100), 1) if total_lectures > 0 else 100.0
    absent = total_lectures - attended

    # Classes needed or safe misses
    t_target = min_pct / 100.0
    classes_needed = 0
    safe_misses = 0
    if total_lectures > 0:
        if overall_pct < min_pct and t_target < 1.0:
            needed = (t_target * total_lectures - attended) / (1.0 - t_target)
            classes_needed = max(0, math.ceil(needed))
        elif overall_pct >= min_pct and t_target > 0:
            margin = (attended / t_target) - total_lectures
            safe_misses = max(0, math.floor(margin))

    # Course & Section
    course = db.courses.find_one({"_id": student.get("course_id")})
    section = db.sections.find_one({"_id": student.get("section_id")})

    return {
        "student": {
            "id": str(sid),
            "roll_no": student.get("roll_no"),
            "name": student.get("name"),
            "course_name": course.get("name", "N/A") if course else "N/A",
            "section_name": section.get("name", "N/A") if section else "N/A",
            "semester": student.get("semester", 1)
        },
        "total_lectures": total_lectures,
        "attended": attended,
        "absent": absent,
        "percentage": overall_pct,
        "min_attendance_percent": min_pct,
        "is_defaulter": overall_pct < min_pct if total_lectures > 0 else False,
        "classes_needed": classes_needed,
        "safe_misses": safe_misses
    }

def get_student_subjects(student_id):
    db = get_db()
    sid = to_object_id(student_id)
    student = db.students.find_one({"_id": sid})
    if not student:
        raise ValueError("Student not found")

    sec_id = student.get("section_id")
    # All assignments for this section
    assignments = list(db.assignments.find({"section_id": sec_id}))
    settings = get_settings()
    min_pct = settings.get("min_attendance_percent", 75.0)

    subjects_data = []
    for a in assignments:
        aid = a["_id"]
        sub = db.subjects.find_one({"_id": a["subject_id"]})
        teacher = db.teachers.find_one({"_id": a["teacher_id"]})

        sessions = list(db.attendance_sessions.find({"assignment_id": aid, "records.student_id": sid}))
        total = len(sessions)
        attended = 0

        for s in sessions:
            for r in s.get("records", []):
                if str(r.get("student_id")) == str(sid) and r.get("status") == "Present":
                    attended += 1
                    break

        pct = round((attended / total * 100), 1) if total > 0 else 0.0

        # Classes needed
        t_target = min_pct / 100.0
        classes_needed = 0
        safe_misses = 0
        if total > 0:
            if pct < min_pct and t_target < 1.0:
                needed = (t_target * total - attended) / (1.0 - t_target)
                classes_needed = max(0, math.ceil(needed))
            elif pct >= min_pct and t_target > 0:
                safe_misses = max(0, math.floor((attended / t_target) - total))

        subjects_data.append({
            "assignment_id": str(aid),
            "subject_id": str(a["subject_id"]),
            "subject_name": sub.get("name", "N/A") if sub else "N/A",
            "subject_code": sub.get("code", "") if sub else "",
            "teacher_name": teacher.get("name", "N/A") if teacher else "N/A",
            "total_classes": total,
            "attended": attended,
            "absent": total - attended,
            "percentage": pct,
            "is_defaulter": pct < min_pct if total > 0 else False,
            "classes_needed": classes_needed,
            "safe_misses": safe_misses
        })

    return subjects_data

def get_student_subject_detail(student_id, subject_id):
    db = get_db()
    sid = to_object_id(student_id)
    sub_id = to_object_id(subject_id)
    student = db.students.find_one({"_id": sid})
    sub = db.subjects.find_one({"_id": sub_id})
    if not student or not sub:
        raise ValueError("Student or subject not found")

    assignment = db.assignments.find_one({"subject_id": sub_id, "section_id": student.get("section_id")})
    if not assignment:
        return {
            "subject": serialize_doc(sub),
            "total_classes": 0,
            "attended": 0,
            "absent": 0,
            "percentage": 0,
            "classes_needed": 0,
            "records": []
        }

    sessions = list(db.attendance_sessions.find({"assignment_id": assignment["_id"]}).sort([("date", -1), ("period", -1)]))
    history = []
    attended = 0
    total = len(sessions)

    for sess in sessions:
        st_status = "Absent"
        for r in sess.get("records", []):
            if str(r.get("student_id")) == str(sid):
                st_status = r.get("status", "Absent")
                break
        if st_status == "Present":
            attended += 1

        history.append({
            "session_id": str(sess["_id"]),
            "date": sess.get("date"),
            "period": sess.get("period"),
            "status": st_status
        })

    pct = round((attended / total * 100), 1) if total > 0 else 0.0
    settings = get_settings()
    min_pct = settings.get("min_attendance_percent", 75.0)
    t_target = min_pct / 100.0

    classes_needed = 0
    safe_misses = 0
    if total > 0:
        if pct < min_pct and t_target < 1.0:
            needed = (t_target * total - attended) / (1.0 - t_target)
            classes_needed = max(0, math.ceil(needed))
        elif pct >= min_pct and t_target > 0:
            safe_misses = max(0, math.floor((attended / t_target) - total))

    teacher = db.teachers.find_one({"_id": assignment["teacher_id"]})

    return {
        "subject": {
            "id": str(sub["_id"]),
            "name": sub.get("name"),
            "code": sub.get("code"),
            "teacher_name": teacher.get("name") if teacher else "N/A"
        },
        "total_classes": total,
        "attended": attended,
        "absent": total - attended,
        "percentage": pct,
        "is_defaulter": pct < min_pct if total > 0 else False,
        "classes_needed": classes_needed,
        "safe_misses": safe_misses,
        "min_attendance_percent": min_pct,
        "records": history
    }

def get_student_calendar(student_id, year=None, month=None):
    db = get_db()
    sid = to_object_id(student_id)

    today = date.today()
    if not year:
        year = today.year
    if not month:
        month = today.month

    # Format prefix YYYY-MM
    prefix = f"{int(year):04d}-{int(month):02d}"

    sessions = list(db.attendance_sessions.find({
        "records.student_id": sid,
        "date": {"$regex": f"^{prefix}"}
    }).sort("date", 1))

    # Preload subjects
    assignments = {str(a["_id"]): a for a in db.assignments.find()}
    subjects = {str(s["_id"]): s for s in db.subjects.find()}

    # Group by date
    days_map = {}
    for sess in sessions:
        d = sess.get("date")
        if d not in days_map:
            days_map[d] = {"date": d, "total": 0, "present": 0, "absent": 0, "lectures": []}

        st_status = "Absent"
        for r in sess.get("records", []):
            if str(r.get("student_id")) == str(sid):
                st_status = r.get("status", "Absent")
                break

        days_map[d]["total"] += 1
        if st_status == "Present":
            days_map[d]["present"] += 1
        else:
            days_map[d]["absent"] += 1

        a = assignments.get(str(sess.get("assignment_id")), {})
        sub = subjects.get(str(a.get("subject_id")), {})

        days_map[d]["lectures"].append({
            "period": sess.get("period"),
            "subject_name": sub.get("name", "N/A"),
            "subject_code": sub.get("code", ""),
            "status": st_status
        })

    # Status summary per day: "All Present", "Partial", "All Absent"
    for d, info in days_map.items():
        if info["present"] == info["total"]:
            info["day_status"] = "Present"
        elif info["present"] == 0:
            info["day_status"] = "Absent"
        else:
            info["day_status"] = "Partial"

    return {
        "year": int(year),
        "month": int(month),
        "days": days_map
    }

