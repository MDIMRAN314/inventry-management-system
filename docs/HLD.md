# High-Level Design: Inventory and Order Management System

## 1. Purpose

This document defines the high-level architecture for a production-ready Inventory and Order Management System.

The system enables businesses to manage:

- Products
- Customers
- Orders
- Inventory tracking
- Dashboard summary metrics

The implementation will use:

- React frontend
- FastAPI backend
- PostgreSQL database
- Docker and Docker Compose
- Free-tier deployment platforms

## 2. Architecture Goals

The architecture is designed around the following goals:

- Keep business rules centralized in the backend.
- Use PostgreSQL transactions for inventory correctness.
- Keep frontend server-state management predictable with RTK Query.
- Keep the UI responsive, professional, and assessment-ready.
- Make local development reproducible with Docker Compose.
- Keep deployment simple enough for free hosting platforms.
- Avoid unnecessary infrastructure such as Redis, queues, or microservices.

## 3. Non-Goals

The following are intentionally out of scope for the initial assessment version:

- Authentication and authorization
- Multi-tenant company isolation
- Payment processing
- File uploads
- Email notifications
- Redis caching
- Message queues
- Event-driven architecture
- Advanced reporting and analytics

These can be added later without changing the core domain model.

## 4. System Context

The system has three primary runtime services:

```txt
User Browser
    |
    v
React Frontend
    |
    v
FastAPI Backend
    |
    v
PostgreSQL Database
```

Local development and assessment execution use Docker Compose:

```txt
docker-compose.yml
    |
    |-- frontend service
    |-- backend service
    |-- postgres service
```

Production deployment is split by platform:

- Frontend: Vercel or Netlify
- Backend: Render, Railway, or Fly.io
- Database: Render PostgreSQL, Railway PostgreSQL, or Neon
- Backend image: Docker Hub

## 5. Technology Decisions

### Backend

Use FastAPI with SQLAlchemy and Alembic.

```txt
Python
FastAPI
SQLAlchemy 2.x
Alembic
Pydantic v2
PostgreSQL
Uvicorn/Gunicorn
```

Reasoning:

- FastAPI provides automatic OpenAPI documentation.
- Pydantic gives strong request and response validation.
- SQLAlchemy gives explicit database control.
- Alembic keeps schema changes versioned.
- PostgreSQL provides transactions, constraints, row locks, and numeric precision.

### Frontend

Use React with Redux Toolkit, RTK Query, React Hook Form, Zod, and SCSS Modules.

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

Reasoning:

- RTK Query is the right fit for CRUD-heavy server state.
- Redux Toolkit should be used narrowly for API cache and small global UI state.
- React Hook Form keeps forms performant and simple.
- Zod gives immediate client-side validation.
- SCSS Modules provide scoped, maintainable styling.
- JavaScript matches the assessment requirement.

## 6. High-Level Component Architecture

### Backend Components

```txt
backend/app/
    main.py
    api/
        routes/
            products.py
            customers.py
            orders.py
            dashboard.py
            health.py
        deps.py
    core/
        config.py
        database.py
        exceptions.py
    models/
        product.py
        customer.py
        order.py
        order_item.py
    schemas/
        product.py
        customer.py
        order.py
        dashboard.py
    repositories/
        product_repository.py
        customer_repository.py
        order_repository.py
    services/
        product_service.py
        customer_service.py
        order_service.py
        dashboard_service.py
```

Backend responsibility boundaries:

- Routes handle HTTP concerns only.
- Schemas define validation and response contracts.
- Services own business rules and transactions.
- Repositories own database queries.
- Models define database structure.
- Core owns configuration, database session setup, and shared error handling.

### Frontend Components

```txt
frontend/src/
    app/
        store.js
        hooks.js
    api/
        inventoryApi.js
    components/
        common/
        forms/
        feedback/
        layout/
    features/
        dashboard/
        products/
        customers/
        orders/
    layouts/
        AppLayout.jsx
    routes/
        AppRoutes.jsx
    styles/
        globals.scss
        _reset.scss
        _tokens.scss
        _mixins.scss
        _utilities.scss
```

Frontend responsibility boundaries:

- `api/inventoryApi.js` owns RTK Query endpoints.
- Feature folders own page-level workflows.
- Common components are reusable UI primitives.
- Forms use React Hook Form and Zod.
- SCSS Modules stay colocated with components.
- Global styles only define reset, tokens, layout helpers, and base typography.

## 7. Domain Model

### Product

Represents an item available for sale.

Required fields:

- Product name
- SKU/code
- Price
- Quantity in stock

Key rules:

- SKU must be unique.
- Price must be positive.
- Quantity cannot be negative.
- Product can be soft-deleted or marked inactive if referenced by orders.

### Customer

Represents a buyer.

Required fields:

- Full name
- Email address
- Phone number

Key rules:

- Email must be unique.
- Customer cannot be deleted in a way that corrupts order history.

### Order

Represents a customer's purchase.

Required fields:

- Customer reference
- One or more order items
- Total amount
- Status

Key rules:

- Orders require an existing customer.
- Orders require at least one product.
- Orders cannot be created when stock is insufficient.
- Backend calculates totals.
- Creating an order reduces stock.
- Cancelling an order restores stock.

### Order Item

Represents a product line inside an order.

Required fields:

- Order reference
- Product reference
- Quantity ordered
- Unit price snapshot
- Line total
- Product name snapshot
- SKU snapshot

Snapshots preserve order history when product details change later.

## 8. Conceptual Database Design

```txt
products
    id uuid pk
    name varchar not null
    sku varchar not null unique
    price numeric(12,2) not null
    quantity_in_stock integer not null
    is_active boolean not null
    created_at timestamp not null
    updated_at timestamp not null

customers
    id uuid pk
    full_name varchar not null
    email varchar not null unique
    phone varchar not null
    created_at timestamp not null
    updated_at timestamp not null

orders
    id uuid pk
    customer_id uuid fk customers.id
    total_amount numeric(12,2) not null
    status varchar not null
    created_at timestamp not null
    updated_at timestamp not null

order_items
    id uuid pk
    order_id uuid fk orders.id
    product_id uuid fk products.id
    product_name_snapshot varchar not null
    sku_snapshot varchar not null
    unit_price numeric(12,2) not null
    quantity integer not null
    line_total numeric(12,2) not null
```

Primary relationships:

```txt
customers 1 -- many orders
orders 1 -- many order_items
products 1 -- many order_items
```

Important database constraints:

- Unique product SKU.
- Unique customer email.
- Product quantity check: `quantity_in_stock >= 0`.
- Product price check: `price > 0`.
- Order item quantity check: `quantity > 0`.
- Order total check: `total_amount >= 0`.

## 9. API Design Overview

All application APIs will be versioned:

```txt
/api/v1
```

### Health

```txt
GET /health
```

Purpose:

- Used by Docker, deployment platforms, and manual verification.

### Products

```txt
POST   /api/v1/products
GET    /api/v1/products
GET    /api/v1/products/{id}
PUT    /api/v1/products/{id}
DELETE /api/v1/products/{id}
```

### Customers

```txt
POST   /api/v1/customers
GET    /api/v1/customers
GET    /api/v1/customers/{id}
DELETE /api/v1/customers/{id}
```

### Orders

```txt
POST   /api/v1/orders
GET    /api/v1/orders
GET    /api/v1/orders/{id}
DELETE /api/v1/orders/{id}
```

`DELETE /orders/{id}` is treated as cancellation. It does not physically remove historical order data.

### Dashboard

```txt
GET /api/v1/dashboard/summary
```

Purpose:

- Provide dashboard metrics in one backend-computed response.
- Avoid requiring the frontend to fetch all products, customers, and orders just to compute totals.

Expected response shape:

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

## 10. Business Logic Design

### Product Creation

Flow:

```txt
Validate request
Check SKU uniqueness
Persist product
Return created product
```

Failure cases:

- Duplicate SKU: `409 Conflict`
- Invalid price or quantity: `422 Unprocessable Entity`

### Customer Creation

Flow:

```txt
Validate request
Check email uniqueness
Persist customer
Return created customer
```

Failure cases:

- Duplicate email: `409 Conflict`
- Invalid email or phone: `422 Unprocessable Entity`

### Order Creation

Order creation is the most important consistency boundary.

Flow:

```txt
Validate request
Start database transaction
Validate customer exists
Fetch selected products with row-level locks
Validate each product exists and is active
Validate requested quantities are available
Calculate line totals from database product prices
Calculate order total
Create order
Create order items with product snapshots
Reduce inventory
Commit transaction
Return order details
```

Concurrency rule:

- The backend must lock product rows during order creation to prevent two simultaneous orders from overselling inventory.

Failure cases:

- Customer not found: `404 Not Found`
- Product not found: `404 Not Found`
- Product inactive: `400 Bad Request`
- Insufficient stock: `409 Conflict`
- Invalid quantity: `422 Unprocessable Entity`

### Order Cancellation

Flow:

```txt
Validate order exists
Start database transaction
Lock order and related product rows
Reject if already cancelled
Restore inventory quantities
Mark order as cancelled
Commit transaction
Return cancelled order
```

Failure cases:

- Order not found: `404 Not Found`
- Already cancelled: `409 Conflict`

## 11. Frontend UX Design

The frontend is an operational admin application, not a landing page.

### Layout

Desktop:

- Sidebar navigation
- Top bar
- Main content region
- Data tables for list-heavy views

Mobile:

- Collapsible navigation
- Stacked content
- Cards instead of wide tables
- Touch-friendly controls

Primary routes:

```txt
/dashboard
/products
/customers
/orders
/orders/new
/orders/:id
```

### Dashboard

Displays:

- Total products
- Total customers
- Total orders
- Low stock product count
- Low stock product list

Data source:

```txt
GET /api/v1/dashboard/summary
```

### Product Management

Capabilities:

- Add product
- View product list
- Update product
- Delete product

UX requirements:

- Inline validation for name, SKU, price, and quantity.
- Duplicate SKU errors shown near the SKU field.
- Confirmation before delete.
- Low stock visual indicator.

### Customer Management

Capabilities:

- Add customer
- View customer list
- Delete customer

UX requirements:

- Inline validation for full name, email, and phone.
- Duplicate email errors shown near the email field.
- Confirmation before delete.

### Order Management

Capabilities:

- Create order
- View orders
- View order details
- Cancel order

Order creation UI:

```txt
Step 1: Select customer
Step 2: Add products and quantities
Step 3: Review backend-calculated totals after submission or pre-submit estimate
Step 4: Confirm result
```

Important UX behavior:

- Disable submit while request is in progress.
- Show per-item stock warnings where possible.
- Show insufficient stock errors clearly.
- Do not rely on frontend totals as authoritative.
- Refetch products, orders, and dashboard summary after successful order creation.

## 12. State Management Design

Use RTK Query for server state:

```txt
productsApi
customersApi
ordersApi
dashboardApi
```

RTK Query owns:

- Fetching
- Loading states
- Error states
- API cache
- Cache invalidation
- Refetching

Redux slices are limited to:

- Toast notifications
- Layout UI state
- Optional order draft state if the order form becomes multi-step

Cache invalidation strategy:

```txt
createProduct/updateProduct/deleteProduct -> invalidate Products, Dashboard
createCustomer/deleteCustomer -> invalidate Customers, Dashboard
createOrder/cancelOrder -> invalidate Orders, Products, Dashboard
```

Avoid optimistic inventory updates. Inventory changes must reflect confirmed backend state.

## 13. Error Handling Strategy

Backend error format should be consistent:

```json
{
  "detail": {
    "code": "DUPLICATE_SKU",
    "message": "A product with this SKU already exists.",
    "field": "sku"
  }
}
```

HTTP status usage:

```txt
200 OK                    successful read/update/cancel
201 Created               successful creation
204 No Content            successful delete when no body is returned
400 Bad Request           business rule violation
404 Not Found             missing resource
409 Conflict              uniqueness or inventory conflict
422 Unprocessable Entity  request validation failure
500 Internal Server Error unexpected failure
```

Frontend error handling:

- Field-specific backend errors should be mapped into forms.
- Non-field errors should appear as page alerts or toasts.
- Destructive actions require confirmation.
- Buttons should show loading state while requests are in flight.

## 14. Security and Configuration

Assessment scope does not require authentication. However, the system still needs basic production hygiene.

Configuration rules:

- Do not hardcode credentials.
- Read all environment-specific values from environment variables.
- Provide `.env.example` files.
- Configure CORS through environment variables.
- Use separate local and production URLs.

Important backend environment variables:

```txt
APP_ENV
DATABASE_URL
BACKEND_CORS_ORIGINS
```

Important frontend environment variables:

```txt
VITE_API_BASE_URL
```

## 15. Containerization Design

### Docker Compose Services

```txt
postgres
backend
frontend
```

### PostgreSQL

Requirements:

- Use official PostgreSQL image.
- Use named volume for data persistence.
- Use healthcheck.
- Credentials come from environment variables.

### Backend Container

Requirements:

- Use a slim Python base image.
- Install only runtime dependencies.
- Run migrations before or during startup using a controlled startup command.
- Expose FastAPI through a production server.

### Frontend Container

Requirements:

- Use Node image for build stage.
- Use Nginx Alpine image for runtime stage.
- Serve static production build.
- Route SPA paths to `index.html`.

## 16. Deployment Design

Recommended deployment:

```txt
Frontend: Vercel
Backend: Render
Database: Render PostgreSQL or Neon
Backend image: Docker Hub
```

Deployment configuration:

- Backend `DATABASE_URL` points to production PostgreSQL.
- Backend CORS allows the deployed frontend URL.
- Frontend `VITE_API_BASE_URL` points to deployed backend URL.
- Migrations are run before production backend startup or as a deploy step.

Submission deliverables:

- GitHub repository URL
- Docker Hub backend image URL
- Live frontend URL
- Live backend API URL

## 17. Observability and Operations

Minimum operational support:

- `GET /health`
- Structured application logs
- Clear startup failure if environment variables are missing
- Database connectivity check in health endpoint
- FastAPI OpenAPI docs enabled for review

Optional if time allows:

- Request ID middleware
- Basic timing logs
- Seed script for demo data

## 18. Testing Strategy

Backend tests:

- Product CRUD
- Customer CRUD
- Order creation success
- Order creation insufficient stock
- Order cancellation restores stock
- Duplicate SKU
- Duplicate email
- Validation failures

Frontend tests:

- Form validation behavior
- Product list rendering
- Customer list rendering
- Order form item selection
- Dashboard summary rendering

Integration test focus:

```txt
Create product
Create customer
Create order
Verify stock reduced
Verify dashboard updated
Cancel order
Verify stock restored
```

Concurrency test focus:

```txt
Product starts with limited stock
Multiple concurrent orders request the same stock
Only valid orders succeed
Final stock never becomes negative
```

## 19. Key Architectural Risks

### Inventory Overselling

Risk:

- Two simultaneous orders could consume the same stock.

Mitigation:

- Use database transaction and row-level locks on product rows during order creation.

### API and Frontend Contract Drift

Risk:

- Frontend expects fields that backend does not provide.

Mitigation:

- Use FastAPI OpenAPI docs as the source of truth.
- Keep request and response schemas explicit.

### Free Platform Deployment Constraints

Risk:

- Free services sleep, have limited resources, or differ in networking behavior.

Mitigation:

- Keep infrastructure simple.
- Avoid Redis, queues, and background workers.
- Use environment-variable-based configuration.

### Mobile Table Usability

Risk:

- Product, customer, and order tables may be unusable on mobile.

Mitigation:

- Use responsive card layouts on small screens.
- Keep actions touch-friendly.

## 20. Approved Architecture Summary

The approved system architecture is:

```txt
React + Vite frontend
Redux Toolkit + RTK Query for server state
React Hook Form + Zod for validation
SCSS Modules for UI styling
FastAPI backend
SQLAlchemy + Alembic for database access and migrations
PostgreSQL for persistence and inventory consistency
Docker Compose for local orchestration
Vercel/Render-style deployment for free hosting
```

The core architectural principle is:

```txt
FastAPI owns business correctness.
PostgreSQL owns consistency.
RTK Query owns server-state synchronization.
SCSS Modules own maintainable responsive UI.
Docker Compose owns local runtime orchestration.
```

## 21. Next Step: Low-Level Design

The LLD should define:

- Exact backend package structure.
- Exact SQLAlchemy models.
- Exact Alembic migration plan.
- Exact Pydantic request and response schemas.
- Exact API request and response contracts.
- Service method signatures.
- Repository method signatures.
- RTK Query endpoint definitions.
- Frontend route/component map.
- Form schemas and validation rules.
- SCSS module/component styling conventions.
- Dockerfile and Compose implementation details.
