-- ALEDEV / SQL & Data Analysis
-- Module: Subqueries and CTEs

-- @QUERY ID=SC-001
-- @TITLE Above-average priced products
-- @PROBLEM Identify premium catalogue items.
-- @CONCEPTS Scalar subquery supplies the average threshold.
-- @EXPECTED Returns products above the catalogue average.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT * FROM products WHERE unit_price_cents > (SELECT AVG(unit_price_cents) FROM products);

-- @QUERY ID=SC-002
-- @TITLE Customers in priority countries
-- @PROBLEM Reuse a country subquery.
-- @CONCEPTS IN subquery supplies a set of values.
-- @EXPECTED Returns customers in the selected countries.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT * FROM customers WHERE country IN (SELECT DISTINCT country FROM customers WHERE country IN ('Ireland', 'Spain'));

-- @QUERY ID=SC-003
-- @TITLE Customers with orders
-- @PROBLEM Find customers represented in orders.
-- @CONCEPTS EXISTS tests correlated membership.
-- @EXPECTED Returns customers that have at least one order.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT * FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);

-- @QUERY ID=SC-004
-- @TITLE Customers without orders
-- @PROBLEM Find customers absent from order history.
-- @CONCEPTS NOT EXISTS tests absence in a correlated subquery.
-- @EXPECTED Returns customers with no orders.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT * FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);

-- @QUERY ID=SC-005
-- @TITLE Correlated customer order count
-- @PROBLEM Compare each customer with their order count.
-- @CONCEPTS Correlated subquery runs per customer.
-- @EXPECTED Returns 100 customer rows.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
SELECT c.customer_id, c.first_name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id) AS order_count FROM customers c;

-- @QUERY ID=SC-006
-- @TITLE Product sales derived table
-- @PROBLEM Analyze an aggregated derived table.
-- @CONCEPTS Derived table becomes a relation for outer filtering.
-- @EXPECTED Returns categories with sales.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT * FROM (SELECT p.category, SUM(oi.quantity) AS units_sold FROM products p JOIN order_items oi ON oi.product_id = p.product_id GROUP BY p.category) sales WHERE units_sold > 0;

-- @QUERY ID=SC-007
-- @TITLE Customer order CTE
-- @PROBLEM Stage customer order counts.
-- @CONCEPTS CTE prepares grouped results for joining.
-- @EXPECTED Returns 100 customer rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
WITH customer_orders AS (SELECT customer_id, COUNT(*) AS order_count FROM orders GROUP BY customer_id) SELECT c.customer_id, c.first_name, COALESCE(co.order_count, 0) AS order_count FROM customers c LEFT JOIN customer_orders co ON co.customer_id = c.customer_id;

-- @QUERY ID=SC-008
-- @TITLE Multiple CTEs
-- @PROBLEM Stage order and item metrics separately.
-- @CONCEPTS Multiple CTEs isolate two analytical stages.
-- @EXPECTED Returns one row per customer.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH order_totals AS (SELECT order_id, COUNT(*) AS item_count FROM order_items GROUP BY order_id), completed AS (SELECT * FROM orders WHERE status = 'completed') SELECT c.customer_id, COUNT(DISTINCT co.order_id) AS completed_orders, COALESCE(SUM(ot.item_count), 0) AS completed_item_lines FROM customers c LEFT JOIN completed co ON co.customer_id = c.customer_id LEFT JOIN order_totals ot ON ot.order_id = co.order_id GROUP BY c.customer_id;

-- @QUERY ID=SC-009
-- @TITLE Recursive number series
-- @PROBLEM Generate a small bounded number sequence.
-- @CONCEPTS Recursive CTE repeatedly adds rows until the boundary.
-- @EXPECTED Returns integers 1 through 12.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
WITH RECURSIVE numbers(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM numbers WHERE n < 12) SELECT n FROM numbers;

-- @QUERY ID=SC-010
-- @TITLE Multi-stage product analysis
-- @PROBLEM Calculate product sales and rank by quantity.
-- @CONCEPTS Multiple CTE-style stages calculate and filter against an average.
-- @EXPECTED Returns products at or above average sales.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH product_sales AS (SELECT oi.product_id, SUM(oi.quantity) AS units_sold FROM order_items oi GROUP BY oi.product_id), market_average AS (SELECT AVG(units_sold) AS avg_units FROM product_sales) SELECT p.product_name, ps.units_sold FROM product_sales ps JOIN market_average ma ON ps.units_sold >= ma.avg_units JOIN products p ON p.product_id = ps.product_id;
