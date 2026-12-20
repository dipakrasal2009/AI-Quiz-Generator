def test_register_login_and_me(client):
    # 1. Register new user
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Aarav Sharma",
            "email": "aarav@example.com",
            "password": "Password123",
            "confirm_password": "Password123",
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["access_token"]
    assert data["user"]["email"] == "aarav@example.com"
    assert "hashed_password" not in data["user"]

    # 2. Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Another User",
            "email": "AARAV@example.com",
            "password": "Password123",
            "confirm_password": "Password123",
        },
    )
    assert dup.status_code == 409

    # 3. Password mismatch rejected
    mismatch = client.post(
        "/api/auth/register",
        json={
            "full_name": "Mismatch User",
            "email": "mismatch@example.com",
            "password": "Password123",
            "confirm_password": "Different123",
        },
    )
    assert mismatch.status_code == 422

    # 4. Valid login
    login = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "Password123"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    # 5. Protected route with token
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["full_name"] == "Aarav Sharma"

    # 6. Invalid login
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # 7. Protected dashboard blocked without token
    unauth = client.get("/api/dashboard/summary")
    assert unauth.status_code == 401
