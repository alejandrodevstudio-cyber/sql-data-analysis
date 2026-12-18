# NEXORA Analytics Data Dictionary

All dates use ISO 8601 `YYYY-MM-DD`. Monetary values are integer euro cents. Basis points use 1/100 of one percent (10,000 = 100%).

## customers

| Column | Type | Constraints / values |
|---|---|---|
| customer_id | INTEGER | Primary key |
| first_name | TEXT | Required |
| last_name | TEXT | Required |
| email | TEXT | Required, case-insensitive unique synthetic example.com address |
| country | TEXT | Required |
| city | TEXT | Required |
| registration_date | TEXT | Required ISO 8601 date |
| customer_segment | TEXT | consumer, small_business, enterprise, or student |

## products

| Column | Type | Constraints / values |
|---|---|---|
| product_id | INTEGER | Primary key |
| product_name | TEXT | Required, unique |
| category | TEXT | Required |
| description | TEXT | Required |
| unit_price_cents | INTEGER | Non-negative euro cents |
| cost_price_cents | INTEGER | Non-negative euro cents |
| stock_quantity | INTEGER | Non-negative |
| is_active | INTEGER | 1 active, 0 inactive |

## orders

| Column | Type | Constraints / values |
|---|---|---|
| order_id | INTEGER | Primary key |
| customer_id | INTEGER | Required foreign key to customers |
| order_date | TEXT | Required ISO 8601 date |
| status | TEXT | pending, processing, shipped, completed, or cancelled |
| payment_method | TEXT | credit_card, debit_card, paypal, bank_transfer, or invoice |

## order_items

| Column | Type | Constraints / values |
|---|---|---|
| order_item_id | INTEGER | Primary key |
| order_id | INTEGER | Required foreign key to orders |
| product_id | INTEGER | Required foreign key to products |
| quantity | INTEGER | Greater than zero |
| unit_price_cents | INTEGER | Non-negative euro cents transaction snapshot |
| discount_basis_points | INTEGER | 0 through 10,000 |

## departments

| Column | Type | Constraints / values |
|---|---|---|
| department_id | INTEGER | Primary key |
| department_name | TEXT | Required, unique |
| location | TEXT | Required |
| annual_budget_cents | INTEGER | Non-negative euro cents |

## employees

| Column | Type | Constraints / values |
|---|---|---|
| employee_id | INTEGER | Primary key |
| department_id | INTEGER | Required foreign key to departments |
| first_name | TEXT | Required |
| last_name | TEXT | Required |
| job_title | TEXT | Required |
| salary_cents | INTEGER | Non-negative euro cents |
| hire_date | TEXT | Required ISO 8601 date |
| employment_status | TEXT | active, on_leave, or terminated |
