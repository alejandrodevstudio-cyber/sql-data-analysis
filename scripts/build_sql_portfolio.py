import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
QUERIES = ROOT / "queries"


def q(sql):
    return sql.strip()


MODULES = {
    "01-basic-queries": ("Basic Queries", [
        ("BQ-001", "Retrieve all customers", "Review the complete customer reference dataset.", q("SELECT * FROM customers"), "Basic projection of every customer row.", "Returns 100 customer rows.", "Beginner", True),
        ("BQ-002", "Retrieve all products", "Review the complete product catalogue.", q("SELECT * FROM products"), "Basic projection of every product row.", "Returns 30 product rows.", "Beginner", True),
        ("BQ-003", "Customer names and emails", "Prepare a customer contact export.", q("SELECT first_name, last_name, email FROM customers"), "Selects three named columns.", "Returns 100 rows with customer identity and email.", "Beginner", True),
        ("BQ-004", "Product names and stock", "Identify inventory records for an operations review.", q("SELECT product_name, stock_quantity FROM products"), "Projects the product name and stock quantity.", "Returns 30 rows.", "Beginner", True),
        ("BQ-005", "Unique customer countries", "Identify markets represented in the customer base.", q("SELECT DISTINCT country FROM customers ORDER BY country"), "DISTINCT removes duplicate country values.", "Returns the represented country list.", "Beginner", True),
        ("BQ-006", "Unique product categories", "Review catalogue category coverage.", q("SELECT DISTINCT category FROM products ORDER BY category"), "DISTINCT removes duplicate categories.", "Returns one row per category.", "Beginner", True),
        ("BQ-007", "Employee names and titles", "Prepare an employee directory.", q("SELECT first_name, last_name, job_title FROM employees"), "Projects employee identity and role.", "Returns 40 rows.", "Beginner", True),
        ("BQ-008", "Customer names with aliases", "Create report-friendly customer name columns.", q("SELECT first_name AS given_name, last_name AS family_name FROM customers"), "Aliases rename output columns.", "Returns 100 rows with given_name and family_name.", "Beginner", True),
        ("BQ-009", "Product prices in euros", "Present catalogue prices in euros.", q("SELECT product_name, unit_price_cents / 100.0 AS price_euros FROM products"), "Divides integer cents by 100 for display.", "Returns 30 rows; floating display conversion is presentation only.", "Beginner", True),
        ("BQ-010", "Employee salaries in euros", "Present payroll values in euros.", q("SELECT first_name, last_name, salary_cents / 100.0 AS salary_euros FROM employees"), "Divides integer cents by 100 for display.", "Returns 40 rows.", "Beginner", True),
        ("BQ-011", "Product costs and stock", "Prepare a product cost and inventory review.", q("SELECT product_name, cost_price_cents / 100.0 AS cost_euros, stock_quantity FROM products"), "Projects cost converted to euros and stock.", "Returns 30 rows.", "Beginner", True),
        ("BQ-012", "Unique customer segments", "Review the customer segmentation model.", q("SELECT DISTINCT customer_segment FROM customers ORDER BY customer_segment"), "DISTINCT removes duplicate segment values.", "Returns the configured segment values represented.", "Beginner", True),
        ("BQ-013", "Department budgets in euros", "Present department budgets for reporting.", q("SELECT department_name, annual_budget_cents / 100.0 AS annual_budget_euros FROM departments"), "Converts budget cents to euros for display.", "Returns 6 rows.", "Beginner", True),
        ("BQ-014", "Unique employment statuses", "Review workforce status categories.", q("SELECT DISTINCT employment_status FROM employees ORDER BY employment_status"), "DISTINCT removes duplicate status values.", "Returns represented status values.", "Beginner", True),
        ("BQ-015", "Gross profit per product unit", "Compare selling and cost values per unit.", q("SELECT product_name, (unit_price_cents - cost_price_cents) / 100.0 AS gross_profit_euros FROM products"), "Subtracts cost cents from selling cents.", "Returns 30 rows; this is unit gross margin before discounts.", "Beginner", True),
        ("BQ-016", "Employee role and salary", "Review employee compensation.", q("SELECT first_name, job_title, salary_cents / 100.0 AS salary_euros FROM employees"), "Projects role and converted salary.", "Returns 40 rows.", "Beginner", True),
        ("BQ-017", "Unique payment methods", "Review payment options observed in orders.", q("SELECT DISTINCT payment_method FROM orders ORDER BY payment_method"), "DISTINCT removes duplicate payment methods.", "Returns observed allowed payment methods.", "Beginner", True),
        ("BQ-018", "Product selling and cost prices", "Compare catalogue selling and cost values.", q("SELECT product_name, unit_price_cents / 100.0 AS selling_euros, cost_price_cents / 100.0 AS cost_euros FROM products"), "Converts both monetary fields for display.", "Returns 30 rows.", "Beginner", True),
        ("BQ-019", "Average monthly department budgets", "Estimate monthly budget allocations.", q("SELECT department_name, annual_budget_cents / 12.0 / 100.0 AS average_monthly_budget_euros FROM departments"), "Uses floating presentation division only after cent arithmetic.", "Returns 6 rows; / 12.0 avoids integer division.", "Beginner", True),
        ("BQ-020", "Stock valuation at selling prices", "Estimate inventory value using catalogue prices.", q("SELECT product_name, stock_quantity * unit_price_cents / 100.0 AS stock_value_euros FROM products"), "Multiplies stock quantity by catalogue cents.", "Returns 30 rows; this is a catalogue-value estimate.", "Beginner", True),
    ]),
    "02-filtering-data": ("Filtering Data", [
        ("FD-001", "Customers in Ireland", "Find customers in a specific market.", q("SELECT * FROM customers WHERE country = 'Ireland'"), "Equality predicate filters rows.", "Returns only Irish customers.", "Beginner", True),
        ("FD-002", "Orders not pending", "Find work that has moved beyond pending.", q("SELECT * FROM orders WHERE status <> 'pending'"), "Inequality predicate excludes pending orders.", "Returns non-pending orders.", "Beginner", True),
        ("FD-003", "Expensive products", "Identify products priced above EUR 500.", q("SELECT * FROM products WHERE unit_price_cents > 50000"), "Numeric greater-than comparison.", "Returns products above the threshold.", "Beginner", True),
        ("FD-004", "Low-stock products", "Find products with fewer than 10 units.", q("SELECT * FROM products WHERE stock_quantity < 10"), "Numeric less-than comparison.", "Returns low-stock products.", "Beginner", True),
        ("FD-005", "Irish enterprise customers", "Target enterprise customers in Ireland.", q("SELECT * FROM customers WHERE country = 'Ireland' AND customer_segment = 'enterprise'"), "AND combines predicates.", "Returns Irish enterprise customers.", "Beginner", True),
        ("FD-006", "Irish or Spanish customers", "Find customers in two priority markets.", q("SELECT * FROM customers WHERE country = 'Ireland' OR country = 'Spain'"), "OR permits either market.", "Returns customers in either country.", "Beginner", True),
        ("FD-007", "Non-cancelled orders", "Exclude cancelled orders from operational review.", q("SELECT * FROM orders WHERE NOT status = 'cancelled'"), "NOT negates the cancelled predicate.", "Returns all statuses except cancelled.", "Beginner", True),
        ("FD-008", "Priority market customers", "Find customers in an allowed market list.", q("SELECT * FROM customers WHERE country IN ('Ireland', 'Spain', 'Portugal')"), "IN tests membership in a list.", "Returns customers in any listed country.", "Beginner", True),
        ("FD-009", "Customers outside priority markets", "Identify customers not in priority markets.", q("SELECT * FROM customers WHERE country NOT IN ('Ireland', 'Spain', 'Portugal')"), "NOT IN excludes listed values.", "Returns customers outside the list.", "Beginner", True),
        ("FD-010", "Mid-range products", "Find products priced from EUR 100 through EUR 500.", q("SELECT * FROM products WHERE unit_price_cents BETWEEN 10000 AND 50000"), "BETWEEN includes both boundaries.", "Returns products in the inclusive range.", "Beginner", True),
        ("FD-011", "Customers with example.com suffix", "Validate synthetic example.com addresses.", q("SELECT * FROM customers WHERE email LIKE '%@example.com'"), "LIKE performs pattern matching.", "Returns synthetic customer emails.", "Beginner", True),
        ("FD-012", "Non-example email review", "Demonstrate exclusion of reserved addresses.", q("SELECT * FROM customers WHERE email NOT LIKE '%@example.com'"), "NOT LIKE excludes matching patterns.", "Normally returns zero synthetic rows.", "Beginner", True),
        ("FD-013", "Orders in 2025", "Review orders from a fixed reporting year.", q("SELECT * FROM orders WHERE order_date >= '2025-01-01' AND order_date < '2026-01-01'"), "Date text filters use ISO 8601 lexical ordering.", "Returns 2025 orders.", "Intermediate", True),
        ("FD-014", "No NULL customer emails", "Demonstrate NULL handling on a required column.", q("SELECT * FROM customers WHERE email IS NOT NULL"), "IS NOT NULL filters NULL values; schema email is required.", "Returns 100 rows because email is NOT NULL.", "Beginner", True),
        ("FD-015", "Combined operational filter", "Find active, in-stock enterprise or small-business products/customer context.", q("SELECT * FROM products WHERE is_active = 1 AND stock_quantity > 0 AND unit_price_cents BETWEEN 5000 AND 100000"), "Combines AND and a range predicate.", "Returns products meeting every operational condition.", "Intermediate", True),
    ]),
    "03-sorting-and-limiting": ("Sorting and Limiting", [
        ("SL-001", "Customers ascending", "Review customer names alphabetically.", q("SELECT * FROM customers ORDER BY last_name ASC, first_name ASC"), "ASC sorts ascending; multiple keys resolve ties.", "Deterministically sorted customer rows.", "Beginner", True),
        ("SL-002", "Most expensive products", "Find premium catalogue items.", q("SELECT * FROM products ORDER BY unit_price_cents DESC"), "DESC sorts numeric cents descending.", "Products ordered by selling price.", "Beginner", True),
        ("SL-003", "Employees by salary", "Review compensation from low to high.", q("SELECT * FROM employees ORDER BY salary_cents ASC, employee_id ASC"), "Multiple sort keys with deterministic tie-breaker.", "Employees ordered by salary.", "Beginner", True),
        ("SL-004", "Top 10 products", "Present the ten highest catalogue prices.", q("SELECT * FROM products ORDER BY unit_price_cents DESC, product_id ASC LIMIT 10"), "Combines top-N selection and tie-breaking.", "Returns at most 10 products.", "Beginner", True),
        ("SL-005", "Bottom 10 products", "Present the ten lowest catalogue prices.", q("SELECT * FROM products ORDER BY unit_price_cents ASC, product_id ASC LIMIT 10"), "Ascending sort selects lower values.", "Returns at most 10 products.", "Beginner", True),
        ("SL-006", "Customers page 2", "Demonstrate offset-based customer pagination.", q("SELECT * FROM customers ORDER BY customer_id ASC LIMIT 20 OFFSET 20"), "LIMIT controls page size; OFFSET skips prior rows.", "Returns customer IDs 21-40 if present.", "Beginner", True),
        ("SL-007", "Orders newest first", "Review recent order activity.", q("SELECT * FROM orders ORDER BY order_date DESC, order_id DESC"), "Sorts ISO dates and breaks ties.", "Orders ordered newest to oldest.", "Beginner", True),
        ("SL-008", "Departments by budget", "Rank department budget allocations.", q("SELECT * FROM departments ORDER BY annual_budget_cents DESC, department_id ASC"), "Descending budget with stable identifier tie-breaker.", "Departments ordered by budget.", "Beginner", True),
        ("SL-009", "Deterministic customer directory", "Create stable alphabetical exports.", q("SELECT customer_id, last_name, first_name FROM customers ORDER BY last_name ASC, first_name ASC, customer_id ASC"), "A final unique tie-breaker makes output reproducible.", "Deterministic customer directory.", "Intermediate", True),
        ("SL-010", "Third page of products", "Demonstrate stable pagination with a composite key.", q("SELECT * FROM products ORDER BY category ASC, product_name ASC LIMIT 5 OFFSET 10"), "LIMIT/OFFSET paginate a deterministic ordering.", "Returns up to 5 product rows.", "Intermediate", True),
    ]),
    "04-aggregations": ("Aggregations", [
        ("AG-001", "Customer count", "Measure customer base size.", q("SELECT COUNT(*) AS customer_count FROM customers"), "COUNT(*) counts rows.", "Returns one value.", "Beginner", True),
        ("AG-002", "Customer countries", "Count customers by country.", q("SELECT country, COUNT(*) AS customer_count FROM customers GROUP BY country ORDER BY customer_count DESC, country"), "GROUP BY partitions rows for COUNT.", "One row per country.", "Beginner", True),
        ("AG-003", "Product price summary", "Summarize catalogue pricing.", q("SELECT COUNT(*) AS product_count, MIN(unit_price_cents) AS min_cents, MAX(unit_price_cents) AS max_cents, AVG(unit_price_cents) AS avg_cents FROM products"), "Returns multiple aggregates in one pass.", "Returns one summary row.", "Beginner", True),
        ("AG-004", "Inventory stock", "Measure total units in stock.", q("SELECT SUM(stock_quantity) AS total_units FROM products"), "SUM totals stock quantities.", "Returns one total.", "Beginner", True),
        ("AG-005", "Countries with many customers", "Identify major markets.", q("SELECT country, COUNT(*) AS customer_count FROM customers GROUP BY country HAVING COUNT(*) >= 10"), "HAVING filters grouped results.", "Returns qualifying countries.", "Intermediate", True),
        ("AG-006", "Distinct order countries", "Count countries represented through orders.", q("SELECT COUNT(DISTINCT c.country) AS ordered_customer_countries FROM orders o JOIN customers c ON c.customer_id = o.customer_id"), "COUNT(DISTINCT ...) removes duplicate countries.", "Returns one count.", "Intermediate", True),
        ("AG-007", "Conditional order status counts", "Create an operational status pivot.", q("SELECT COUNT(*) AS all_orders, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders, SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders FROM orders"), "Conditional aggregation counts matching statuses.", "Returns one status summary row.", "Intermediate", True),
        ("AG-008", "Department payroll", "Compare workforce size and salary totals.", q("SELECT d.department_name, COUNT(e.employee_id) AS employee_count, SUM(e.salary_cents) AS payroll_cents, AVG(e.salary_cents) AS average_salary_cents FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_id, d.department_name"), "Joins and aggregates departments and employees.", "Returns one row per department.", "Intermediate", True),
        ("AG-009", "Product category summary", "Summarize pricing and inventory by category.", q("SELECT category, COUNT(*) AS product_count, AVG(unit_price_cents) AS avg_price_cents, SUM(stock_quantity) AS stock_units FROM products GROUP BY category"), "Combines multiple category aggregates.", "Returns one row per category.", "Intermediate", True),
        ("AG-010", "Order status summary", "Measure order volume and average identifiers by status.", q("SELECT status, COUNT(*) AS order_count, MIN(order_id) AS first_order_id, MAX(order_id) AS last_order_id FROM orders GROUP BY status"), "Multiple aggregates describe each status group.", "Returns one row per status.", "Intermediate", True),
    ]),
}


def add(module, entries):
    MODULES[module] = (MODULES[module][0], MODULES[module][1] + entries)


add("02-filtering-data", [])

MODULES["05-relational-queries"] = ("Relational Queries", [
    ("RQ-001", "Orders with customer names", "Support an order review with customer identity.", q("SELECT o.order_id, o.order_date, c.first_name, c.last_name FROM orders o INNER JOIN customers c ON c.customer_id = o.customer_id"), "INNER JOIN combines matching orders and customers.", "Returns 250 order rows.", "Intermediate", True),
    ("RQ-002", "Customers without orders", "Identify dormant accounts.", q("SELECT c.customer_id, c.first_name, c.last_name FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL"), "LEFT JOIN preserves customers; NULL exposes unmatched rows.", "Returns customers not referenced by orders.", "Intermediate", True),
    ("RQ-003", "Products never ordered", "Find catalogue items with no sales history.", q("SELECT p.product_id, p.product_name FROM products p LEFT JOIN order_items oi ON oi.product_id = p.product_id WHERE oi.order_item_id IS NULL"), "LEFT JOIN plus NULL finds products with no items.", "Returns never-ordered products.", "Intermediate", True),
    ("RQ-004", "Order item detail", "Review individual ordered products.", q("SELECT o.order_id, p.product_name, oi.quantity, oi.unit_price_cents FROM orders o INNER JOIN order_items oi ON oi.order_id = o.order_id INNER JOIN products p ON p.product_id = oi.product_id"), "Multiple joins traverse order to product.", "Returns 600 order-item rows.", "Intermediate", True),
    ("RQ-005", "Customer purchasing history", "Build a customer order history.", q("SELECT c.customer_id, c.first_name, c.last_name, o.order_id, o.order_date FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id ORDER BY c.customer_id, o.order_id"), "LEFT JOIN includes customers with no orders.", "Returns customer/order combinations.", "Intermediate", True),
    ("RQ-006", "Department employee analysis", "Review department staffing.", q("SELECT d.department_name, e.employee_id, e.first_name, e.last_name FROM departments d INNER JOIN employees e ON e.department_id = d.department_id"), "INNER JOIN connects employees to departments.", "Returns 40 employee assignments.", "Intermediate", True),
    ("RQ-007", "Department staffing with empty departments", "Compare departments including possible empty ones.", q("SELECT d.department_name, COUNT(e.employee_id) AS employee_count FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_id, d.department_name"), "LEFT JOIN preserves departments with no employees.", "Returns one row per department.", "Intermediate", True),
    ("RQ-008", "Many-to-many order products", "Inspect the resolved order-product relationship.", q("SELECT o.order_id, p.product_id, p.product_name FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id"), "Order_items resolves the many-to-many relationship.", "Returns 600 order-product links.", "Intermediate", True),
    ("RQ-009", "Anti-join customers", "Use NOT EXISTS to identify customers without orders.", q("SELECT c.customer_id, c.first_name, c.last_name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)"), "NOT EXISTS is an anti-join pattern.", "Returns customers with no orders.", "Intermediate", True),
    ("RQ-010", "Employee location cross join", "Explore theoretical department-location combinations.", q("SELECT d.department_name, d.location, e.employee_id FROM departments d CROSS JOIN employees e LIMIT 100"), "CROSS JOIN creates a Cartesian combination.", "Returns limited department-employee combinations.", "Advanced", True),
    ("RQ-011", "Employees sharing locations", "Find employee pairs within the same department location.", q("SELECT e1.employee_id AS employee_one, e2.employee_id AS employee_two, d.location FROM employees e1 JOIN employees e2 ON e1.employee_id < e2.employee_id JOIN departments d ON d.department_id = e1.department_id AND d.department_id = e2.department_id"), "Self-join style compares employee pairs.", "Returns unique pairs where both belong to the same location department.", "Advanced", True),
    ("RQ-012", "Product sales quantity", "Measure units sold by product.", q("SELECT p.product_name, SUM(oi.quantity) AS units_sold FROM products p LEFT JOIN order_items oi ON oi.product_id = p.product_id GROUP BY p.product_id, p.product_name"), "LEFT JOIN retains never-ordered products.", "Returns one row per product.", "Intermediate", True),
    ("RQ-013", "Customers and completed order counts", "Identify repeat completed-order customers.", q("SELECT c.customer_id, c.first_name, c.last_name, COUNT(o.order_id) AS completed_orders FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'completed' GROUP BY c.customer_id, c.first_name, c.last_name"), "Join predicate limits counts without dropping customers.", "Returns one row per customer.", "Intermediate", True),
    ("RQ-014", "Complex order report", "Combine customer, order, item and product attributes.", q("SELECT c.country, o.order_id, p.category, oi.quantity, oi.unit_price_cents FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id"), "Four-table join creates a line-level report.", "Returns 600 line rows.", "Advanced", True),
    ("RQ-015", "Department payroll with location", "Create a staffing and payroll report.", q("SELECT d.department_name, d.location, COUNT(e.employee_id) AS employee_count, COALESCE(SUM(e.salary_cents), 0) AS payroll_cents FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_id, d.department_name, d.location"), "Relational aggregation summarizes each department.", "Returns 6 department rows.", "Intermediate", True),
])

MODULES["06-data-manipulation"] = ("Data Manipulation", [
    ("DM-001", "Safe isolated insert", "Demonstrate inserting a synthetic customer.", q("BEGIN;\nINSERT INTO customers (customer_id, first_name, last_name, email, country, city, registration_date, customer_segment) VALUES (999901, 'Demo', 'Customer', 'demo999901@example.com', 'Ireland', 'Dublin', '2025-01-01', 'student');\nROLLBACK;"), "BEGIN and ROLLBACK keep the demonstration isolated.", "Inserts one row and rolls it back.", "Intermediate", False),
    ("DM-002", "Safe isolated update", "Demonstrate updating a product stock value.", q("BEGIN;\nUPDATE products SET stock_quantity = stock_quantity + 1 WHERE product_id = 1;\nROLLBACK;"), "UPDATE changes matching rows inside a transaction.", "Updates product 1 then rolls back.", "Intermediate", False),
    ("DM-003", "Safe isolated delete", "Demonstrate deleting an inserted fixture.", q("BEGIN;\nINSERT INTO customers (customer_id, first_name, last_name, email, country, city, registration_date, customer_segment) VALUES (999902, 'Delete', 'Fixture', 'delete999902@example.com', 'Ireland', 'Dublin', '2025-01-01', 'student');\nDELETE FROM customers WHERE customer_id = 999902;\nROLLBACK;"), "DELETE removes matching rows; transaction protects data.", "Temporarily inserts and deletes a fixture.", "Intermediate", False),
    ("DM-004", "Explicit transaction rollback", "Demonstrate atomicity for multiple changes.", q("BEGIN;\nINSERT INTO customers (customer_id, first_name, last_name, email, country, city, registration_date, customer_segment) VALUES (999903, 'Atomic', 'Fixture', 'atomic999903@example.com', 'Spain', 'Madrid', '2025-01-01', 'consumer');\nUPDATE products SET stock_quantity = stock_quantity + 5 WHERE product_id = 1;\nROLLBACK;"), "A transaction makes the changes one atomic unit.", "Both changes are rolled back.", "Intermediate", False),
    ("DM-005", "Safe isolated upsert", "Demonstrate conflict handling for a product.", q("BEGIN;\nINSERT INTO products (product_id, product_name, category, description, unit_price_cents, cost_price_cents, stock_quantity, is_active) VALUES (1, 'Nexora Laptop', 'Laptops', 'Upsert fixture', 89900, 50000, 10, 1)\nON CONFLICT(product_id) DO UPDATE SET description = excluded.description;\nROLLBACK;"), "ON CONFLICT performs an upsert-style update.", "Updates product 1 in the transaction then rolls back.", "Advanced", False),
])

MODULES["07-subqueries-and-ctes"] = ("Subqueries and CTEs", [
    ("SC-001", "Above-average priced products", "Identify premium catalogue items.", q("SELECT * FROM products WHERE unit_price_cents > (SELECT AVG(unit_price_cents) FROM products)"), "Scalar subquery supplies the average threshold.", "Returns products above the catalogue average.", "Intermediate", True),
    ("SC-002", "Customers in priority countries", "Reuse a country subquery.", q("SELECT * FROM customers WHERE country IN (SELECT DISTINCT country FROM customers WHERE country IN ('Ireland', 'Spain'))"), "IN subquery supplies a set of values.", "Returns customers in the selected countries.", "Intermediate", True),
    ("SC-003", "Customers with orders", "Find customers represented in orders.", q("SELECT * FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)"), "EXISTS tests correlated membership.", "Returns customers that have at least one order.", "Intermediate", True),
    ("SC-004", "Customers without orders", "Find customers absent from order history.", q("SELECT * FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)"), "NOT EXISTS tests absence in a correlated subquery.", "Returns customers with no orders.", "Intermediate", True),
    ("SC-005", "Correlated customer order count", "Compare each customer with their order count.", q("SELECT c.customer_id, c.first_name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id) AS order_count FROM customers c"), "Correlated subquery runs per customer.", "Returns 100 customer rows.", "Advanced", True),
    ("SC-006", "Product sales derived table", "Analyze an aggregated derived table.", q("SELECT * FROM (SELECT p.category, SUM(oi.quantity) AS units_sold FROM products p JOIN order_items oi ON oi.product_id = p.product_id GROUP BY p.category) sales WHERE units_sold > 0"), "Derived table becomes a relation for outer filtering.", "Returns categories with sales.", "Intermediate", True),
    ("SC-007", "Customer order CTE", "Stage customer order counts.", q("WITH customer_orders AS (SELECT customer_id, COUNT(*) AS order_count FROM orders GROUP BY customer_id) SELECT c.customer_id, c.first_name, COALESCE(co.order_count, 0) AS order_count FROM customers c LEFT JOIN customer_orders co ON co.customer_id = c.customer_id"), "CTE prepares grouped results for joining.", "Returns 100 customer rows.", "Intermediate", True),
    ("SC-008", "Multiple CTEs", "Stage order and item metrics separately.", q("WITH order_totals AS (SELECT order_id, COUNT(*) AS item_count FROM order_items GROUP BY order_id), completed AS (SELECT * FROM orders WHERE status = 'completed') SELECT c.customer_id, COUNT(DISTINCT co.order_id) AS completed_orders, COALESCE(SUM(ot.item_count), 0) AS completed_item_lines FROM customers c LEFT JOIN completed co ON co.customer_id = c.customer_id LEFT JOIN order_totals ot ON ot.order_id = co.order_id GROUP BY c.customer_id"), "Multiple CTEs isolate two analytical stages.", "Returns one row per customer.", "Advanced", True),
    ("SC-009", "Recursive number series", "Generate a small bounded number sequence.", q("WITH RECURSIVE numbers(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM numbers WHERE n < 12) SELECT n FROM numbers"), "Recursive CTE repeatedly adds rows until the boundary.", "Returns integers 1 through 12.", "Intermediate", True),
    ("SC-010", "Multi-stage product analysis", "Calculate product sales and rank by quantity.", q("WITH product_sales AS (SELECT oi.product_id, SUM(oi.quantity) AS units_sold FROM order_items oi GROUP BY oi.product_id), market_average AS (SELECT AVG(units_sold) AS avg_units FROM product_sales) SELECT p.product_name, ps.units_sold FROM product_sales ps JOIN market_average ma ON ps.units_sold >= ma.avg_units JOIN products p ON p.product_id = ps.product_id"), "Multiple CTE-style stages calculate and filter against an average.", "Returns products at or above average sales.", "Advanced", True),
])

MODULES["08-window-functions"] = ("Window Functions", [
    ("WF-001", "Product price row numbers", "Create deterministic product price ranks.", q("SELECT product_id, product_name, unit_price_cents, ROW_NUMBER() OVER (ORDER BY unit_price_cents DESC, product_id ASC) AS price_row FROM products"), "ROW_NUMBER assigns deterministic sequential positions.", "Returns 30 product rows.", "Intermediate", True),
    ("WF-002", "Employee salary ranks", "Compare employee salary ranks.", q("SELECT employee_id, salary_cents, RANK() OVER (ORDER BY salary_cents DESC) AS salary_rank, DENSE_RANK() OVER (ORDER BY salary_cents DESC) AS dense_salary_rank FROM employees"), "RANK and DENSE_RANK differ when ties occur.", "Returns 40 employee rows.", "Intermediate", True),
    ("WF-003", "Running product inventory", "Calculate cumulative stock in catalogue order.", q("SELECT product_id, product_name, stock_quantity, SUM(stock_quantity) OVER (ORDER BY product_id ASC ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_stock FROM products"), "Window SUM uses an explicit running frame.", "Returns 30 rows with cumulative stock.", "Advanced", True),
    ("WF-004", "Employee salary lag and lead", "Compare adjacent employee salaries in deterministic order.", q("SELECT employee_id, salary_cents, LAG(salary_cents) OVER (ORDER BY employee_id) AS previous_salary, LEAD(salary_cents) OVER (ORDER BY employee_id) AS next_salary FROM employees"), "LAG and LEAD access adjacent partition rows.", "Returns 40 rows.", "Intermediate", True),
    ("WF-005", "Department salary partition", "Calculate employee salary rank within department.", q("SELECT employee_id, department_id, salary_cents, ROW_NUMBER() OVER (PARTITION BY department_id ORDER BY salary_cents DESC, employee_id ASC) AS department_salary_row, AVG(salary_cents) OVER (PARTITION BY department_id) AS department_average_salary FROM employees"), "Partitioned windows restart for each department.", "Returns 40 rows.", "Advanced", True),
])

MODULES["09-business-intelligence"] = ("Business Intelligence", [
    ("BI-001", "Completed order net sales", "Calculate recognised completed-order net sales.", q("WITH line_net AS (SELECT oi.order_item_id, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM order_items oi JOIN orders o ON o.order_id = oi.order_id WHERE o.status = 'completed') SELECT SUM(net_cents) AS net_sales_cents, SUM(net_cents) / 100.0 AS net_sales_euros FROM line_net"), "Applies historical prices and basis-point discounts with half-up rounding per line.", "Returns one recognised-sales summary.", "Advanced", True),
    ("BI-002", "Monthly revenue trend", "Report completed sales by order month.", q("WITH line_net AS (SELECT substr(o.order_date, 1, 7) AS year_month, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed') SELECT year_month, SUM(net_cents) AS net_sales_cents FROM line_net GROUP BY year_month ORDER BY year_month"), "Groups rounded historical line net values by ISO month.", "Returns monthly revenue rows.", "Advanced", True),
    ("BI-003", "Average completed order value", "Measure average recognised value per completed order.", q("WITH order_net AS (SELECT o.order_id, SUM(((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000) AS net_cents FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed' GROUP BY o.order_id) SELECT AVG(net_cents) AS average_order_cents, AVG(net_cents) / 100.0 AS average_order_euros FROM order_net"), "Aggregates line nets to orders before averaging.", "Returns one average value.", "Advanced", True),
    ("BI-004", "Best-selling products", "Rank products by completed-order quantity.", q("SELECT p.product_id, p.product_name, SUM(oi.quantity) AS units_sold FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status = 'completed' GROUP BY p.product_id, p.product_name ORDER BY units_sold DESC, p.product_id"), "Aggregates completed order quantities by product.", "Returns products ranked by units.", "Intermediate", True),
    ("BI-005", "Revenue by category", "Measure completed net sales by product category.", q("WITH line_net AS (SELECT p.category, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM orders o JOIN order_items oi ON oi.order_id = o.order_id JOIN products p ON p.product_id = oi.product_id WHERE o.status = 'completed') SELECT category, SUM(net_cents) AS net_sales_cents FROM line_net GROUP BY category ORDER BY net_sales_cents DESC"), "Groups rounded historical line nets by category.", "Returns category revenue rows.", "Advanced", True),
    ("BI-006", "Revenue by country", "Measure completed sales by customer country.", q("WITH line_net AS (SELECT c.country, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM orders o JOIN customers c ON c.customer_id = o.customer_id JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed') SELECT country, SUM(net_cents) AS net_sales_cents FROM line_net GROUP BY country ORDER BY net_sales_cents DESC"), "Groups line revenue by customer country.", "Returns country revenue rows.", "Advanced", True),
    ("BI-007", "Customer lifetime revenue", "Measure completed net revenue per customer.", q("WITH line_net AS (SELECT o.customer_id, ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed') SELECT c.customer_id, c.first_name, c.last_name, SUM(ln.net_cents) AS lifetime_cents FROM customers c JOIN line_net ln ON ln.customer_id = c.customer_id GROUP BY c.customer_id, c.first_name, c.last_name ORDER BY lifetime_cents DESC"), "Aggregates historical completed revenue for each customer.", "Returns purchasing customers ranked by lifetime revenue.", "Advanced", True),
    ("BI-008", "Customer repeat purchase rate", "Measure the share of completed purchasers with more than one completed order.", q("WITH purchasers AS (SELECT customer_id, COUNT(*) AS completed_orders FROM orders WHERE status = 'completed' GROUP BY customer_id) SELECT SUM(CASE WHEN completed_orders > 1 THEN 1 ELSE 0 END) * 1.0 / COUNT(*) AS repeat_purchase_rate FROM purchasers"), "Floating rate is presentation; customer groups identify repeat purchasers.", "Returns one rate or NULL if no purchasers.", "Advanced", True),
    ("BI-009", "Inventory valuation", "Estimate inventory catalogue value.", q("SELECT SUM(stock_quantity * unit_price_cents) AS inventory_value_cents, SUM(stock_quantity * unit_price_cents) / 100.0 AS inventory_value_euros FROM products"), "Multiplies quantity by current catalogue cents.", "Returns one inventory valuation.", "Intermediate", True),
    ("BI-010", "Department workforce and payroll", "Compare staff and payroll by department.", q("SELECT d.department_name, d.location, COUNT(e.employee_id) AS employee_count, SUM(e.salary_cents) AS payroll_cents, SUM(e.salary_cents) / 100.0 AS payroll_euros FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.department_id, d.department_name, d.location"), "Combines workforce count and salary sum.", "Returns 6 department rows.", "Intermediate", True),
])


FILE_NAMES = {
    "01-basic-queries": "01-basic-queries.sql",
    "02-filtering-data": "02-filtering-data.sql",
    "03-sorting-and-limiting": "03-sorting-and-limiting.sql",
    "04-aggregations": "04-aggregations.sql",
    "05-relational-queries": "05-relational-queries.sql",
    "06-data-manipulation": "06-data-manipulation.sql",
    "07-subqueries-and-ctes": "07-subqueries-and-ctes.sql",
    "08-window-functions": "08-window-functions.sql",
    "09-business-intelligence": "09-business-intelligence.sql",
}


def write_sql_files():
    QUERIES.mkdir(parents=True, exist_ok=True)
    catalogue = []
    for module, (module_title, entries) in MODULES.items():
        lines = [f"-- ALEDEV / SQL & Data Analysis", f"-- Module: {module_title}", ""]
        for identifier, title, problem, sql_text, concepts, expected, difficulty, read_only in entries:
            lines.extend([
                f"-- @QUERY ID={identifier}",
                f"-- @TITLE {title}",
                f"-- @PROBLEM {problem}",
                f"-- @CONCEPTS {concepts}",
                f"-- @EXPECTED {expected}",
                f"-- @DIFFICULTY {difficulty}",
                f"-- @CLASSIFICATION {'read-only' if read_only else 'mutation'}",
                sql_text.rstrip().rstrip(";") + ";",
                "",
            ])
            catalogue.append({
                "id": identifier,
                "title": title,
                "module": module,
                "difficulty": difficulty,
                "sql_file": "queries/" + FILE_NAMES[module],
                "description": problem,
                "classification": "read-only" if read_only else "mutation",
            })
        (QUERIES / FILE_NAMES[module]).write_text("\n".join(lines), encoding="utf-8", newline="\n")
    (QUERIES / "catalogue.json").write_text(json.dumps(catalogue, indent=2) + "\n", encoding="utf-8", newline="\n")
    print("Wrote 100 SQL examples and queries/catalogue.json")


if __name__ == "__main__":
    write_sql_files()
