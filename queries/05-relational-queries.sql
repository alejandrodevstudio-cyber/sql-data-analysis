-- ALEDEV / SQL & Data Analysis
-- Module: Relational Queries

-- @QUERY ID=RQ-001
-- @TITLE Orders with customer names
-- @PROBLEM Support an order review with customer identity.
-- @CONCEPTS INNER JOIN combines matching orders and customers.
-- @EXPECTED Returns 250 order rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT o.order_id, o.order_date, c.first_name, c.last_name FROM orders o INNER JOIN customers c ON c.customer_id = o.customer_id;

-- @QUERY ID=RQ-002
-- @TITLE Customers without orders
-- @PROBLEM Identify dormant accounts.
-- @CONCEPTS LEFT JOIN preserves customers; NULL exposes unmatched rows.
-- @EXPECTED Returns customers not referenced by orders.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT c.customer_id, c.first_name, c.last_name FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL;

-- @QUERY ID=RQ-003
-- @TITLE Products never ordered
-- @PROBLEM Find catalogue items with no sales history.
-- @CONCEPTS LEFT JOIN plus NULL finds products with no items.
-- @EXPECTED Returns never-ordered products.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT p.product_id, p.product_name FROM products p LEFT JOIN order_items oi ON oi.product_id = p.product_id WHERE oi.order_item_id IS NULL;

-- @QUERY ID=RQ-004
-- @TITLE Order item detail
-- @PROBLEM Review individual ordered products.
-- @CONCEPTS Multiple joins traverse order to product.
-- @EXPECTED Returns 600 order-item rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT o.order_id, p.product_name, oi.quantity, oi.unit_price_cents FROM orders o INNER JOIN order_items oi ON oi.order_id = o.order_id INNER JOIN products p ON p.product_id = oi.product_id;

-- @QUERY ID=RQ-005
-- @TITLE Customer purchasing history
-- @PROBLEM Build a customer order history.
-- @CONCEPTS LEFT JOIN includes customers with no orders.
-- @EXPECTED Returns customer/order combinations.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT c.customer_id, c.first_name, c.last_name, o.order_id, o.order_date FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id ORDER BY c.customer_id, o.order_id;

-- @QUERY ID=RQ-006
-- @TITLE Department employee analysis
-- @PROBLEM Review department staffing.
-- @CONCEPTS INNER JOIN connects employees to departments.
-- @EXPECTED Returns 40 employee assignments.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT d.department_name, e.employee_id, e.first_name, e.last_name FROM departments d INNER JOIN employees e ON e.department_id = d.department_id;

-- @QUERY ID=RQ-007
-- @TITLE Department staffing with empty departments
-- @PROBLEM Compare departments including possible empty ones.
-- @CONCEPTS LEFT JOIN preserves departments with no employees.
-- @EXPECTED Returns one row per department.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT d.department_name, COUNT(e.employee_id) AS employee_count FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_id, d.department_name;

-- @QUERY ID=RQ-008
-- @TITLE Many-to-many order products
-- @PROBLEM Inspect the resolved order-product relationship.
-- @CONCEPTS Order_items resolves the many-to-many relationship.
-- @EXPECTED Returns 600 order-product links.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT o.order_id, p.product_id, p.product_name FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id;

-- @QUERY ID=RQ-009
-- @TITLE Anti-join customers
-- @PROBLEM Use NOT EXISTS to identify customers without orders.
-- @CONCEPTS NOT EXISTS is an anti-join pattern.
-- @EXPECTED Returns customers with no orders.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT c.customer_id, c.first_name, c.last_name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);

-- @QUERY ID=RQ-010
-- @TITLE Employee location cross join
-- @PROBLEM Explore theoretical department-location combinations.
-- @CONCEPTS CROSS JOIN creates a Cartesian combination.
-- @EXPECTED Returns limited department-employee combinations.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
SELECT d.department_name, d.location, e.employee_id FROM departments d CROSS JOIN employees e LIMIT 100;

-- @QUERY ID=RQ-011
-- @TITLE Employees sharing locations
-- @PROBLEM Find employee pairs within the same department location.
-- @CONCEPTS Self-join style compares employee pairs.
-- @EXPECTED Returns unique pairs where both belong to the same location department.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
SELECT e1.employee_id AS employee_one, e2.employee_id AS employee_two, d.location FROM employees e1 JOIN employees e2 ON e1.employee_id < e2.employee_id JOIN departments d ON d.department_id = e1.department_id AND d.department_id = e2.department_id;

-- @QUERY ID=RQ-012
-- @TITLE Product sales quantity
-- @PROBLEM Measure units sold by product.
-- @CONCEPTS LEFT JOIN retains never-ordered products.
-- @EXPECTED Returns one row per product.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT p.product_name, SUM(oi.quantity) AS units_sold FROM products p LEFT JOIN order_items oi ON oi.product_id = p.product_id GROUP BY p.product_id, p.product_name;

-- @QUERY ID=RQ-013
-- @TITLE Customers and completed order counts
-- @PROBLEM Identify repeat completed-order customers.
-- @CONCEPTS Join predicate limits counts without dropping customers.
-- @EXPECTED Returns one row per customer.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT c.customer_id, c.first_name, c.last_name, COUNT(o.order_id) AS completed_orders FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'completed' GROUP BY c.customer_id, c.first_name, c.last_name;

-- @QUERY ID=RQ-014
-- @TITLE Complex order report
-- @PROBLEM Combine customer, order, item and product attributes.
-- @CONCEPTS Four-table join creates a line-level report.
-- @EXPECTED Returns 600 line rows.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
SELECT c.country, o.order_id, p.category, oi.quantity, oi.unit_price_cents FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id;

-- @QUERY ID=RQ-015
-- @TITLE Department payroll with location
-- @PROBLEM Create a staffing and payroll report.
-- @CONCEPTS Relational aggregation summarizes each department.
-- @EXPECTED Returns 6 department rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT d.department_name, d.location, COUNT(e.employee_id) AS employee_count, COALESCE(SUM(e.salary_cents), 0) AS payroll_cents FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_id, d.department_name, d.location;
