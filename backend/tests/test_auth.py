def test_login_success_and_logout(client):
    from backend.app.services.user_service import create_user
    create_user("testuser", "test@college.edu", "TestPass@123", "admin")

    res = client.post("/api/auth/login", json={"username": "testuser", "password": "TestPass@123"})
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert data["data"]["user"]["role"] == "admin"
    token = data["data"]["token"]

    # Test /me
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.get_json()["data"]["username"] == "testuser"

    # Logout
    logout_res = client.post("/api/auth/logout")
    assert logout_res.status_code == 200

def test_login_invalid_password(client):
    from backend.app.services.user_service import create_user
    create_user("user1", "u1@college.edu", "CorrectPass123", "teacher")

    res = client.post("/api/auth/login", json={"username": "user1", "password": "WrongPassword"})
    assert res.status_code == 401
    assert res.get_json()["success"] is False

def test_change_password(client):
    from backend.app.services.user_service import create_user
    create_user("change_pw_user", "change@college.edu", "OldPass123", "student")

    login_res = client.post("/api/auth/login", json={"username": "change_pw_user", "password": "OldPass123"})
    token = login_res.get_json()["data"]["token"]

    ch_res = client.post(
        "/api/auth/change-password",
        json={"old_password": "OldPass123", "new_password": "NewPass456!"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert ch_res.status_code == 200

    # Test login with new password
    new_login = client.post("/api/auth/login", json={"username": "change_pw_user", "password": "NewPass456!"})
    assert new_login.status_code == 200

