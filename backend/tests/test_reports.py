def test_reports_generation(client, auth_tokens):
    t_headers = {"Authorization": f"Bearer {auth_tokens['teacher_token']}"}
    s_headers = {"Authorization": f"Bearer {auth_tokens['student_token']}"}
    aid = auth_tokens["assignment_id"]
    sid = auth_tokens["student_id"]

    # Mark attendance
    client.post("/api/teacher/attendance", json={
        "assignment_id": aid,
        "date": "2026-11-05",
        "period": 1,
        "records": [{"student_id": sid, "status": "Present"}]
    }, headers=t_headers)

    # 1. Class report json
    rep_res = client.get(f"/api/teacher/assignments/{aid}/report", headers=t_headers)
    assert rep_res.status_code == 200
    assert rep_res.get_json()["data"]["total_lectures"] == 1

    # 2. Export CSV
    csv_res = client.get(f"/api/teacher/assignments/{aid}/report/export?format=csv", headers=t_headers)
    assert csv_res.status_code == 200
    assert csv_res.mimetype == "text/csv"
    assert b"Roll No,Student Name" in csv_res.data

    # 3. Export PDF
    pdf_res = client.get(f"/api/teacher/assignments/{aid}/report/export?format=pdf", headers=t_headers)
    assert pdf_res.status_code == 200
    assert pdf_res.mimetype == "application/pdf"
    assert pdf_res.data.startswith(b"%PDF")

    # 4. Student download own PDF
    st_pdf = client.get("/api/student/report/download", headers=s_headers)
    assert st_pdf.status_code == 200
    assert st_pdf.mimetype == "application/pdf"
    assert st_pdf.data.startswith(b"%PDF")

