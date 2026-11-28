import os
import sys
from datetime import datetime, date, timedelta

# Add the REPO ROOT (parent of backend/) to path so "backend.xxx" imports work
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.app.core.db import get_db, create_indexes
from backend.app.core.security import hash_password
from backend.app.services.user_service import create_user, create_teacher, create_student
from backend.app.services.academic_service import (
    create_course, create_section, create_subject, create_assignment
)
from backend.app.services.attendance_service import save_session
from backend.app.services.notice_service import create_notice
from backend.app.services.leave_service import apply_leave


def clear_collections(db):
    collection_names = [
        "users",
        "teachers",
        "students",
        "courses",
        "sections",
        "subjects",
        "assignments",
        "attendance_sessions",
        "leaves",
        "notices",
    ]
    existing = set(db.list_collection_names())
    for col_name in collection_names:
        if col_name in existing:
            db[col_name].delete_many({})


def seed(force=False):
    print("Connecting to database and creating indexes...")
    db = get_db()
    create_indexes(db)

    if force:
        print("Force mode enabled: clearing existing collections...")
        clear_collections(db)

    print("Checking existing data...")
    if db.users.find_one({"username": "admin"}):
        print("Database already contains admin user. Seeding skipped.")
        return

    print("Seeding initial administrator...")
    admin_id = create_user(
        username="admin",
        email="admin@college.edu",
        password="Admin@123",
        role="admin",
        must_change_password=False
    )

    print("Seeding academic courses...")
    bca_id = create_course("Bachelor of Computer Applications (BCA)", 3)
    mca_id = create_course("Master of Computer Applications (MCA)", 2)

    print("Seeding sections...")
    bca_sec_a = create_section(bca_id, 5, "Section A")
    bca_sec_b = create_section(bca_id, 5, "Section B")
    mca_sec_a = create_section(mca_id, 3, "Section A")

    print("Seeding subjects...")
    sub_web = create_subject(bca_id, 5, "BC501", "Web Technologies & React")
    sub_db = create_subject(bca_id, 5, "BC502", "Database Management Systems")
    sub_se = create_subject(bca_id, 5, "BC503", "Software Engineering")
    sub_cloud = create_subject(mca_id, 3, "MC301", "Cloud Computing & DevOps")

    print("Seeding teachers...")
    t1_id = create_teacher(
        user_data={"username": "dr.sharma", "email": "sharma@college.edu", "password": "Teacher@123"},
        teacher_data={
            "employee_code": "EMP-101",
            "name": "Dr. Rajesh Sharma",
            "department": "Computer Applications",
            "phone": "+91-9876543210"
        }
    )

    t2_id = create_teacher(
        user_data={"username": "prof.verma", "email": "verma@college.edu", "password": "Teacher@123"},
        teacher_data={
            "employee_code": "EMP-102",
            "name": "Prof. Anita Verma",
            "department": "Information Technology",
            "phone": "+91-9876543211"
        }
    )

    print("Seeding assignments...")
    assign_web_a = create_assignment(t1_id, sub_web, bca_sec_a)
    assign_se_a = create_assignment(t1_id, sub_se, bca_sec_a)
    assign_db_a = create_assignment(t2_id, sub_db, bca_sec_a)
    assign_web_b = create_assignment(t2_id, sub_web, bca_sec_b)

    print("Seeding students...")
    student_list = [
        {"roll_no": "BCA-2024-001", "name": "Rahul Sharma", "email": "rahul@college.edu", "phone": "9811122201"},
        {"roll_no": "BCA-2024-002", "name": "Priya Patel", "email": "priya@college.edu", "phone": "9811122202"},
        {"roll_no": "BCA-2024-003", "name": "Amit Kumar", "email": "amit@college.edu", "phone": "9811122203"},
        {"roll_no": "BCA-2024-004", "name": "Sneha Singh", "email": "sneha@college.edu", "phone": "9811122204"},
        {"roll_no": "BCA-2024-005", "name": "Rohan Gupta", "email": "rohan@college.edu", "phone": "9811122205"},
        {"roll_no": "BCA-2024-006", "name": "Ananya Roy", "email": "ananya@college.edu", "phone": "9811122206"},
        {"roll_no": "BCA-2024-007", "name": "Vikram Malhotra", "email": "vikram@college.edu", "phone": "9811122207"},
        {"roll_no": "BCA-2024-008", "name": "Pooja Joshi", "email": "pooja@college.edu", "phone": "9811122208"},
        {"roll_no": "BCA-2024-009", "name": "Deepak Mehta", "email": "deepak@college.edu", "phone": "9811122209"},
        {"roll_no": "BCA-2024-010", "name": "Isha Saxena", "email": "isha@college.edu", "phone": "9811122210"}
    ]

    created_student_ids = []
    for s in student_list:
        username = s["roll_no"].replace("-", "").lower()
        sid = create_student(
            user_data={"username": username, "email": s["email"], "password": "Student@123"},
            student_data={
                "roll_no": s["roll_no"],
                "name": s["name"],
                "course_id": bca_id,
                "section_id": bca_sec_a,
                "semester": 5,
                "phone": s["phone"],
                "guardian_email": f"guardian.{s['email']}"
            }
        )
        created_student_ids.append(sid)

    print("Seeding past attendance sessions...")
    # Dr. Sharma marks 5 lectures for Web Technologies
    t1_user = db.teachers.find_one({"_id": db.teachers.find_one({"employee_code": "EMP-101"})["_id"]})["user_id"]

    today = date.today()
    for i in range(5, 0, -1):
        lecture_date = (today - timedelta(days=i)).isoformat()
        records = []
        for idx, sid in enumerate(created_student_ids):
            # Deepak Mehta is frequently absent (< 75%)
            if idx == 8 and i in [1, 2, 3]:
                status = "Absent"
            # Vikram is occasionally absent
            elif idx == 6 and i in [2, 4]:
                status = "Absent"
            else:
                status = "Present"
            records.append({"student_id": sid, "status": status})

        save_session(
            assignment_id=assign_web_a,
            date_str=lecture_date,
            period=1,
            marked_by_user_id=t1_user,
            records=records
        )

    # Database Systems by Prof Anita Verma
    t2_user = db.teachers.find_one({"employee_code": "EMP-102"})["user_id"]
    for i in range(4, 0, -1):
        lecture_date = (today - timedelta(days=i)).isoformat()
        records = [{"student_id": sid, "status": "Present" if idx != 8 else "Absent"} for idx, sid in enumerate(created_student_ids)]
        save_session(
            assignment_id=assign_db_a,
            date_str=lecture_date,
            period=2,
            marked_by_user_id=t2_user,
            records=records
        )

    print("Seeding sample leave application...")
    sneha_id = created_student_ids[3]
    apply_leave(
        student_id=sneha_id,
        from_date=(today + timedelta(days=2)).isoformat(),
        to_date=(today + timedelta(days=4)).isoformat(),
        reason="Family wedding out of town. Medical certificate attached if required."
    )

    print("Seeding notices...")
    create_notice(
        title="Mid-Semester Examination Schedule Announced",
        body="Mid-semester examinations will commence from next month. Attendance requirement is strictly 75%. Defaulters will need prior approval.",
        posted_by_user_id=admin_id,
        audience="all"
    )
    create_notice(
        title="React & Node Lab Project Guidelines",
        body="Students of BCA Section A must submit their repository links by Friday 5:00 PM on the portal.",
        posted_by_user_id=t1_user,
        audience="section",
        section_id=bca_sec_a
    )
    create_notice(
        title="Faculty Academic Review Meeting",
        body="All department heads and teaching faculty are requested to attend the monthly review in Conference Hall 1.",
        posted_by_user_id=admin_id,
        audience="teachers"
    )

    print("\n" + "="*50)
    print("Database seeding completed successfully!")
    print("Default Test Accounts:")
    print("1. Admin:   admin / Admin@123")
    print("2. Teacher: dr.sharma / Teacher@123 (Dr. Rajesh Sharma)")
    print("3. Teacher: prof.verma / Teacher@123 (Prof. Anita Verma)")
    print("4. Student: bca2024010 / Student@123 (Isha Saxena)")
    print("5. Student: bca2024009 / Student@123 (Deepak Mehta - Defaulter < 75%)")
    print("="*50 + "\n")


if __name__ == "__main__":
    seed(force="--force" in sys.argv)