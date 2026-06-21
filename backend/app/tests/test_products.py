from fastapi.testclient import TestClient


def test_product_crud(client: TestClient) -> None:
    create_response = client.post(
        "/api/v1/products",
        json={
            "name": "Keyboard",
            "sku": "KEY-001",
            "price": "49.99",
            "quantity_in_stock": 20,
        },
    )

    assert create_response.status_code == 201
    product = create_response.json()
    assert product["name"] == "Keyboard"
    assert product["sku"] == "KEY-001"

    list_response = client.get("/api/v1/products")
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    update_response = client.put(
        f"/api/v1/products/{product['id']}",
        json={
            "name": "Mechanical Keyboard",
            "price": "59.99",
            "quantity_in_stock": 15,
        },
    )
    assert update_response.status_code == 200
    assert update_response.json()["name"] == "Mechanical Keyboard"

    delete_response = client.delete(f"/api/v1/products/{product['id']}")
    assert delete_response.status_code == 204

    list_after_delete = client.get("/api/v1/products")
    assert list_after_delete.status_code == 200
    assert list_after_delete.json() == []


def test_duplicate_sku_returns_conflict(client: TestClient) -> None:
    payload = {
        "name": "Keyboard",
        "sku": "KEY-001",
        "price": "49.99",
        "quantity_in_stock": 20,
    }

    assert client.post("/api/v1/products", json=payload).status_code == 201
    response = client.post("/api/v1/products", json=payload)

    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "DUPLICATE_SKU"
    assert response.json()["detail"]["field"] == "sku"


def test_negative_quantity_is_rejected(client: TestClient) -> None:
    response = client.post(
        "/api/v1/products",
        json={
            "name": "Keyboard",
            "sku": "KEY-001",
            "price": "49.99",
            "quantity_in_stock": -1,
        },
    )

    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "VALIDATION_ERROR"

