-- ALEDEV / SQL & Data Analysis
-- Module: Business Intelligence

-- @QUERY ID=BI-001
-- @TITLE Completed order net sales
-- @PROBLEM Calculate recognised completed-order net sales.
-- @CONCEPTS Applies historical prices and basis-point discounts with half-up rounding per line.
-- @EXPECTED Returns one recognised-sales summary.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH line_net AS (SELECT oi.order_item_id, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM order_items oi JOIN orders o ON o.order_id = oi.order_id WHERE o.status = 'completed') SELECT SUM(net_cents) AS net_sales_cents, SUM(net_cents) / 100.0 AS net_sales_euros FROM line_net;

-- @QUERY ID=BI-002
-- @TITLE Monthly revenue trend
-- @PROBLEM Report completed sales by order month.
-- @CONCEPTS Groups rounded historical line net values by ISO month.
-- @EXPECTED Returns monthly revenue rows.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH line_net AS (SELECT substr(o.order_date, 1, 7) AS year_month, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed') SELECT year_month, SUM(net_cents) AS net_sales_cents FROM line_net GROUP BY year_month ORDER BY year_month;

-- @QUERY ID=BI-003
-- @TITLE Average completed order value
-- @PROBLEM Measure average recognised value per completed order.
-- @CONCEPTS Aggregates line nets to orders before averaging.
-- @EXPECTED Returns one average value.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH order_net AS (SELECT o.order_id, SUM(((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000) AS net_cents FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed' GROUP BY o.order_id) SELECT AVG(net_cents) AS average_order_cents, AVG(net_cents) / 100.0 AS average_order_euros FROM order_net;

-- @QUERY ID=BI-004
-- @TITLE Best-selling products
-- @PROBLEM Rank products by completed-order quantity.
-- @CONCEPTS Aggregates completed order quantities by product.
-- @EXPECTED Returns products ranked by units.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT p.product_id, p.product_name, SUM(oi.quantity) AS units_sold FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status = 'completed' GROUP BY p.product_id, p.product_name ORDER BY units_sold DESC, p.product_id;

-- @QUERY ID=BI-005
-- @TITLE Revenue by category
-- @PROBLEM Measure completed net sales by product category.
-- @CONCEPTS Groups rounded historical line nets by category.
-- @EXPECTED Returns category revenue rows.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH line_net AS (SELECT p.category, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status = 'completed') SELECT category, SUM(net_cents) AS net_sales_cents FROM line_net GROUP BY category ORDER BY net_sales_cents DESC;

-- @QUERY ID=BI-006
-- @TITLE Revenue by country
-- @PROBLEM Measure completed sales by customer country.
-- @CONCEPTS Groups line revenue by customer country.
-- @EXPECTED Returns country revenue rows.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH line_net AS (SELECT c.country, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM orders o JOIN customers c ON c.customer_id = o.customer_id JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed') SELECT country, SUM(net_cents) AS net_sales_cents FROM line_net GROUP BY country ORDER BY net_sales_cents DESC;

-- @QUERY ID=BI-007
-- @TITLE Customer lifetime revenue
-- @PROBLEM Measure completed net revenue per customer.
-- @CONCEPTS Aggregates historical completed revenue for each customer.
-- @EXPECTED Returns purchasing customers ranked by lifetime revenue.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH line_net AS (SELECT o.customer_id, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed') SELECT c.customer_id, c.first_name, c.last_name, SUM(ln.net_cents) AS lifetime_cents FROM customers c JOIN line_net ln ON ln.customer_id = c.customer_id GROUP BY c.customer_id, c.first_name, c.last_name ORDER BY lifetime_cents DESC;

-- @QUERY ID=BI-008
-- @TITLE Customer repeat purchase rate
-- @PROBLEM Measure the share of completed purchasers with more than one completed order.
-- @CONCEPTS Floating rate is presentation; customer groups identify repeat purchasers.
-- @EXPECTED Returns one rate or NULL if no purchasers.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
WITH purchasers AS (SELECT customer_id, COUNT(*) AS completed_orders FROM orders WHERE status = 'completed' GROUP BY customer_id) SELECT SUM(CASE WHEN completed_orders > 1 THEN 1 ELSE 0 END) * 1.0 / COUNT(*) AS repeat_purchase_rate FROM purchasers;

-- @QUERY ID=BI-009
-- @TITLE Inventory valuation
-- @PROBLEM Estimate inventory catalogue value.
-- @CONCEPTS Multiplies quantity by current catalogue cents.
-- @EXPECTED Returns one inventory valuation.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT SUM(stock_quantity * unit_price_cents) AS inventory_value_cents, SUM(stock_quantity * unit_price_cents) / 100.0 AS inventory_value_euros FROM products;

-- @QUERY ID=BI-010
-- @TITLE Department workforce and payroll
-- @PROBLEM Compare staff and payroll by department.
-- @CONCEPTS Combines workforce count and salary sum.
-- @EXPECTED Returns 6 department rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT d.department_name, d.location, COUNT(e.employee_id) AS employee_count, SUM(e.salary_cents) AS payroll_cents, SUM(e.salary_cents) / 100.0 AS payroll_euros FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_id, d.department_name, d.location;
