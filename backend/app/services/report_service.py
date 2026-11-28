import io
import csv
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

from backend.app.core.db import get_db
from backend.app.core.validators import to_object_id
from backend.app.services.attendance_service import get_class_report, get_student_summary, get_student_subjects

def get_college_report():
    db = get_db()
    total_students = db.students.count_documents({})
    total_teachers = db.teachers.count_documents({})
    total_courses = db.courses.count_documents({})
    total_sections = db.sections.count_documents({})
    total_subjects = db.subjects.count_documents({})
    total_sessions = db.attendance_sessions.count_documents({})

    # Aggregate attendance percentage
    all_sessions = list(db.attendance_sessions.find({}, {"records": 1}))
    total_records = 0
    total_present = 0
    for s in all_sessions:
        for r in s.get("records", []):
            total_records += 1
            if r.get("status") == "Present":
                total_present += 1

    overall_avg = round((total_present / total_records * 100), 1) if total_records > 0 else 0.0

    return {
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_courses": total_courses,
        "total_sections": total_sections,
        "total_subjects": total_subjects,
        "total_sessions": total_sessions,
        "overall_attendance_percent": overall_avg
    }

def export_class_report_csv(assignment_id):
    report = get_class_report(assignment_id)
    output = io.StringIO()
    writer = csv.writer(output)

    # Header info
    a = report["assignment"]
    writer.writerow(["Subject", a["subject_name"], "Code", a["subject_code"]])
    writer.writerow(["Section", a["section_name"], "Semester", a["semester"]])
    writer.writerow(["Teacher", a["teacher_name"], "Total Lectures", report["total_lectures"]])
    writer.writerow(["Class Average", f"{report['class_average']}%", "Min Required", f"{report['min_attendance_percent']}%"])
    writer.writerow([])

    # Table columns
    writer.writerow(["Roll No", "Student Name", "Attended", "Absent", "Total", "Percentage (%)", "Status", "Classes Needed"])
    for s in report["students"]:
        status = "Defaulter" if s["is_defaulter"] else "OK"
        writer.writerow([
            s["roll_no"],
            s["name"],
            s["attended"],
            s["absent"],
            s["total_classes"],
            f"{s['percentage']}%",
            status,
            s["classes_needed"]
        ])

    return output.getvalue()

def export_college_report_csv():
    db = get_db()
    students = list(db.students.find().sort("roll_no", 1))
    courses = {str(c["_id"]): c["name"] for c in db.courses.find()}
    sections = {str(s["_id"]): s["name"] for s in db.sections.find()}

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["College Attendance Summary Report", f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}"])
    writer.writerow([])
    writer.writerow(["Roll No", "Name", "Course", "Section", "Semester", "Attended", "Total", "Percentage (%)", "Defaulter"])

    all_sessions = list(db.attendance_sessions.find())
    records_by_student = {str(st["_id"]): {"attended": 0, "total": 0} for st in students}
    for sess in all_sessions:
        for r in sess.get("records", []):
            sid_str = str(r.get("student_id"))
            if sid_str in records_by_student:
                records_by_student[sid_str]["total"] += 1
                if r.get("status") == "Present":
                    records_by_student[sid_str]["attended"] += 1

    for st in students:
        sid_str = str(st["_id"])
        stats = records_by_student[sid_str]
        tot = stats["total"]
        att = stats["attended"]
        pct = round((att / tot * 100), 1) if tot > 0 else 0.0

        writer.writerow([
            st.get("roll_no"),
            st.get("name"),
            courses.get(str(st.get("course_id")), "N/A"),
            sections.get(str(st.get("section_id")), "N/A"),
            st.get("semester", ""),
            att,
            tot,
            f"{pct}%",
            "Yes" if pct < 75.0 and tot > 0 else "No"
        ])

    return output.getvalue()

def export_class_report_pdf(assignment_id):
    report = get_class_report(assignment_id)
    a = report["assignment"]

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()

    elements = []
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=10
    )
    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontSize=11,
        textColor=colors.HexColor("#475569"),
        spaceAfter=15
    )

    elements.append(Paragraph("College Attendance Management Portal", title_style))
    elements.append(Paragraph(f"<b>Class Report:</b> {a['subject_name']} ({a['subject_code']}) | <b>Section:</b> {a['section_name']} (Sem {a['semester']}) | <b>Teacher:</b> {a['teacher_name']}", subtitle_style))
    elements.append(Paragraph(f"<b>Total Lectures:</b> {report['total_lectures']} | <b>Class Average:</b> {report['class_average']}% | <b>Minimum Required:</b> {report['min_attendance_percent']}%", subtitle_style))
    elements.append(Spacer(1, 10))

    table_data = [["Roll No", "Student Name", "Attended", "Absent", "Total", "%", "Status"]]
    for s in report["students"]:
        status_text = "Defaulter" if s["is_defaulter"] else "OK"
        table_data.append([
            s["roll_no"],
            s["name"],
            str(s["attended"]),
            str(s["absent"]),
            str(s["total_classes"]),
            f"{s['percentage']}%",
            status_text
        ])

    table = Table(table_data, colWidths=[80, 180, 50, 50, 50, 60, 70])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (1, 1), (1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
    ]))

    elements.append(table)
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()

def export_student_report_pdf(student_id):
    summary = get_student_summary(student_id)
    subjects = get_student_subjects(student_id)
    st = summary["student"]

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()

    elements = []
    title_style = ParagraphStyle(
        "StudentTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=8
    )
    body_style = ParagraphStyle(
        "StudentBody",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#334155"),
        spaceAfter=12
    )

    elements.append(Paragraph("Student Official Attendance Transcript", title_style))
    elements.append(Paragraph(f"<b>Name:</b> {st['name']} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Roll No:</b> {st['roll_no']}<br/><b>Course:</b> {st['course_name']} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Section:</b> {st['section_name']} (Sem {st['semester']})", body_style))
    elements.append(Paragraph(f"<b>Overall Attendance:</b> {summary['percentage']}% &nbsp;&nbsp;|&nbsp;&nbsp; <b>Total Lectures:</b> {summary['total_lectures']} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Attended:</b> {summary['attended']} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Absent:</b> {summary['absent']}<br/><b>Status:</b> {'<font color=\"red\">Defaulter (Below 75%)</font>' if summary['is_defaulter'] else '<font color=\"green\">Good Standing</font>'}", body_style))
    elements.append(Spacer(1, 10))

    table_data = [["Code", "Subject Name", "Teacher", "Attended", "Total", "%", "Status"]]
    for sub in subjects:
        status_text = "Defaulter" if sub["is_defaulter"] else "OK"
        table_data.append([
            sub["subject_code"],
            sub["subject_name"],
            sub["teacher_name"],
            str(sub["attended"]),
            str(sub["total_classes"]),
            f"{sub['percentage']}%",
            status_text
        ])

    table = Table(table_data, colWidths=[65, 175, 110, 55, 45, 45, 55])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1e293b")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (1, 1), (2, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
    ]))

    elements.append(table)
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()

