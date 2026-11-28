def test_unauthenticated_blocked(client):
    res = client.get("/api/admin/dashboard")
    assert res.status_code == 401
    assert res.get_json()["code"] == "UNAUTHORIZED"

def test_student_blocked_from_admin_and_teacher(client, auth_tokens):
    s_token = auth_tokens["student_token"]
    headers = {"Authorization": f"Bearer {s_token}"}

    res_admin = client.get("/api/admin/dashboard", headers=headers)
    assert res_admin.status_code == 403

    res_teacher = client.get("/api/teacher/dashboard", headers=headers)
    assert res_teacher.status_code == 403

def test_teacher_blocked_from_admin(client, auth_tokens):
    t_token = auth_tokens["teacher_token"]
    headers = {"Authorization": f"Bearer {t_token}"}

    res = client.get("/api/admin/teachers", headers=headers)
    assert res.status_code == 403

def test_role_allowed(client, auth_tokens):
    admin_headers = {"Authorization": f"Bearer {auth_tokens['admin_token']}"}
    res_admin = client.get("/api/admin/dashboard", headers=admin_headers)
    assert res_admin.status_code == 200

    teacher_headers = {"Authorization": f"Bearer {auth_tokens['teacher_token']}"}
    res_teacher = client.get("/api/teacher/dashboard", headers=teacher_headers)
    assert res_teacher.status_code == 200

    student_headers = {"Authorization": f"Bearer {auth_tokens['student_token']}"}
    res_student = client.get("/api/student/summary", headers=student_headers)
    assert res_student.status_code == 200

