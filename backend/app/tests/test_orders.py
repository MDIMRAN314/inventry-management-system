from fastapi.testclient import TestClient


def create_product(client: TestClient, sku: str = "KEY-001", stock: int = 5) -> dict:
    response = client.post(
        "/api/v1/products",
        json={
            "name": "Keyboard",
            "sku": sku,
            "price": "50.00",
            "quantity_in_stock": stock,
        },
    )
    assert response.status_code == 201
    return response.json()


def create_customer(client: TestClient) -> dict:
    response = client.post(
        "/api/v1/customers",
        json={
            "full_name": "Ayesha Khan",
            "email": "ayesha@example.com",
            "phone": "+91 9876543210",
        },
    )
    assert response.status_code == 201
    return response.json()


def test_order_creation_reduces_stock_and_calculates_total(
    client: TestClient,
) -> None:
    product = create_product(client, stock=5)
    customer = create_customer(client)

    response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 2,
                }
            ],
        },
    )

    assert response.status_code == 201
    order = response.json()
    assert order["status"] == "CREATED"
    assert order["total_amount"] == "100.00"
    assert order["items"][0]["unit_price"] == "50.00"
    assert order["items"][0]["line_total"] == "100.00"

    product_response = client.get(f"/api/v1/products/{product['id']}")
    assert product_response.json()["quantity_in_stock"] == 3


def test_order_rejects_insufficient_stock(client: TestClient) -> None:
    product = create_product(client, stock=1)
    customer = create_customer(client)

    response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 2,
                }
            ],
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "INSUFFICIENT_STOCK"

    product_response = client.get(f"/api/v1/products/{product['id']}")
    assert product_response.json()["quantity_in_stock"] == 1


def test_order_cancellation_restores_stock(client: TestClient) -> None:
    product = create_product(client, stock=5)
    customer = create_customer(client)

    order = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 2,
                }
            ],
        },
    ).json()

    cancel_response = client.delete(f"/api/v1/orders/{order['id']}")
    assert cancel_response.status_code == 200
    assert cancel_response.json()["status"] == "CANCELLED"

    product_response = client.get(f"/api/v1/products/{product['id']}")
    assert product_response.json()["quantity_in_stock"] == 5

    second_cancel_response = client.delete(f"/api/v1/orders/{order['id']}")
    assert second_cancel_response.status_code == 409
    assert second_cancel_response.json()["detail"]["code"] == "ORDER_ALREADY_CANCELLED"

