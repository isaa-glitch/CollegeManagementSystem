from backend.app.core.db import get_db
from backend.app.core.validators import to_object_id, serialize_doc, serialize_docs

# Courses
def list_courses():
    db = get_db()
    courses = list(db.courses.find().sort("name", 1))
    return serialize_docs(courses)

def create_course(name, duration_years):
    db = get_db()
    existing = db.courses.find_one({"name": {"$regex": f"^{name.strip()}$", "$options": "i"}})
    if existing:
        raise ValueError(f"Course '{name}' already exists")
    result = db.courses.insert_one({
        "name": name.strip(),
        "duration_years": int(duration_years)
    })
    return str(result.inserted_id)

def get_course(course_id):
    db = get_db()
    course = db.courses.find_one({"_id": to_object_id(course_id)})
    return serialize_doc(course)

def update_course(course_id, data):
    db = get_db()
    update_fields = {}
    if "name" in data:
        update_fields["name"] = data["name"].strip()
    if "duration_years" in data:
        update_fields["duration_years"] = int(data["duration_years"])
    db.courses.update_one({"_id": to_object_id(course_id)}, {"$set": update_fields})
    return get_course(course_id)

# Sections
def list_sections(course_id=None, semester=None):
    db = get_db()
    query = {}
    if course_id:
        query["course_id"] = to_object_id(course_id)
    if semester:
        query["semester"] = int(semester)
    sections = list(db.sections.find(query).sort("name", 1))

    # Enrich with course name
    course_map = {str(c["_id"]): c["name"] for c in db.courses.find()}
    for s in sections:
        cid_str = str(s.get("course_id"))
        s["course_name"] = course_map.get(cid_str, "N/A")

    return serialize_docs(sections)

def create_section(course_id, semester, name):
    db = get_db()
    cid = to_object_id(course_id)
    existing = db.sections.find_one({"course_id": cid, "semester": int(semester), "name": {"$regex": f"^{name.strip()}$", "$options": "i"}})
    if existing:
        raise ValueError(f"Section '{name}' already exists for this course and semester")
    result = db.sections.insert_one({
        "course_id": cid,
        "semester": int(semester),
        "name": name.strip()
    })
    return str(result.inserted_id)

def get_section(section_id):
    db = get_db()
    sec = db.sections.find_one({"_id": to_object_id(section_id)})
    if sec and "course_id" in sec:
        c = db.courses.find_one({"_id": sec["course_id"]})
        sec["course_name"] = c["name"] if c else "N/A"
    return serialize_doc(sec)

# Subjects
def list_subjects(course_id=None, semester=None):
    db = get_db()
    query = {}
    if course_id:
        query["course_id"] = to_object_id(course_id)
    if semester:
        query["semester"] = int(semester)
    subjects = list(db.subjects.find(query).sort("code", 1))

    course_map = {str(c["_id"]): c["name"] for c in db.courses.find()}
    for sub in subjects:
        cid_str = str(sub.get("course_id"))
        sub["course_name"] = course_map.get(cid_str, "N/A")

    return serialize_docs(subjects)

def create_subject(course_id, semester, code, name):
    db = get_db()
    cid = to_object_id(course_id)
    existing = db.subjects.find_one({"code": code.strip().upper()})
    if existing:
        raise ValueError(f"Subject with code '{code}' already exists")
    result = db.subjects.insert_one({
        "course_id": cid,
        "semester": int(semester),
        "code": code.strip().upper(),
        "name": name.strip()
    })
    return str(result.inserted_id)

def get_subject(subject_id):
    db = get_db()
    sub = db.subjects.find_one({"_id": to_object_id(subject_id)})
    if sub and "course_id" in sub:
        c = db.courses.find_one({"_id": sub["course_id"]})
        sub["course_name"] = c["name"] if c else "N/A"
    return serialize_doc(sub)

# Assignments
def list_assignments(teacher_id=None, section_id=None, subject_id=None):
    db = get_db()
    query = {}
    if teacher_id:
        query["teacher_id"] = to_object_id(teacher_id)
    if section_id:
        query["section_id"] = to_object_id(section_id)
    if subject_id:
        query["subject_id"] = to_object_id(subject_id)

    assignments = list(db.assignments.find(query))

    # Preload entities for enrichment
    teachers = {str(t["_id"]): t for t in db.teachers.find()}
    subjects = {str(s["_id"]): s for s in db.subjects.find()}
    sections = {str(sec["_id"]): sec for sec in db.sections.find()}
    courses = {str(c["_id"]): c["name"] for c in db.courses.find()}

    for a in assignments:
        tid = str(a.get("teacher_id"))
        sub_id = str(a.get("subject_id"))
        sec_id = str(a.get("section_id"))

        t = teachers.get(tid, {})
        sub = subjects.get(sub_id, {})
        sec = sections.get(sec_id, {})

        a["teacher_name"] = t.get("name", "Unknown")
        a["teacher_employee_code"] = t.get("employee_code", "")
        a["subject_name"] = sub.get("name", "Unknown")
        a["subject_code"] = sub.get("code", "")
        a["section_name"] = sec.get("name", "Unknown")
        a["semester"] = sec.get("semester", "")
        cid_str = str(sec.get("course_id", ""))
        a["course_name"] = courses.get(cid_str, "")

    return serialize_docs(assignments)

def create_assignment(teacher_id, subject_id, section_id):
    db = get_db()
    tid = to_object_id(teacher_id)
    sub_id = to_object_id(subject_id)
    sec_id = to_object_id(section_id)

    # Check existence
    if not db.teachers.find_one({"_id": tid}):
        raise ValueError("Teacher not found")
    if not db.subjects.find_one({"_id": sub_id}):
        raise ValueError("Subject not found")
    if not db.sections.find_one({"_id": sec_id}):
        raise ValueError("Section not found")

    existing = db.assignments.find_one({"teacher_id": tid, "subject_id": sub_id, "section_id": sec_id})
    if existing:
        raise ValueError("This teacher is already assigned to this subject and section")

    res = db.assignments.insert_one({
        "teacher_id": tid,
        "subject_id": sub_id,
        "section_id": sec_id
    })
    return str(res.inserted_id)

def delete_assignment(assignment_id):
    db = get_db()
    db.assignments.delete_one({"_id": to_object_id(assignment_id)})
    return True

