# Low-Level Design: Inventory and Order Management System

## 1. Purpose

This document converts the high-level architecture into an implementation blueprint.

It defines:

- Backend package structure
- SQLAlchemy models
- Alembic migration scope
- Pydantic schemas
- API request and response contracts
- Service and repository responsibilities
- Frontend routes and components
- RTK Query endpoints and cache invalidation
- Form validation rules
- SCSS Modules conventions
- Docker and deployment implementation details

## 2. Implementation Decisions

### 2.1 Backend Runtime

Use synchronous SQLAlchemy sessions with FastAPI.

Reasoning:

- The application is CRUD-heavy and transaction-heavy.
- PostgreSQL row locking is straightforward with sync SQLAlchemy.
- It keeps the code easier to reason about for assessment review.
- FastAPI still handles sync route functions correctly.

Backend stack:

```txt
Python 3.12
FastAPI
SQLAlchemy 2.x
Pydantic v2
Alembic
psycopg
PostgreSQL
Gunicorn + Uvicorn worker
```

### 2.2 Frontend Runtime

Use React with JavaScript, not TypeScript.

Reasoning:

- The assessment explicitly says React JavaScript.
- We will still keep strong runtime validation with Zod.
- API response shape will be documented in code and in this LLD.

Frontend stack:

```txt
React
Vite
JavaScript
React Router
Redux Toolkit
RTK Query
React Hook Form
Zod
SCSS Modules
Lucide React
```

### 2.3 Deletion Strategy

Products and customers use soft delete.

Reasoning:

- Orders must preserve historical references.
- Physical deletion can break reporting and order detail screens.
- The API can still satisfy `DELETE` behavior by hiding inactive records from normal list views.

Implementation:

```txt
products.is_active = false
customers.is_active = false
```

Normal `GET /products` and `GET /customers` return active records only.

Orders are cancelled, not physically deleted.

## 3. Repository Structure

```txt
inventory-order-management/
    backend/
        app/
            __init__.py
            main.py
            api/
                __init__.py
                deps.py
                routes/
                    __init__.py
                    health.py
                    products.py
                    customers.py
                    orders.py
                    dashboard.py
            core/
                __init__.py
                config.py
                database.py
                errors.py
                exception_handlers.py
            models/
                __init__.py
                base.py
                product.py
                customer.py
                order.py
                order_item.py
            repositories/
                __init__.py
                product_repository.py
                customer_repository.py
                order_repository.py
                dashboard_repository.py
            schemas/
                __init__.py
                common.py
                product.py
                customer.py
                order.py
                dashboard.py
            services/
                __init__.py
                product_service.py
                customer_service.py
                order_service.py
                dashboard_service.py
            tests/
                conftest.py
                test_products.py
                test_customers.py
                test_orders.py
                test_dashboard.py
        alembic/
            env.py
            versions/
        alembic.ini
        requirements.txt
        Dockerfile
        .env.example
    frontend/
        src/
            main.jsx
            App.jsx
            app/
                store.js
                hooks.js
            api/
                inventoryApi.js
                apiError.js
            components/
                common/
                    Button.jsx
                    IconButton.jsx
                    Badge.jsx
                    StatusPill.jsx
                feedback/
                    Alert.jsx
                    EmptyState.jsx
                    LoadingState.jsx
                    ConfirmDialog.jsx
                    ToastHost.jsx
                forms/
                    TextField.jsx
                    NumberField.jsx
                    SelectField.jsx
                    FormActions.jsx
                layout/
                    AppShell.jsx
                    Sidebar.jsx
                    Topbar.jsx
                    PageHeader.jsx
            features/
                dashboard/
                    DashboardPage.jsx
                    SummaryGrid.jsx
                    LowStockList.jsx
                    DashboardPage.module.scss
                products/
                    ProductsPage.jsx
                    ProductForm.jsx
                    ProductList.jsx
                    ProductEditDialog.jsx
                    productValidation.js
                    ProductsPage.module.scss
                customers/
                    CustomersPage.jsx
                    CustomerForm.jsx
                    CustomerList.jsx
                    customerValidation.js
                    CustomersPage.module.scss
                orders/
                    OrdersPage.jsx
                    OrderCreatePage.jsx
                    OrderDetailsPage.jsx
                    OrderForm.jsx
                    OrderItemsEditor.jsx
                    orderValidation.js
                    OrdersPage.module.scss
            routes/
                AppRoutes.jsx
            store/
                uiSlice.js
            styles/
                globals.scss
                _reset.scss
                _tokens.scss
                _mixins.scss
                _utilities.scss
        Dockerfile
        nginx.conf
        .env.example
    docker-compose.yml
    .dockerignore
    .gitignore
    README.md
    docs/
        HLD.md
        LLD.md
```

## 4. Backend Low-Level Design

### 4.1 Backend Dependencies

`backend/requirements.txt`:

```txt
fastapi
uvicorn[standard]
gunicorn
sqlalchemy
psycopg[binary]
alembic
pydantic
pydantic-settings
python-dotenv
```

Test dependencies can be included in the same file for simplicity:

```txt
pytest
httpx
```

### 4.2 Configuration

`app/core/config.py`

Settings class:

```python
class Settings(BaseSettings):
    app_name: str = "Inventory Order Management API"
    app_env: str = "local"
    database_url: str
    backend_cors_origins: list[str] = []
    low_stock_threshold: int = 5
```

Environment variables:

```txt
APP_ENV=local
DATABASE_URL=postgresql+psycopg://<set-postgres-user>:<set-strong-postgres-password>@postgres:5432/<set-postgres-db>
BACKEND_CORS_ORIGINS=http://localhost:5173,http://localhost:3000
LOW_STOCK_THRESHOLD=5
```

Rules:

- `DATABASE_URL` is required.
- CORS origins are comma-separated in `.env`.
- No credentials are hardcoded in source code.

### 4.3 Database Session

`app/core/database.py`

Responsibilities:

- Create SQLAlchemy engine.
- Create session factory.
- Provide `get_db()` dependency.

Design:

```python
engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

Transaction ownership:

- Repositories never commit.
- Services commit or roll back.
- Routes never commit directly.

### 4.4 Base Model

`app/models/base.py`

Common fields:

```txt
id uuid primary key
created_at timestamp with timezone
updated_at timestamp with timezone
```

Implementation:

- Use UUID primary keys.
- Use timezone-aware timestamps.
- Use SQLAlchemy server defaults where practical.

### 4.5 SQLAlchemy Models

#### Product Model

`app/models/product.py`

Table: `products`

```txt
id uuid pk
name varchar(150) not null
sku varchar(80) not null unique
price numeric(12,2) not null
quantity_in_stock integer not null
is_active boolean not null default true
created_at timestamptz not null
updated_at timestamptz not null
```

Constraints:

```txt
unique(sku)
check(price > 0)
check(quantity_in_stock >= 0)
```

Indexes:

```txt
idx_products_sku
idx_products_is_active
```

Relationships:

```txt
Product -> OrderItem: one-to-many
```

#### Customer Model

`app/models/customer.py`

Table: `customers`

```txt
id uuid pk
full_name varchar(150) not null
email varchar(255) not null unique
phone varchar(40) not null
is_active boolean not null default true
created_at timestamptz not null
updated_at timestamptz not null
```

Constraints:

```txt
unique(email)
```

Indexes:

```txt
idx_customers_email
idx_customers_is_active
```

Relationships:

```txt
Customer -> Order: one-to-many
```

#### Order Model

`app/models/order.py`

Table: `orders`

```txt
id uuid pk
customer_id uuid not null fk customers.id
total_amount numeric(12,2) not null
status varchar(30) not null
created_at timestamptz not null
updated_at timestamptz not null
```

Constraints:

```txt
check(total_amount >= 0)
check(status in ('CREATED', 'CANCELLED'))
```

Indexes:

```txt
idx_orders_customer_id
idx_orders_status
idx_orders_created_at
```

Relationships:

```txt
Order -> Customer: many-to-one
Order -> OrderItem: one-to-many
```

Enum:

```python
class OrderStatus(str, enum.Enum):
    CREATED = "CREATED"
    CANCELLED = "CANCELLED"
```

#### Order Item Model

`app/models/order_item.py`

Table: `order_items`

```txt
id uuid pk
order_id uuid not null fk orders.id
product_id uuid not null fk products.id
product_name_snapshot varchar(150) not null
sku_snapshot varchar(80) not null
unit_price numeric(12,2) not null
quantity integer not null
line_total numeric(12,2) not null
created_at timestamptz not null
updated_at timestamptz not null
```

Constraints:

```txt
check(unit_price > 0)
check(quantity > 0)
check(line_total > 0)
```

Indexes:

```txt
idx_order_items_order_id
idx_order_items_product_id
```

Relationships:

```txt
OrderItem -> Order: many-to-one
OrderItem -> Product: many-to-one
```

### 4.6 Alembic Migration Plan

Initial migration:

```txt
create_products_table
create_customers_table
create_orders_table
create_order_items_table
add_constraints
add_indexes
```

Migration rules:

- Use Alembic for all schema creation.
- Do not rely on `Base.metadata.create_all()` in application startup.
- Docker startup can run `alembic upgrade head` before starting the API.

### 4.7 Pydantic Schemas

#### Common Schemas

`app/schemas/common.py`

```python
class ErrorDetail(BaseModel):
    code: str
    message: str
    field: str | None = None

class ErrorResponse(BaseModel):
    detail: ErrorDetail
```

#### Product Schemas

`app/schemas/product.py`

```python
class ProductBase(BaseModel):
    name: str
    sku: str
    price: Decimal
    quantity_in_stock: int

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: str | None = None
    sku: str | None = None
    price: Decimal | None = None
    quantity_in_stock: int | None = None

class ProductResponse(ProductBase):
    id: UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime
```

Validation:

```txt
name: required, 1 to 150 chars
sku: required, 1 to 80 chars
price: greater than 0
quantity_in_stock: greater than or equal to 0
```

#### Customer Schemas

`app/schemas/customer.py`

```python
class CustomerBase(BaseModel):
    full_name: str
    email: EmailStr
    phone: str

class CustomerCreate(CustomerBase):
    pass

class CustomerResponse(CustomerBase):
    id: UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime
```

Validation:

```txt
full_name: required, 1 to 150 chars
email: valid email
phone: required, 7 to 40 chars
```

#### Order Schemas

`app/schemas/order.py`

```python
class OrderItemCreate(BaseModel):
    product_id: UUID
    quantity: int

class OrderCreate(BaseModel):
    customer_id: UUID
    items: list[OrderItemCreate]

class OrderItemResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name_snapshot: str
    sku_snapshot: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal

class OrderCustomerResponse(BaseModel):
    id: UUID
    full_name: str
    email: EmailStr

class OrderResponse(BaseModel):
    id: UUID
    customer_id: UUID
    customer: OrderCustomerResponse
    status: str
    total_amount: Decimal
    items: list[OrderItemResponse]
    created_at: datetime
    updated_at: datetime
```

Validation:

```txt
items: at least one item
items.quantity: greater than 0
duplicate product IDs in a single order: rejected with 422
```

#### Dashboard Schemas

`app/schemas/dashboard.py`

```python
class LowStockProductResponse(BaseModel):
    id: UUID
    name: str
    sku: str
    quantity_in_stock: int

class DashboardSummaryResponse(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_products: list[LowStockProductResponse]
```

### 4.8 Error Codes

Backend error codes:

```txt
DUPLICATE_SKU
DUPLICATE_EMAIL
PRODUCT_NOT_FOUND
CUSTOMER_NOT_FOUND
ORDER_NOT_FOUND
PRODUCT_INACTIVE
INSUFFICIENT_STOCK
ORDER_ALREADY_CANCELLED
VALIDATION_ERROR
INTERNAL_SERVER_ERROR
DATABASE_UNAVAILABLE
```

Error response shape:

```json
{
  "detail": {
    "code": "DUPLICATE_SKU",
    "message": "A product with this SKU already exists.",
    "field": "sku"
  }
}
```

### 4.9 Repository Interfaces

Repositories receive a SQLAlchemy `Session` and return ORM models or scalar values.

Repositories do not:

- validate business rules
- commit transactions
- roll back transactions
- format HTTP responses

#### Product Repository

`app/repositories/product_repository.py`

```python
class ProductRepository:
    def list_active(self, db: Session) -> list[Product]: ...
    def get_active_by_id(self, db: Session, product_id: UUID) -> Product | None: ...
    def get_by_id(self, db: Session, product_id: UUID) -> Product | None: ...
    def get_by_sku(self, db: Session, sku: str) -> Product | None: ...
    def create(self, db: Session, product: Product) -> Product: ...
    def update(self, db: Session, product: Product, values: dict) -> Product: ...
    def soft_delete(self, db: Session, product: Product) -> Product: ...
    def get_active_by_ids_for_update(self, db: Session, ids: list[UUID]) -> list[Product]: ...
```

`get_active_by_ids_for_update` uses:

```python
select(Product)
    .where(Product.id.in_(ids), Product.is_active.is_(True))
    .with_for_update()
```

#### Customer Repository

`app/repositories/customer_repository.py`

```python
class CustomerRepository:
    def list_active(self, db: Session) -> list[Customer]: ...
    def get_active_by_id(self, db: Session, customer_id: UUID) -> Customer | None: ...
    def get_by_email(self, db: Session, email: str) -> Customer | None: ...
    def create(self, db: Session, customer: Customer) -> Customer: ...
    def soft_delete(self, db: Session, customer: Customer) -> Customer: ...
```

#### Order Repository

`app/repositories/order_repository.py`

```python
class OrderRepository:
    def list_all(self, db: Session) -> list[Order]: ...
    def get_by_id(self, db: Session, order_id: UUID) -> Order | None: ...
    def get_by_id_for_update(self, db: Session, order_id: UUID) -> Order | None: ...
    def create(self, db: Session, order: Order) -> Order: ...
    def create_items(self, db: Session, items: list[OrderItem]) -> list[OrderItem]: ...
```

#### Dashboard Repository

`app/repositories/dashboard_repository.py`

```python
class DashboardRepository:
    def count_active_products(self, db: Session) -> int: ...
    def count_active_customers(self, db: Session) -> int: ...
    def count_created_orders(self, db: Session) -> int: ...
    def list_low_stock_products(self, db: Session, threshold: int) -> list[Product]: ...
```

### 4.10 Service Interfaces

Services own business rules, transactions, and exception mapping.

#### Product Service

`app/services/product_service.py`

```python
class ProductService:
    def create_product(self, db: Session, payload: ProductCreate) -> Product: ...
    def list_products(self, db: Session) -> list[Product]: ...
    def get_product(self, db: Session, product_id: UUID) -> Product: ...
    def update_product(self, db: Session, product_id: UUID, payload: ProductUpdate) -> Product: ...
    def delete_product(self, db: Session, product_id: UUID) -> None: ...
```

Business rules:

- Check duplicate SKU on create.
- Check duplicate SKU on update only when SKU changes.
- Reject inactive or missing product with `PRODUCT_NOT_FOUND`.
- Soft delete product.

#### Customer Service

`app/services/customer_service.py`

```python
class CustomerService:
    def create_customer(self, db: Session, payload: CustomerCreate) -> Customer: ...
    def list_customers(self, db: Session) -> list[Customer]: ...
    def get_customer(self, db: Session, customer_id: UUID) -> Customer: ...
    def delete_customer(self, db: Session, customer_id: UUID) -> None: ...
```

Business rules:

- Check duplicate email on create.
- Reject inactive or missing customer with `CUSTOMER_NOT_FOUND`.
- Soft delete customer.

#### Order Service

`app/services/order_service.py`

```python
class OrderService:
    def create_order(self, db: Session, payload: OrderCreate) -> Order: ...
    def list_orders(self, db: Session) -> list[Order]: ...
    def get_order(self, db: Session, order_id: UUID) -> Order: ...
    def cancel_order(self, db: Session, order_id: UUID) -> Order: ...
```

Order creation algorithm:

```txt
1. Reject duplicate product IDs in payload.
2. Load active customer.
3. Lock all active product rows using SELECT FOR UPDATE.
4. Ensure every requested product exists.
5. Ensure every requested quantity is available.
6. Calculate line totals from database prices.
7. Create order with status CREATED.
8. Create order items with product snapshots.
9. Reduce product quantity_in_stock.
10. Commit.
11. Refresh and return full order details.
```

Important:

- The frontend can display an estimated total, but backend total is authoritative.
- Inventory updates must happen inside the same transaction as order creation.
- Use Decimal for money calculations.

Cancellation algorithm:

```txt
1. Lock order row.
2. Reject missing order.
3. Reject already cancelled order.
4. Lock product rows referenced by order items.
5. Restore each product quantity.
6. Set order.status = CANCELLED.
7. Commit.
8. Return full order details.
```

#### Dashboard Service

`app/services/dashboard_service.py`

```python
class DashboardService:
    def get_summary(self, db: Session) -> DashboardSummaryResponse: ...
```

Rules:

- Count active products.
- Count active customers.
- Count created orders.
- Low stock means active product with `quantity_in_stock <= LOW_STOCK_THRESHOLD`.

### 4.11 API Routes

All routes are mounted under:

```txt
/api/v1
```

#### Health Route

`GET /health`

Response:

```json
{
  "status": "ok",
  "database": "ok"
}
```

Status:

```txt
200 OK when API and database are healthy
503 Service Unavailable when database check fails
```

#### Product Routes

`POST /api/v1/products`

Request:

```json
{
  "name": "Keyboard",
  "sku": "KEY-001",
  "price": "49.99",
  "quantity_in_stock": 20
}
```

Success:

```txt
201 Created
```

Response:

```json
{
  "id": "uuid",
  "name": "Keyboard",
  "sku": "KEY-001",
  "price": "49.99",
  "quantity_in_stock": 20,
  "is_active": true,
  "created_at": "2026-06-21T10:00:00Z",
  "updated_at": "2026-06-21T10:00:00Z"
}
```

`GET /api/v1/products`

Success:

```txt
200 OK
```

Response:

```json
[
  {
    "id": "uuid",
    "name": "Keyboard",
    "sku": "KEY-001",
    "price": "49.99",
    "quantity_in_stock": 20,
    "is_active": true,
    "created_at": "2026-06-21T10:00:00Z",
    "updated_at": "2026-06-21T10:00:00Z"
  }
]
```

`GET /api/v1/products/{id}`

Success:

```txt
200 OK
```

Failure:

```txt
404 PRODUCT_NOT_FOUND
```

`PUT /api/v1/products/{id}`

Request:

```json
{
  "name": "Mechanical Keyboard",
  "sku": "KEY-001",
  "price": "59.99",
  "quantity_in_stock": 15
}
```

Success:

```txt
200 OK
```

Failure:

```txt
404 PRODUCT_NOT_FOUND
409 DUPLICATE_SKU
422 VALIDATION_ERROR
```

`DELETE /api/v1/products/{id}`

Behavior:

- Soft delete product.

Success:

```txt
204 No Content
```

Failure:

```txt
404 PRODUCT_NOT_FOUND
```

#### Customer Routes

`POST /api/v1/customers`

Request:

```json
{
  "full_name": "Ayesha Khan",
  "email": "ayesha@example.com",
  "phone": "+91 9876543210"
}
```

Success:

```txt
201 Created
```

Failure:

```txt
409 DUPLICATE_EMAIL
422 VALIDATION_ERROR
```

`GET /api/v1/customers`

Success:

```txt
200 OK
```

`GET /api/v1/customers/{id}`

Success:

```txt
200 OK
```

Failure:

```txt
404 CUSTOMER_NOT_FOUND
```

`DELETE /api/v1/customers/{id}`

Behavior:

- Soft delete customer.

Success:

```txt
204 No Content
```

Failure:

```txt
404 CUSTOMER_NOT_FOUND
```

#### Order Routes

`POST /api/v1/orders`

Request:

```json
{
  "customer_id": "uuid",
  "items": [
    {
      "product_id": "uuid",
      "quantity": 2
    }
  ]
}
```

Success:

```txt
201 Created
```

Response:

```json
{
  "id": "uuid",
  "customer_id": "uuid",
  "customer": {
    "id": "uuid",
    "full_name": "Ayesha Khan",
    "email": "ayesha@example.com"
  },
  "status": "CREATED",
  "total_amount": "99.98",
  "items": [
    {
      "id": "uuid",
      "product_id": "uuid",
      "product_name_snapshot": "Keyboard",
      "sku_snapshot": "KEY-001",
      "unit_price": "49.99",
      "quantity": 2,
      "line_total": "99.98"
    }
  ],
  "created_at": "2026-06-21T10:00:00Z",
  "updated_at": "2026-06-21T10:00:00Z"
}
```

Failure:

```txt
404 CUSTOMER_NOT_FOUND
404 PRODUCT_NOT_FOUND
400 PRODUCT_INACTIVE
409 INSUFFICIENT_STOCK
422 VALIDATION_ERROR
```

`GET /api/v1/orders`

Success:

```txt
200 OK
```

`GET /api/v1/orders/{id}`

Success:

```txt
200 OK
```

Failure:

```txt
404 ORDER_NOT_FOUND
```

`DELETE /api/v1/orders/{id}`

Behavior:

- Cancel order.
- Restore stock.

Success:

```txt
200 OK
```

Response:

```json
{
  "id": "uuid",
  "status": "CANCELLED",
  "total_amount": "99.98",
  "items": []
}
```

Failure:

```txt
404 ORDER_NOT_FOUND
409 ORDER_ALREADY_CANCELLED
```

#### Dashboard Route

`GET /api/v1/dashboard/summary`

Success:

```txt
200 OK
```

Response:

```json
{
  "total_products": 10,
  "total_customers": 5,
  "total_orders": 7,
  "low_stock_products": [
    {
      "id": "uuid",
      "name": "Keyboard",
      "sku": "KEY-001",
      "quantity_in_stock": 3
    }
  ]
}
```

### 4.12 Route Implementation Pattern

Routes should stay thin:

```python
@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductCreate, db: Session = Depends(get_db)):
    return product_service.create_product(db, payload)
```

Routes do not:

- access repositories directly
- calculate totals
- commit transactions
- catch generic exceptions unless mapping to HTTP errors

### 4.13 Backend Exception Handling

Custom application exception:

```python
class AppError(Exception):
    def __init__(self, code: str, message: str, status_code: int, field: str | None = None):
        self.code = code
        self.message = message
        self.status_code = status_code
        self.field = field
```

Exception handler:

```python
@app.exception_handler(AppError)
def handle_app_error(request: Request, exc: AppError):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": {
                "code": exc.code,
                "message": exc.message,
                "field": exc.field,
            }
        },
    )
```

Validation error handling:

- Convert FastAPI validation errors into a consistent frontend-friendly shape where practical.
- Keep original validation details available enough for debugging.

### 4.14 Backend Test Plan

Test files:

```txt
backend/app/tests/test_products.py
backend/app/tests/test_customers.py
backend/app/tests/test_orders.py
backend/app/tests/test_dashboard.py
```

Core test cases:

```txt
Product create succeeds
Product duplicate SKU returns 409
Product negative quantity returns 422
Product update succeeds
Product delete hides from list

Customer create succeeds
Customer duplicate email returns 409
Customer delete hides from list

Order create reduces stock
Order create calculates total from backend price
Order create rejects insufficient stock
Order create rejects unknown customer
Order create rejects unknown product
Order cancellation restores stock
Order cancellation cannot run twice

Dashboard summary returns correct counts
Dashboard low stock list respects threshold
```

Concurrency test:

```txt
Given product stock = 5
When three concurrent requests order quantity 2
Then only two should succeed
And final stock should be 1
And stock must never become negative
```

## 5. Frontend Low-Level Design

### 5.1 Frontend Dependencies

`frontend/package.json` dependencies:

```txt
@reduxjs/toolkit
react
react-dom
react-hook-form
react-redux
react-router-dom
zod
@hookform/resolvers
lucide-react
```

Dev dependencies:

```txt
@vitejs/plugin-react
vite
sass
vitest
@testing-library/react
@testing-library/jest-dom
@testing-library/user-event
```

### 5.2 Application Routes

Route map:

```txt
/                  redirects to /dashboard
/dashboard         DashboardPage
/products          ProductsPage
/customers         CustomersPage
/orders            OrdersPage
/orders/new        OrderCreatePage
/orders/:id        OrderDetailsPage
*                  NotFoundPage
```

`AppRoutes.jsx`:

```jsx
<Routes>
  <Route element={<AppShell />}>
    <Route index element={<Navigate to="/dashboard" replace />} />
    <Route path="dashboard" element={<DashboardPage />} />
    <Route path="products" element={<ProductsPage />} />
    <Route path="customers" element={<CustomersPage />} />
    <Route path="orders" element={<OrdersPage />} />
    <Route path="orders/new" element={<OrderCreatePage />} />
    <Route path="orders/:id" element={<OrderDetailsPage />} />
  </Route>
  <Route path="*" element={<NotFoundPage />} />
</Routes>
```

### 5.3 Redux Store

`frontend/src/app/store.js`

Reducers:

```txt
inventoryApi.reducer
ui.reducer
```

Middleware:

```txt
inventoryApi.middleware
```

Store shape:

```txt
{
  inventoryApi: RTK Query cache,
  ui: {
    sidebarOpen: boolean,
    toasts: []
  }
}
```

Redux rules:

- Do not store form state in Redux.
- Do not store fetched product/customer/order lists manually in slices.
- Let RTK Query own server state.

### 5.4 RTK Query API

`frontend/src/api/inventoryApi.js`

Base URL:

```js
const baseUrl = import.meta.env.VITE_API_BASE_URL;
```

Tag types:

```js
tagTypes: ["Products", "Customers", "Orders", "Dashboard"]
```

Endpoints:

```js
getProducts
getProduct
createProduct
updateProduct
deleteProduct

getCustomers
getCustomer
createCustomer
deleteCustomer

getOrders
getOrder
createOrder
cancelOrder

getDashboardSummary
```

Cache invalidation:

```txt
createProduct    invalidates Products, Dashboard
updateProduct    invalidates Products, Dashboard
deleteProduct    invalidates Products, Dashboard
createCustomer   invalidates Customers, Dashboard
deleteCustomer   invalidates Customers, Dashboard
createOrder      invalidates Orders, Products, Dashboard
cancelOrder      invalidates Orders, Products, Dashboard
```

Example endpoint:

```js
createOrder: builder.mutation({
  query: (body) => ({
    url: "/orders",
    method: "POST",
    body,
  }),
  invalidatesTags: ["Orders", "Products", "Dashboard"],
})
```

### 5.5 API Error Mapping

`frontend/src/api/apiError.js`

Function:

```js
export function getApiError(error) {
  return error?.data?.detail ?? {
    code: "UNKNOWN_ERROR",
    message: "Something went wrong. Please try again.",
    field: null,
  };
}
```

Form integration:

```txt
If backend error includes field, call setError(field, { message }).
If backend error has no field, show Alert or toast.
```

### 5.6 UI Slice

`frontend/src/store/uiSlice.js`

State:

```js
{
  sidebarOpen: false,
  toasts: []
}
```

Actions:

```txt
openSidebar
closeSidebar
toggleSidebar
showToast
dismissToast
```

Toast shape:

```js
{
  id: string,
  type: "success" | "error" | "info",
  message: string
}
```

### 5.7 Shared Components

#### Button

Props:

```txt
variant: primary | secondary | danger | ghost
size: sm | md
isLoading: boolean
disabled: boolean
icon: ReactNode
children: ReactNode
```

Behavior:

- Shows spinner or loading text when `isLoading`.
- Prevents duplicate submit.
- Uses accessible button labels.

#### IconButton

Used for compact actions:

```txt
edit
delete
view
menu
close
```

Must include:

```txt
aria-label
title
```

#### ConfirmDialog

Used before:

```txt
delete product
delete customer
cancel order
```

Props:

```txt
title
message
confirmLabel
cancelLabel
variant
isOpen
isLoading
onConfirm
onClose
```

#### EmptyState

Used when:

```txt
no products
no customers
no orders
no low stock products
```

Should provide a clear action button where useful.

#### LoadingState

Used for page-level fetches.

Button-level loading uses the Button component.

### 5.8 Product Feature

Files:

```txt
features/products/ProductsPage.jsx
features/products/ProductForm.jsx
features/products/ProductList.jsx
features/products/ProductEditDialog.jsx
features/products/productValidation.js
```

Product form fields:

```txt
name
sku
price
quantity_in_stock
```

Zod schema:

```js
export const productSchema = z.object({
  name: z.string().trim().min(1).max(150),
  sku: z.string().trim().min(1).max(80),
  price: z.coerce.number().positive(),
  quantity_in_stock: z.coerce.number().int().min(0),
});
```

Page behavior:

```txt
Fetch products with useGetProductsQuery.
Show loading state during initial load.
Show empty state when no products exist.
Show desktop table for wider screens.
Show cards for mobile screens.
Use modal/dialog for edit.
Confirm before delete.
Show duplicate SKU error on sku field.
Show low-stock badge when quantity <= threshold displayed by frontend constant or backend field later.
```

### 5.9 Customer Feature

Files:

```txt
features/customers/CustomersPage.jsx
features/customers/CustomerForm.jsx
features/customers/CustomerList.jsx
features/customers/customerValidation.js
```

Customer form fields:

```txt
full_name
email
phone
```

Zod schema:

```js
export const customerSchema = z.object({
  full_name: z.string().trim().min(1).max(150),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(7).max(40),
});
```

Page behavior:

```txt
Fetch customers with useGetCustomersQuery.
Create customer inline or in form section.
Confirm before delete.
Show duplicate email error on email field.
Use mobile cards below tablet width.
```

### 5.10 Order Feature

Files:

```txt
features/orders/OrdersPage.jsx
features/orders/OrderCreatePage.jsx
features/orders/OrderDetailsPage.jsx
features/orders/OrderForm.jsx
features/orders/OrderItemsEditor.jsx
features/orders/orderValidation.js
```

Order form fields:

```txt
customer_id
items[].product_id
items[].quantity
```

Zod schema:

```js
export const orderSchema = z.object({
  customer_id: z.string().uuid(),
  items: z.array(
    z.object({
      product_id: z.string().uuid(),
      quantity: z.coerce.number().int().positive(),
    })
  ).min(1),
});
```

Additional client validation:

```txt
Do not allow duplicate product IDs in the same order.
Do not allow quantity greater than currently displayed stock as a pre-submit warning.
Do not treat frontend stock validation as authoritative.
```

Order creation page behavior:

```txt
Fetch active customers.
Fetch active products.
Select customer.
Add one or more product rows.
Each row has product select, available stock display, quantity field, remove action.
Show estimated total based on currently fetched product prices.
Submit to backend.
Backend returns authoritative total.
On success, show success toast and navigate to /orders/{id}.
On insufficient stock, show alert and highlight affected item when possible.
```

Orders list behavior:

```txt
Fetch orders with useGetOrdersQuery.
Show status pill.
Show total amount.
Show created date.
View details action.
Cancel action only for CREATED orders.
Confirm before cancellation.
```

Order details behavior:

```txt
Fetch order by ID.
Display customer summary.
Display status.
Display item lines with snapshots.
Display total amount.
Display cancel action for CREATED orders.
```

### 5.11 Dashboard Feature

Files:

```txt
features/dashboard/DashboardPage.jsx
features/dashboard/SummaryGrid.jsx
features/dashboard/LowStockList.jsx
```

Data:

```txt
useGetDashboardSummaryQuery
```

Cards:

```txt
Total products
Total customers
Total orders
Low stock products
```

Behavior:

```txt
Show loading skeleton/state.
Show empty low-stock state when list is empty.
Low stock list links to product page or displays product SKU/name/quantity.
Dashboard refetches when product/order/customer mutations invalidate the Dashboard tag.
```

### 5.12 Responsive Design Rules

Breakpoints in `_tokens.scss`:

```scss
$breakpoint-sm: 480px;
$breakpoint-md: 768px;
$breakpoint-lg: 1024px;
$breakpoint-xl: 1280px;
```

Rules:

```txt
Desktop uses sidebar and tables.
Tablet uses compact sidebar and tighter table columns.
Mobile uses top navigation, cards, and stacked forms.
Action buttons must be touch-friendly.
Tables must not horizontally overflow on mobile.
Form controls must use full width on mobile.
Dialogs must fit within mobile viewport.
```

### 5.13 SCSS Modules Design

Global styles:

```txt
globals.scss        base body, font, root styles
_reset.scss         browser reset
_tokens.scss        colors, spacing, typography, radii, shadows, breakpoints
_mixins.scss        media query helpers, focus ring, text truncate
_utilities.scss     small reusable utility classes only when needed
```

Component styles:

```txt
ComponentName.module.scss
```

Naming convention:

```scss
.root {}
.header {}
.content {}
.actions {}
.empty {}
.mobileCard {}
```

Visual direction:

```txt
Professional admin interface
Neutral base palette
Clear status colors
No decorative gradients or landing-page hero sections
No nested card-heavy layouts
Compact but readable forms and tables
```

### 5.14 Frontend Test Plan

Test files:

```txt
ProductForm.test.jsx
CustomerForm.test.jsx
OrderForm.test.jsx
DashboardPage.test.jsx
```

Core test cases:

```txt
Product form validates required fields.
Product form validates price and quantity.
Customer form validates email.
Order form requires customer.
Order form requires at least one item.
Order form rejects duplicate selected products.
Dashboard renders summary cards.
API errors are mapped to field errors where possible.
```

## 6. Docker Low-Level Design

### 6.1 Root .dockerignore

Ignore:

```txt
.git
node_modules
dist
build
__pycache__
.pytest_cache
.venv
.env
.DS_Store
```

### 6.2 Backend Dockerfile

Design:

```dockerfile
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PIP_NO_CACHE_DIR=1
ENV APP_ENV=production

WORKDIR /app

COPY requirements.txt .
RUN pip install --upgrade pip \
    && pip install -r requirements.txt

COPY alembic.ini .
COPY alembic ./alembic
COPY app ./app

RUN python -m compileall -q app alembic \
    && groupadd --system inventory \
    && useradd --system --gid inventory --home /app inventory \
    && chown -R inventory:inventory /app

USER inventory

EXPOSE 8000

CMD ["sh", "-c", "alembic upgrade head && exec gunicorn app.main:app -k uvicorn.workers.UvicornWorker -b 0.0.0.0:${PORT:-8000} --workers 2 --timeout 60 --access-logfile - --error-logfile -"]
```

Migration startup:

- The backend image runs migrations before Gunicorn startup:

```txt
alembic upgrade head && exec gunicorn ...
```

- Render should use the image default command. Do not override the command unless also preserving the migration step.

### 6.3 Frontend Dockerfile

Design:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
```

### 6.4 Nginx Config

`frontend/nginx.conf`

Rules:

```txt
Serve static assets.
Fallback SPA routes to /index.html.
Enable basic gzip if practical.
```

Core config:

```nginx
server {
    listen 8080;
    server_name _;
    server_tokens off;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 6.5 Docker Compose

Services:

```txt
postgres
backend
frontend
```

`docker-compose.yml` design:

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    environment:
      DATABASE_URL: ${DATABASE_URL}
      BACKEND_CORS_ORIGINS: ${BACKEND_CORS_ORIGINS}
      TRUSTED_HOSTS: ${TRUSTED_HOSTS}
      ENABLE_API_DOCS: ${ENABLE_API_DOCS}
      LOW_STOCK_THRESHOLD: ${LOW_STOCK_THRESHOLD}
      AUTH_SECRET_KEY: ${AUTH_SECRET_KEY}
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "8000:8000"

  frontend:
    build:
      context: ./frontend
      args:
        VITE_API_BASE_URL: ${VITE_API_BASE_URL}
    depends_on:
      - backend
    ports:
      - "3000:8080"

volumes:
  postgres_data:
```

## 7. Environment Files

### 7.1 Root `.env.example`

```txt
# Local Docker Compose configuration.
# Production Render uses DATABASE_URL directly and does not need POSTGRES_*.
POSTGRES_DB=<set-postgres-db>
POSTGRES_USER=<set-postgres-user>
POSTGRES_PASSWORD=<set-strong-postgres-password>
DATABASE_URL=postgresql+psycopg://<set-postgres-user>:<set-strong-postgres-password>@postgres:5432/<set-postgres-db>
BACKEND_CORS_ORIGINS=http://localhost:3000,http://localhost:5173
TRUSTED_HOSTS=localhost,127.0.0.1
ENABLE_API_DOCS=false
LOW_STOCK_THRESHOLD=5
AUTH_SECRET_KEY=<set-long-random-secret>
ACCESS_TOKEN_EXPIRE_MINUTES=120
PASSWORD_RESET_OTP_EXPIRE_MINUTES=10
PASSWORD_RESET_OTP_ATTEMPT_LIMIT=5
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
PGADMIN_DEFAULT_EMAIL=<set-pgadmin-email>
PGADMIN_DEFAULT_PASSWORD=<set-strong-pgadmin-password>
```

### 7.2 Backend `.env.example`

```txt
# Local backend development configuration.
# Production uses Render environment variables and a Supabase PostgreSQL URL.
APP_ENV=local
DATABASE_URL=postgresql+psycopg://<set-postgres-user>:<set-strong-postgres-password>@localhost:5432/<set-postgres-db>
BACKEND_CORS_ORIGINS=http://localhost:5173,http://localhost:3000
TRUSTED_HOSTS=localhost,127.0.0.1
ENABLE_API_DOCS=false
LOW_STOCK_THRESHOLD=5
AUTH_SECRET_KEY=<set-long-random-secret>
ACCESS_TOKEN_EXPIRE_MINUTES=120
PASSWORD_RESET_OTP_EXPIRE_MINUTES=10
PASSWORD_RESET_OTP_ATTEMPT_LIMIT=5
```

### 7.3 Frontend `.env.example`

```txt
# Local Vite frontend configuration.
# Production Vercel value must be the deployed backend URL plus /api/v1.
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

## 8. Deployment Low-Level Design

### 8.1 Backend Deployment

Recommended platform:

```txt
Render
```

Required environment variables:

```txt
APP_ENV=production
DATABASE_URL=postgresql+psycopg://<supabase-user>:<encoded-password>@<supabase-host>:5432/postgres?sslmode=require
BACKEND_CORS_ORIGINS=<frontend-live-url>
TRUSTED_HOSTS=*.onrender.com
ENABLE_API_DOCS=true
LOW_STOCK_THRESHOLD=5
AUTH_SECRET_KEY=<strong-random-secret>
ACCESS_TOKEN_EXPIRE_MINUTES=120
PASSWORD_RESET_OTP_EXPIRE_MINUTES=10
PASSWORD_RESET_OTP_ATTEMPT_LIMIT=5
```

Start command:

```txt
Use the Docker image default command. It runs Alembic migrations and then starts Gunicorn.
```

Health check:

```txt
/health
```

### 8.2 Frontend Deployment

Recommended platform:

```txt
Vercel
```

Required environment variable:

```txt
VITE_API_BASE_URL=<backend-live-url>/api/v1
```

Build command:

```txt
npm run build
```

Output directory:

```txt
dist
```

### 8.3 Docker Hub

Backend image:

```txt
docker build -t mdimran314/inventory-backend:latest ./backend
docker push mdimran314/inventory-backend:latest
```

## 9. Implementation Sequence

Recommended order:

```txt
1. Create backend scaffold.
2. Add configuration, database session, and health endpoint.
3. Add models and initial Alembic migration.
4. Add product schemas, repository, service, and routes.
5. Add customer schemas, repository, service, and routes.
6. Add order schemas, repository, service, and routes.
7. Add dashboard endpoint.
8. Add backend tests.
9. Create frontend scaffold.
10. Add app shell, routes, store, and RTK Query base API.
11. Implement product page.
12. Implement customer page.
13. Implement order creation and order details.
14. Implement dashboard.
15. Add responsive SCSS modules.
16. Add Dockerfiles and Compose.
17. Run full local Docker validation.
18. Deploy backend, database, and frontend.
19. Update README with deliverables.
```

## 10. Definition of Done

Backend is done when:

```txt
All required endpoints exist.
All business rules are enforced.
Order creation is transactional.
Stock cannot become negative.
OpenAPI docs are available.
Backend tests pass.
```

Frontend is done when:

```txt
Dashboard works.
Product CRUD works.
Customer create/list/delete works.
Order create/list/detail/cancel works.
Forms validate correctly.
Errors and successes are visible.
Mobile and desktop layouts are usable.
```

Docker is done when:

```txt
docker compose up builds all services.
PostgreSQL persists data in a named volume.
Frontend can call backend.
Backend can call database.
Health endpoint works.
```

Deployment is done when:

```txt
Frontend public URL works.
Backend public API URL works.
Frontend talks to deployed backend.
Backend talks to production PostgreSQL.
Docker Hub backend image exists.
README contains all submission links.
```
