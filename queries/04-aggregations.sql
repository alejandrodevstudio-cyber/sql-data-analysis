-- ALEDEV / SQL & Data Analysis
-- Module: Aggregations

-- @QUERY ID=AG-001
-- @TITLE Customer count
-- @PROBLEM Measure customer base size.
-- @CONCEPTS COUNT(*) counts rows.
-- @EXPECTED Returns one value.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT COUNT(*) AS customer_count FROM customers;

-- @QUERY ID=AG-002
-- @TITLE Customer countries
-- @PROBLEM Count customers by country.
-- @CONCEPTS GROUP BY partitions rows for COUNT.
-- @EXPECTED One row per country.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT country, COUNT(*) AS customer_count FROM customers GROUP BY country ORDER BY customer_count DESC, country;

-- @QUERY ID=AG-003
-- @TITLE Product price summary
-- @PROBLEM Summarize catalogue pricing.
-- @CONCEPTS Returns multiple aggregates in one pass.
-- @EXPECTED Returns one summary row.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT COUNT(*) AS product_count, MIN(unit_price_cents) AS min_cents, MAX(unit_price_cents) AS max_cents, AVG(unit_price_cents) AS avg_cents FROM products;

-- @QUERY ID=AG-004
-- @TITLE Inventory stock
-- @PROBLEM Measure total units in stock.
-- @CONCEPTS SUM totals stock quantities.
-- @EXPECTED Returns one total.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT SUM(stock_quantity) AS total_units FROM products;

-- @QUERY ID=AG-005
-- @TITLE Countries with many customers
-- @PROBLEM Identify major markets.
-- @CONCEPTS HAVING filters grouped results.
-- @EXPECTED Returns qualifying countries.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT country, COUNT(*) AS customer_count FROM customers GROUP BY country HAVING COUNT(*) >= 10;

-- @QUERY ID=AG-006
-- @TITLE Distinct order countries
-- @PROBLEM Count countries represented through orders.
-- @CONCEPTS COUNT(DISTINCT ...) removes duplicate countries.
-- @EXPECTED Returns one count.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT COUNT(DISTINCT c.country) AS ordered_customer_countries FROM orders o JOIN customers c ON c.customer_id = o.customer_id;

-- @QUERY ID=AG-007
-- @TITLE Conditional order status counts
-- @PROBLEM Create an operational status pivot.
-- @CONCEPTS Conditional aggregation counts matching statuses.
-- @EXPECTED Returns one status summary row.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT COUNT(*) AS all_orders, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders, SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders FROM orders;

-- @QUERY ID=AG-008
-- @TITLE Department payroll
-- @PROBLEM Compare workforce size and salary totals.
-- @CONCEPTS Joins and aggregates departments and employees.
-- @EXPECTED Returns one row per department.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT d.department_name, COUNT(e.employee_id) AS employee_count, SUM(e.salary_cents) AS payroll_cents, AVG(e.salary_cents) AS average_salary_cents FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_id, d.department_name;

-- @QUERY ID=AG-009
-- @TITLE Product category summary
-- @PROBLEM Summarize pricing and inventory by category.
-- @CONCEPTS Combines multiple category aggregates.
-- @EXPECTED Returns one row per category.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT category, COUNT(*) AS product_count, AVG(unit_price_cents) AS avg_price_cents, SUM(stock_quantity) AS stock_units FROM products GROUP BY category;

-- @QUERY ID=AG-010
-- @TITLE Order status summary
-- @PROBLEM Measure order volume and average identifiers by status.
-- @CONCEPTS Multiple aggregates describe each status group.
-- @EXPECTED Returns one row per status.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT status, COUNT(*) AS order_count, MIN(order_id) AS first_order_id, MAX(order_id) AS last_order_id FROM orders GROUP BY status;
