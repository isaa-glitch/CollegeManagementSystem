import csv
import io
from datetime import datetime
from backend.app.core.db import get_db
from backend.app.core.security import hash_password, check_password
from backend.app.core.validators import to_object_id, serialize_doc, serialize_docs

# Users
def create_user(username, email, password, role, is_active=True, must_change_password=False):
    db = get_db()
    username = username.strip().lower()
    email = email.strip().lower()

    if db.users.find_one({"username": username}):
        raise ValueError(f"Username '{username}' is already taken")
    if db.users.find_one({"email": email}):
        raise ValueError(f"Email '{email}' is already registered")

    user_doc = {
        "username": username,
        "email": email,
        "password_hash": hash_password(password),
        "role": role,
        "is_active": is_active,
        "must_change_password": must_change_password,
        "created_at": datetime.utcnow(),
        "last_login": None
    }
    res = db.users.insert_one(user_doc)
    return res.inserted_id

def authenticate(login_id, password):
    db = get_db()
    login_id = login_id.strip().lower()
    user = db.users.find_one({"$or": [{"username": login_id}, {"email": login_id}]})
    if not user:
        return None, "Invalid username or password"
    if not user.get("is_active", True):
        return None, "Account is deactivated. Contact administrator."
    if not check_password(password, user["password_hash"]):
        return None, "Invalid username or password"

    db.users.update_one({"_id": user["_id"]}, {"$set": {"last_login": datetime.utcnow()}})
    return user, None

def get_user_by_id(user_id):
    db = get_db()
    user = db.users.find_one({"_id": to_object_id(user_id)}, {"password_hash": 0})
    return serialize_doc(user)

def change_password(user_id, old_password, new_password):
    db = get_db()
    user = db.users.find_one({"_id": to_object_id(user_id)})
    if not user:
        raise ValueError("User not found")
    if not check_password(old_password, user["password_hash"]):
        raise ValueError("Current password is incorrect")
    if len(new_password) < 6:
        raise ValueError("New password must be at least 6 characters")

    db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {
            "password_hash": hash_password(new_password),
            "must_change_password": False,
            "updated_at": datetime.utcnow()
        }}
    )
    return True

def reset_password(user_id, new_password="Password@123"):
    db = get_db()
    user = db.users.find_one({"_id": to_object_id(user_id)})
    if not user:
        raise ValueError("User not found")
    db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {
            "password_hash": hash_password(new_password),
            "must_change_password": True,
            "updated_at": datetime.utcnow()
        }}
    )
    return True

def toggle_user_status(user_id, is_active):
    db = get_db()
    db.users.update_one({"_id": to_object_id(user_id)}, {"$set": {"is_active": bool(is_active)}})
    return True

# Teachers
def list_teachers():
    db = get_db()
    teachers = list(db.teachers.find().sort("name", 1))
    user_ids = [t["user_id"] for t in teachers if "user_id" in t]
    users = {str(u["_id"]): u for u in db.users.find({"_id": {"$in": user_ids}})}

    for t in teachers:
        uid = str(t.get("user_id"))
        u = users.get(uid, {})
        t["email"] = u.get("email", "")
        t["username"] = u.get("username", "")
        t["is_active"] = u.get("is_active", True)
        t["must_change_password"] = u.get("must_change_password", False)

    return serialize_docs(teachers)

def create_teacher(user_data, teacher_data):
    db = get_db()
    emp_code = teacher_data.get("employee_code", "").strip().upper()
    if not emp_code:
        raise ValueError("Employee code is required")
    if db.teachers.find_one({"employee_code": emp_code}):
        raise ValueError(f"Employee code '{emp_code}' is already registered")

    user_id = create_user(
        username=user_data.get("username"),
        email=user_data.get("email"),
        password=user_data.get("password", "Teacher@123"),
        role="teacher",
        must_change_password=True
    )

    teacher_doc = {
        "user_id": user_id,
        "employee_code": emp_code,
        "name": teacher_data.get("name", "").strip(),
        "department": teacher_data.get("department", "").strip(),
        "phone": teacher_data.get("phone", "").strip(),
        "created_at": datetime.utcnow()
    }
    res = db.teachers.insert_one(teacher_doc)
    return str(res.inserted_id)

def update_teacher(teacher_id, teacher_data):
    db = get_db()
    tid = to_object_id(teacher_id)
    teacher = db.teachers.find_one({"_id": tid})
    if not teacher:
        raise ValueError("Teacher not found")

    t_updates = {}
    if "name" in teacher_data:
        t_updates["name"] = teacher_data["name"].strip()
    if "department" in teacher_data:
        t_updates["department"] = teacher_data["department"].strip()
    if "phone" in teacher_data:
        t_updates["phone"] = teacher_data["phone"].strip()

    if t_updates:
        db.teachers.update_one({"_id": tid}, {"$set": t_updates})

    # Update associated user email if provided
    if "email" in teacher_data and teacher.get("user_id"):
        db.users.update_one({"_id": teacher["user_id"]}, {"$set": {"email": teacher_data["email"].strip().lower()}})

    return get_teacher_by_id(teacher_id)

def get_teacher_by_id(teacher_id):
    db = get_db()
    t = db.teachers.find_one({"_id": to_object_id(teacher_id)})
    if t and "user_id" in t:
        u = db.users.find_one({"_id": t["user_id"]})
        if u:
            t["email"] = u.get("email")
            t["username"] = u.get("username")
            t["is_active"] = u.get("is_active")
    return serialize_doc(t)

# Students
def list_students(course_id=None, section_id=None, semester=None, search=None):
    db = get_db()
    query = {}
    if course_id:
        query["course_id"] = to_object_id(course_id)
    if section_id:
        query["section_id"] = to_object_id(section_id)
    if semester:
        query["semester"] = int(semester)
    if search:
        s = search.strip()
        query["$or"] = [
            {"name": {"$regex": s, "$options": "i"}},
            {"roll_no": {"$regex": s, "$options": "i"}}
        ]

    students = list(db.students.find(query).sort("roll_no", 1))

    # Preload references
    user_ids = [s["user_id"] for s in students if "user_id" in s]
    users = {str(u["_id"]): u for u in db.users.find({"_id": {"$in": user_ids}})}
    courses = {str(c["_id"]): c["name"] for c in db.courses.find()}
    sections = {str(sec["_id"]): sec["name"] for sec in db.sections.find()}

    for s in students:
        uid = str(s.get("user_id"))
        cid = str(s.get("course_id"))
        sec_id = str(s.get("section_id"))

        u = users.get(uid, {})
        s["email"] = u.get("email", "")
        s["username"] = u.get("username", "")
        s["is_active"] = u.get("is_active", True)
        s["course_name"] = courses.get(cid, "N/A")
        s["section_name"] = sections.get(sec_id, "N/A")

    return serialize_docs(students)

def create_student(user_data, student_data):
    db = get_db()
    roll_no = student_data.get("roll_no", "").strip().upper()
    if not roll_no:
        raise ValueError("Roll number is required")
    if db.students.find_one({"roll_no": roll_no}):
        raise ValueError(f"Roll number '{roll_no}' already exists")

    user_id = create_user(
        username=user_data.get("username", roll_no.lower()),
        email=user_data.get("email"),
        password=user_data.get("password", "Student@123"),
        role="student",
        must_change_password=True
    )

    student_doc = {
        "user_id": user_id,
        "roll_no": roll_no,
        "name": student_data.get("name", "").strip(),
        "course_id": to_object_id(student_data.get("course_id")),
        "section_id": to_object_id(student_data.get("section_id")),
        "semester": int(student_data.get("semester", 1)),
        "phone": student_data.get("phone", "").strip(),
        "guardian_email": student_data.get("guardian_email", "").strip().lower(),
        "created_at": datetime.utcnow()
    }
    res = db.students.insert_one(student_doc)
    return str(res.inserted_id)

def update_student(student_id, student_data):
    db = get_db()
    sid = to_object_id(student_id)
    student = db.students.find_one({"_id": sid})
    if not student:
        raise ValueError("Student not found")

    s_updates = {}
    for field in ["name", "phone", "guardian_email"]:
        if field in student_data:
            s_updates[field] = str(student_data[field]).strip()
    if "semester" in student_data:
        s_updates["semester"] = int(student_data["semester"])
    if "course_id" in student_data:
        s_updates["course_id"] = to_object_id(student_data["course_id"])
    if "section_id" in student_data:
        s_updates["section_id"] = to_object_id(student_data["section_id"])

    if s_updates:
        db.students.update_one({"_id": sid}, {"$set": s_updates})

    if "email" in student_data and student.get("user_id"):
        db.users.update_one({"_id": student["user_id"]}, {"$set": {"email": student_data["email"].strip().lower()}})

    return get_student_by_id(student_id)

def get_student_by_id(student_id):
    db = get_db()
    s = db.students.find_one({"_id": to_object_id(student_id)})
    if not s:
        return None
    if "user_id" in s:
        u = db.users.find_one({"_id": s["user_id"]})
        if u:
            s["email"] = u.get("email")
            s["username"] = u.get("username")
            s["is_active"] = u.get("is_active")
    if "course_id" in s:
        c = db.courses.find_one({"_id": s["course_id"]})
        s["course_name"] = c["name"] if c else "N/A"
    if "section_id" in s:
        sec = db.sections.find_one({"_id": s["section_id"]})
        s["section_name"] = sec["name"] if sec else "N/A"
    return serialize_doc(s)

def bulk_import_students_csv(csv_content):
    """
    Parses CSV with columns:
    roll_no, name, email, username, course_name, section_name, semester, phone, guardian_email
    """
    db = get_db()
    f = io.StringIO(csv_content)
    reader = csv.DictReader(f)

    # Cache courses and sections
    course_cache = {c["name"].lower(): c["_id"] for c in db.courses.find()}
    section_cache = {f"{str(s['course_id'])}_{s['semester']}_{s['name'].lower()}": s["_id"] for s in db.sections.find()}

    imported_count = 0
    skipped = []

    for idx, row in enumerate(reader, start=2):
        roll_no = row.get("roll_no", "").strip().upper()
        name = row.get("name", "").strip()
        email = row.get("email", "").strip().lower()
        username = row.get("username", "").strip().lower() or roll_no.lower()
        course_name = row.get("course_name", "").strip()
        section_name = row.get("section_name", "").strip()
        semester = row.get("semester", "1").strip()
        phone = row.get("phone", "").strip()
        guardian_email = row.get("guardian_email", "").strip().lower()

        if not roll_no or not name or not email or not course_name or not section_name:
            skipped.append({"row": idx, "roll_no": roll_no, "reason": "Missing required fields (roll_no, name, email, course, section)"})
            continue

        cid = course_cache.get(course_name.lower())
        if not cid:
            skipped.append({"row": idx, "roll_no": roll_no, "reason": f"Course '{course_name}' not found"})
            continue

        sec_key = f"{str(cid)}_{semester}_{section_name.lower()}"
        sec_id = section_cache.get(sec_key)
        if not sec_id:
            # Try to find section just by course and name
            sec_doc = db.sections.find_one({"course_id": cid, "name": {"$regex": f"^{section_name}$", "$options": "i"}})
            if sec_doc:
                sec_id = sec_doc["_id"]
            else:
                skipped.append({"row": idx, "roll_no": roll_no, "reason": f"Section '{section_name}' not found for course {course_name}"})
                continue

        # Check existing roll_no or email
        if db.students.find_one({"roll_no": roll_no}):
            skipped.append({"row": idx, "roll_no": roll_no, "reason": "Roll number already exists"})
            continue
        if db.users.find_one({"$or": [{"username": username}, {"email": email}]}):
            skipped.append({"row": idx, "roll_no": roll_no, "reason": f"Username '{username}' or email '{email}' already registered"})
            continue

        try:
            create_student(
                user_data={"username": username, "email": email, "password": f"{roll_no}@123"},
                student_data={
                    "roll_no": roll_no,
                    "name": name,
                    "course_id": cid,
                    "section_id": sec_id,
                    "semester": int(semester),
                    "phone": phone,
                    "guardian_email": guardian_email
                }
            )
            imported_count += 1
        except Exception as e:
            skipped.append({"row": idx, "roll_no": roll_no, "reason": str(e)})

    return {"imported": imported_count, "skipped_count": len(skipped), "skipped": skipped}

