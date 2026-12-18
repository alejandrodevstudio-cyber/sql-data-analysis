-- ALEDEV / SQL & Data Analysis
-- Module: Data Manipulation

-- @QUERY ID=DM-001
-- @TITLE Safe isolated insert
-- @PROBLEM Demonstrate inserting a synthetic customer.
-- @CONCEPTS BEGIN and ROLLBACK keep the demonstration isolated.
-- @EXPECTED Inserts one row and rolls it back.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION mutation
BEGIN;
INSERT INTO customers (customer_id, first_name, last_name, email, country, city, registration_date, customer_segment) VALUES (999901, 'Demo', 'Customer', 'demo999901@example.com', 'Ireland', 'Dublin', '2025-01-01', 'student');
ROLLBACK;

-- @QUERY ID=DM-002
-- @TITLE Safe isolated update
-- @PROBLEM Demonstrate updating a product stock value.
-- @CONCEPTS UPDATE changes matching rows inside a transaction.
-- @EXPECTED Updates product 1 then rolls back.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION mutation
BEGIN;
UPDATE products SET stock_quantity = stock_quantity + 1 WHERE product_id = 1;
ROLLBACK;

-- @QUERY ID=DM-003
-- @TITLE Safe isolated delete
-- @PROBLEM Demonstrate deleting an inserted fixture.
-- @CONCEPTS DELETE removes matching rows; transaction protects data.
-- @EXPECTED Temporarily inserts and deletes a fixture.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION mutation
BEGIN;
INSERT INTO customers (customer_id, first_name, last_name, email, country, city, registration_date, customer_segment) VALUES (999902, 'Delete', 'Fixture', 'delete999902@example.com', 'Ireland', 'Dublin', '2025-01-01', 'student');
DELETE FROM customers WHERE customer_id = 999902;
ROLLBACK;

-- @QUERY ID=DM-004
-- @TITLE Explicit transaction rollback
-- @PROBLEM Demonstrate atomicity for multiple changes.
-- @CONCEPTS A transaction makes the changes one atomic unit.
-- @EXPECTED Both changes are rolled back.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION mutation
BEGIN;
INSERT INTO customers (customer_id, first_name, last_name, email, country, city, registration_date, customer_segment) VALUES (999903, 'Atomic', 'Fixture', 'atomic999903@example.com', 'Spain', 'Madrid', '2025-01-01', 'consumer');
UPDATE products SET stock_quantity = stock_quantity + 5 WHERE product_id = 1;
ROLLBACK;

-- @QUERY ID=DM-005
-- @TITLE Safe isolated upsert
-- @PROBLEM Demonstrate conflict handling for a product.
-- @CONCEPTS ON CONFLICT performs an upsert-style update.
-- @EXPECTED Updates product 1 in the transaction then rolls back.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION mutation
BEGIN;
INSERT INTO products (product_id, product_name, category, description, unit_price_cents, cost_price_cents, stock_quantity, is_active) VALUES (1, 'Nexora Laptop', 'Laptops', 'Upsert fixture', 89900, 50000, 10, 1)
ON CONFLICT(product_id) DO UPDATE SET description = excluded.description;
ROLLBACK;
