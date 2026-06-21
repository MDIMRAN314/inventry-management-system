from fastapi.testclient import TestClient


def test_dashboard_summary(client: TestClient) -> None:
    product_response = client.post(
        "/api/v1/products",
        json={
            "name": "Keyboard",
            "sku": "KEY-001",
            "price": "50.00",
            "quantity_in_stock": 3,
        },
    )
    customer_response = client.post(
        "/api/v1/customers",
        json={
            "full_name": "Ayesha Khan",
            "email": "ayesha@example.com",
            "phone": "+91 9876543210",
        },
    )
    client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer_response.json()["id"],
            "items": [
                {
                    "product_id": product_response.json()["id"],
                    "quantity": 1,
                }
            ],
        },
    )

    response = client.get("/api/v1/dashboard/summary")

    assert response.status_code == 200
    summary = response.json()
    assert summary["total_products"] == 1
    assert summary["total_customers"] == 1
    assert summary["total_orders"] == 1
    assert len(summary["low_stock_products"]) == 1
