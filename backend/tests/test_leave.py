def test_leave_workflow(client, auth_tokens):
    s_headers = {"Authorization": f"Bearer {auth_tokens['student_token']}"}
    t_headers = {"Authorization": f"Bearer {auth_tokens['teacher_token']}"}

    # 1. Student applies for leave
    apply_res = client.post("/api/student/leaves", json={
        "from_date": "2026-12-01",
        "to_date": "2026-12-03",
        "reason": "Family function"
    }, headers=s_headers)
    assert apply_res.status_code == 201
    leave_id = apply_res.get_json()["data"]["id"]

    # 2. Student checks status (pending)
    my_leaves = client.get("/api/student/leaves", headers=s_headers)
    assert my_leaves.status_code == 200
    assert len(my_leaves.get_json()["data"]) == 1
    assert my_leaves.get_json()["data"][0]["status"] == "pending"

    # 3. Teacher reviews and approves leave
    review_res = client.put(f"/api/teacher/leaves/{leave_id}", json={
        "status": "approved",
        "review_note": "Granted. Catch up on assignments."
    }, headers=t_headers)
    assert review_res.status_code == 200

    # 4. Student sees approved status and note
    updated_leaves = client.get("/api/student/leaves", headers=s_headers)
    assert updated_leaves.status_code == 200
    leave_doc = updated_leaves.get_json()["data"][0]
    assert leave_doc["status"] == "approved"
    assert leave_doc["review_note"] == "Granted. Catch up on assignments."

