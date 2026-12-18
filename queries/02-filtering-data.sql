-- ALEDEV / SQL & Data Analysis
-- Module: Filtering Data

-- @QUERY ID=FD-001
-- @TITLE Customers in Ireland
-- @PROBLEM Find customers in a specific market.
-- @CONCEPTS Equality predicate filters rows.
-- @EXPECTED Returns only Irish customers.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE country = 'Ireland';

-- @QUERY ID=FD-002
-- @TITLE Orders not pending
-- @PROBLEM Find work that has moved beyond pending.
-- @CONCEPTS Inequality predicate excludes pending orders.
-- @EXPECTED Returns non-pending orders.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM orders WHERE status <> 'pending';

-- @QUERY ID=FD-003
-- @TITLE Expensive products
-- @PROBLEM Identify products priced above EUR 500.
-- @CONCEPTS Numeric greater-than comparison.
-- @EXPECTED Returns products above the threshold.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM products WHERE unit_price_cents > 50000;

-- @QUERY ID=FD-004
-- @TITLE Low-stock products
-- @PROBLEM Find products with fewer than 10 units.
-- @CONCEPTS Numeric less-than comparison.
-- @EXPECTED Returns low-stock products.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM products WHERE stock_quantity < 10;

-- @QUERY ID=FD-005
-- @TITLE Irish enterprise customers
-- @PROBLEM Target enterprise customers in Ireland.
-- @CONCEPTS AND combines predicates.
-- @EXPECTED Returns Irish enterprise customers.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE country = 'Ireland' AND customer_segment = 'enterprise';

-- @QUERY ID=FD-006
-- @TITLE Irish or Spanish customers
-- @PROBLEM Find customers in two priority markets.
-- @CONCEPTS OR permits either market.
-- @EXPECTED Returns customers in either country.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE country = 'Ireland' OR country = 'Spain';

-- @QUERY ID=FD-007
-- @TITLE Non-cancelled orders
-- @PROBLEM Exclude cancelled orders from operational review.
-- @CONCEPTS NOT negates the cancelled predicate.
-- @EXPECTED Returns all statuses except cancelled.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM orders WHERE NOT status = 'cancelled';

-- @QUERY ID=FD-008
-- @TITLE Priority market customers
-- @PROBLEM Find customers in an allowed market list.
-- @CONCEPTS IN tests membership in a list.
-- @EXPECTED Returns customers in any listed country.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE country IN ('Ireland', 'Spain', 'Portugal');

-- @QUERY ID=FD-009
-- @TITLE Customers outside priority markets
-- @PROBLEM Identify customers not in priority markets.
-- @CONCEPTS NOT IN excludes listed values.
-- @EXPECTED Returns customers outside the list.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE country NOT IN ('Ireland', 'Spain', 'Portugal');

-- @QUERY ID=FD-010
-- @TITLE Mid-range products
-- @PROBLEM Find products priced from EUR 100 through EUR 500.
-- @CONCEPTS BETWEEN includes both boundaries.
-- @EXPECTED Returns products in the inclusive range.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM products WHERE unit_price_cents BETWEEN 10000 AND 50000;

-- @QUERY ID=FD-011
-- @TITLE Customers with example.com suffix
-- @PROBLEM Validate synthetic example.com addresses.
-- @CONCEPTS LIKE performs pattern matching.
-- @EXPECTED Returns synthetic customer emails.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE email LIKE '%@example.com';

-- @QUERY ID=FD-012
-- @TITLE Non-example email review
-- @PROBLEM Demonstrate exclusion of reserved addresses.
-- @CONCEPTS NOT LIKE excludes matching patterns.
-- @EXPECTED Normally returns zero synthetic rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE email NOT LIKE '%@example.com';

-- @QUERY ID=FD-013
-- @TITLE Orders in 2025
-- @PROBLEM Review orders from a fixed reporting year.
-- @CONCEPTS Date text filters use ISO 8601 lexical ordering.
-- @EXPECTED Returns 2025 orders.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT * FROM orders WHERE order_date >= '2025-01-01' AND order_date < '2026-01-01';

-- @QUERY ID=FD-014
-- @TITLE No NULL customer emails
-- @PROBLEM Demonstrate NULL handling on a required column.
-- @CONCEPTS IS NOT NULL filters NULL values; schema email is required.
-- @EXPECTED Returns 100 rows because email is NOT NULL.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE email IS NOT NULL;

-- @QUERY ID=FD-015
-- @TITLE Combined operational filter
-- @PROBLEM Find active, in-stock enterprise or small-business products/customer context.
-- @CONCEPTS Combines AND and a range predicate.
-- @EXPECTED Returns products meeting every operational condition.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT * FROM products WHERE is_active = 1 AND stock_quantity > 0 AND unit_price_cents BETWEEN 5000 AND 100000;
