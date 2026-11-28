from datetime import date

def test_mark_and_get_attendance(client, auth_tokens):
    t_headers = {"Authorization": f"Bearer {auth_tokens['teacher_token']}"}
    aid = auth_tokens["assignment_id"]
    sid = auth_tokens["student_id"]
    today_str = date.today().isoformat()

    # 1. Mark attendance
    payload = {
        "assignment_id": aid,
        "date": today_str,
        "period": 1,
        "records": [{"student_id": sid, "status": "Present"}]
    }
    res = client.post("/api/teacher/attendance", json=payload, headers=t_headers)
    assert res.status_code == 201
    sess_id = res.get_json()["data"]["id"]

    # 2. Check duplicate block
    dup_res = client.post("/api/teacher/attendance", json=payload, headers=t_headers)
    assert dup_res.status_code == 400

    # 3. Read session
    sess_res = client.get(f"/api/teacher/attendance/{sess_id}", headers=t_headers)
    assert sess_res.status_code == 200
    records = sess_res.get_json()["data"]["records"]
    assert len(records) == 1
    assert records[0]["status"] == "Present"

    # 4. Student sees 100% attendance
    s_headers = {"Authorization": f"Bearer {auth_tokens['student_token']}"}
    summary_res = client.get("/api/student/summary", headers=s_headers)
    assert summary_res.status_code == 200
    summary_data = summary_res.get_json()["data"]
    assert summary_data["total_lectures"] == 1
    assert summary_data["attended"] == 1
    assert summary_data["percentage"] == 100.0
    assert summary_data["is_defaulter"] is False

def test_edit_attendance(client, auth_tokens):
    t_headers = {"Authorization": f"Bearer {auth_tokens['teacher_token']}"}
    aid = auth_tokens["assignment_id"]
    sid = auth_tokens["student_id"]

    # Mark attendance as Present
    res = client.post("/api/teacher/attendance", json={
        "assignment_id": aid,
        "date": "2026-11-01",
        "period": 2,
        "records": [{"student_id": sid, "status": "Present"}]
    }, headers=t_headers)
    sess_id = res.get_json()["data"]["id"]

    # Edit to Absent
    edit_res = client.put(f"/api/teacher/attendance/{sess_id}", json={
        "records": [{"student_id": sid, "status": "Absent"}],
        "reason": "Marked present by mistake"
    }, headers=t_headers)
    assert edit_res.status_code == 200

    # Verify updated
    sess_res = client.get(f"/api/teacher/attendance/{sess_id}", headers=t_headers)
    assert sess_res.get_json()["data"]["records"][0]["status"] == "Absent"

