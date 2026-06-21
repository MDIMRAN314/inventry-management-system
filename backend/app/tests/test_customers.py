from fastapi.testclient import TestClient


def test_customer_create_list_get_delete(client: TestClient) -> None:
    response = client.post(
        "/api/v1/customers",
        json={
            "full_name": "Ayesha Khan",
            "email": "ayesha@example.com",
            "phone": "+91 9876543210",
        },
    )

    assert response.status_code == 201
    customer = response.json()
    assert customer["full_name"] == "Ayesha Khan"

    list_response = client.get("/api/v1/customers")
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    get_response = client.get(f"/api/v1/customers/{customer['id']}")
    assert get_response.status_code == 200
    assert get_response.json()["email"] == "ayesha@example.com"

    delete_response = client.delete(f"/api/v1/customers/{customer['id']}")
    assert delete_response.status_code == 204

    assert client.get("/api/v1/customers").json() == []


def test_duplicate_email_returns_conflict(client: TestClient) -> None:
    payload = {
        "full_name": "Ayesha Khan",
        "email": "ayesha@example.com",
        "phone": "+91 9876543210",
    }

    assert client.post("/api/v1/customers", json=payload).status_code == 201
    response = client.post("/api/v1/customers", json=payload)

    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "DUPLICATE_EMAIL"
    assert response.json()["detail"]["field"] == "email"

