from app.models.user import User


def test_login_returns_access_token(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "owner@example.com", "password": "Password123!"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert len(body["access_token"].split(".")) == 3
    assert body["user"]["email"] == "owner@example.com"
    assert "inventory_refresh_token" in response.cookies


def test_refresh_rotates_session_token(client):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "owner@example.com", "password": "Password123!"},
    )
    assert login.status_code == 200
    old_refresh_token = login.cookies.get("inventory_refresh_token")

    refresh = client.post("/api/v1/auth/refresh")

    assert refresh.status_code == 200
    body = refresh.json()
    assert body["access_token"]
    assert body["user"]["email"] == "owner@example.com"
    assert refresh.cookies.get("inventory_refresh_token") != old_refresh_token


def test_logout_revokes_refresh_token(client):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "owner@example.com", "password": "Password123!"},
    )
    assert login.status_code == 200

    logout = client.post("/api/v1/auth/logout")
    assert logout.status_code == 200

    refresh = client.post("/api/v1/auth/refresh")
    assert refresh.status_code == 401


def test_duplicate_signup_is_rejected(client):
    response = client.post(
        "/api/v1/auth/signup",
        json={
            "full_name": "Duplicate Owner",
            "email": "owner@example.com",
            "password": "Password123!",
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "DUPLICATE_USER_EMAIL"


def test_signup_stores_password_hash(client, db):
    password = "Password123!"
    response = client.post(
        "/api/v1/auth/signup",
        json={
            "full_name": "Hashed Owner",
            "email": "hashed@example.com",
            "password": password,
        },
    )

    assert response.status_code == 201
    user = db.query(User).filter(User.email == "hashed@example.com").one()
    assert user.password_hash != password
    assert user.password_hash.startswith("pbkdf2_sha256$")


def test_signup_rejects_weak_password(client):
    response = client.post(
        "/api/v1/auth/signup",
        json={
            "full_name": "Weak Password",
            "email": "weak@example.com",
            "password": "qwerty123",
        },
    )

    assert response.status_code == 422
    assert response.json()["detail"] == {
        "code": "VALIDATION_ERROR",
        "message": "Use uppercase, lowercase, number, and special character.",
        "field": "password",
    }


def test_password_reset_with_otp_updates_password(client):
    reset_request = client.post(
        "/api/v1/auth/password-reset/request",
        json={"email": "owner@example.com"},
    )

    assert reset_request.status_code == 200
    otp = reset_request.json()["dev_otp"]
    assert otp

    reset_confirm = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={
            "email": "owner@example.com",
            "otp": otp,
            "new_password": "NewPassword123!",
        },
    )

    assert reset_confirm.status_code == 200

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "owner@example.com", "password": "NewPassword123!"},
    )

    assert login.status_code == 200
    assert login.json()["access_token"]


def test_password_reset_locks_after_invalid_otp_attempts(client):
    reset_request = client.post(
        "/api/v1/auth/password-reset/request",
        json={"email": "owner@example.com"},
    )
    assert reset_request.status_code == 200

    for _ in range(5):
        response = client.post(
            "/api/v1/auth/password-reset/confirm",
            json={
                "email": "owner@example.com",
                "otp": "000000",
                "new_password": "NewPassword123!",
            },
        )

    assert response.status_code == 400

    locked_response = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={
            "email": "owner@example.com",
            "otp": reset_request.json()["dev_otp"],
            "new_password": "NewPassword123!",
        },
    )

    assert locked_response.status_code == 400
