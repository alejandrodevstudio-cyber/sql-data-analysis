# NEXORA Analytics Database Design

## Overview

The NEXORA Analytics foundation models a fictional technology business. Six normalised tables represent customers, products, orders, order items, departments, and employees. SQLite enforces relationships and constraints when connections enable `PRAGMA foreign_keys = ON`.

## Entity relationships

- A customer can place zero or many orders.
- An order belongs to exactly one customer.
- An order contains one or many order items.
- A product can appear in zero or many order items.
- A department employs zero or many employees.
- An employee belongs to exactly one department.

```mermaid
erDiagram
    CUSTOMERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : referenced_by
    DEPARTMENTS ||--o{ EMPLOYEES : employs

    CUSTOMERS {
        INTEGER customer_id PK
        TEXT email UK
    }
    ORDERS {
        INTEGER order_id PK
        INTEGER customer_id FK
    }
    ORDER_ITEMS {
        INTEGER order_item_id PK
        INTEGER order_id FK
        INTEGER product_id FK
    }
    PRODUCTS {
        INTEGER product_id PK
        TEXT product_name UK
    }
    DEPARTMENTS {
        INTEGER department_id PK
        TEXT department_name UK
    }
    EMPLOYEES {
        INTEGER employee_id PK
        INTEGER department_id FK
    }
```

## Normalisation

Each entity has a single primary purpose. Customer and product attributes are stored once and referenced by orders and order items. The many-to-many relationship between orders and products is represented by `order_items`. Order items snapshot the transaction unit price so later catalog changes do not rewrite history.

## Keys and constraints

Primary keys identify records. Foreign keys enforce relationships. Unique constraints protect customer emails and named products/departments. `NOT NULL`, `CHECK`, and default constraints restrict missing or invalid values. `orders.status`, payment methods, segments, and employee statuses use explicit allowed-value checks.

## Data types and units

SQLite dynamic types are constrained by schema declarations and checks. Monetary fields are INTEGER euro cents: for example, 12,900 means EUR 129.00. This avoids binary floating-point rounding errors. `discount_basis_points` is an integer where 10,000 equals 100 percent. Dates are ISO 8601 `YYYY-MM-DD` text values.

## Transactions and integrity

Seed SQL is wrapped in a transaction. Initialisation executes schema and seed SQL, enables foreign-key enforcement, and checks `PRAGMA foreign_key_check` and `PRAGMA integrity_check`. Utilities should enable foreign keys on every connection; SQLite does not retain this setting across connections.

## Synthetic data and reproducibility

`generate_seed_data.py` uses `random.Random(20260417)` and fixed date ranges to generate the seed deterministically. The seed contains no real individuals or private records; example.com addresses are reserved synthetic addresses. The fixed generator and seed SQL allow automated tests and database recreation to remain reproducible.
