-- ALEDEV / SQL & Data Analysis
-- Module: Basic Queries

-- @QUERY ID=BQ-001
-- @TITLE Retrieve all customers
-- @PROBLEM Review the complete customer reference dataset.
-- @CONCEPTS Basic projection of every customer row.
-- @EXPECTED Returns 100 customer rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers;

-- @QUERY ID=BQ-002
-- @TITLE Retrieve all products
-- @PROBLEM Review the complete product catalogue.
-- @CONCEPTS Basic projection of every product row.
-- @EXPECTED Returns 30 product rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM products;

-- @QUERY ID=BQ-003
-- @TITLE Customer names and emails
-- @PROBLEM Prepare a customer contact export.
-- @CONCEPTS Selects three named columns.
-- @EXPECTED Returns 100 rows with customer identity and email.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT first_name, last_name, email FROM customers;

-- @QUERY ID=BQ-004
-- @TITLE Product names and stock
-- @PROBLEM Identify inventory records for an operations review.
-- @CONCEPTS Projects the product name and stock quantity.
-- @EXPECTED Returns 30 rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT product_name, stock_quantity FROM products;

-- @QUERY ID=BQ-005
-- @TITLE Unique customer countries
-- @PROBLEM Identify markets represented in the customer base.
-- @CONCEPTS DISTINCT removes duplicate country values.
-- @EXPECTED Returns the represented country list.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT DISTINCT country FROM customers ORDER BY country;

-- @QUERY ID=BQ-006
-- @TITLE Unique product categories
-- @PROBLEM Review catalogue category coverage.
-- @CONCEPTS DISTINCT removes duplicate categories.
-- @EXPECTED Returns one row per category.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT DISTINCT category FROM products ORDER BY category;

-- @QUERY ID=BQ-007
-- @TITLE Employee names and titles
-- @PROBLEM Prepare an employee directory.
-- @CONCEPTS Projects employee identity and role.
-- @EXPECTED Returns 40 rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT first_name, last_name, job_title FROM employees;

-- @QUERY ID=BQ-008
-- @TITLE Customer names with aliases
-- @PROBLEM Create report-friendly customer name columns.
-- @CONCEPTS Aliases rename output columns.
-- @EXPECTED Returns 100 rows with given_name and family_name.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT first_name AS given_name, last_name AS family_name FROM customers;

-- @QUERY ID=BQ-009
-- @TITLE Product prices in euros
-- @PROBLEM Present catalogue prices in euros.
-- @CONCEPTS Divides integer cents by 100 for display.
-- @EXPECTED Returns 30 rows; floating display conversion is presentation only.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT product_name, unit_price_cents / 100.0 AS price_euros FROM products;

-- @QUERY ID=BQ-010
-- @TITLE Employee salaries in euros
-- @PROBLEM Present payroll values in euros.
-- @CONCEPTS Divides integer cents by 100 for display.
-- @EXPECTED Returns 40 rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT first_name, last_name, salary_cents / 100.0 AS salary_euros FROM employees;

-- @QUERY ID=BQ-011
-- @TITLE Product costs and stock
-- @PROBLEM Prepare a product cost and inventory review.
-- @CONCEPTS Projects cost converted to euros and stock.
-- @EXPECTED Returns 30 rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT product_name, cost_price_cents / 100.0 AS cost_euros, stock_quantity FROM products;

-- @QUERY ID=BQ-012
-- @TITLE Unique customer segments
-- @PROBLEM Review the customer segmentation model.
-- @CONCEPTS DISTINCT removes duplicate segment values.
-- @EXPECTED Returns the configured segment values represented.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT DISTINCT customer_segment FROM customers ORDER BY customer_segment;

-- @QUERY ID=BQ-013
-- @TITLE Department budgets in euros
-- @PROBLEM Present department budgets for reporting.
-- @CONCEPTS Converts budget cents to euros for display.
-- @EXPECTED Returns 6 rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT department_name, annual_budget_cents / 100.0 AS annual_budget_euros FROM departments;

-- @QUERY ID=BQ-014
-- @TITLE Unique employment statuses
-- @PROBLEM Review workforce status categories.
-- @CONCEPTS DISTINCT removes duplicate status values.
-- @EXPECTED Returns represented status values.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT DISTINCT employment_status FROM employees ORDER BY employment_status;

-- @QUERY ID=BQ-015
-- @TITLE Gross profit per product unit
-- @PROBLEM Compare selling and cost values per unit.
-- @CONCEPTS Subtracts cost cents from selling cents.
-- @EXPECTED Returns 30 rows; this is unit gross margin before discounts.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT product_name, (unit_price_cents - cost_price_cents) / 100.0 AS gross_profit_euros FROM products;

-- @QUERY ID=BQ-016
-- @TITLE Employee role and salary
-- @PROBLEM Review employee compensation.
-- @CONCEPTS Projects role and converted salary.
-- @EXPECTED Returns 40 rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT first_name, job_title, salary_cents / 100.0 AS salary_euros FROM employees;

-- @QUERY ID=BQ-017
-- @TITLE Unique payment methods
-- @PROBLEM Review payment options observed in orders.
-- @CONCEPTS DISTINCT removes duplicate payment methods.
-- @EXPECTED Returns observed allowed payment methods.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT DISTINCT payment_method FROM orders ORDER BY payment_method;

-- @QUERY ID=BQ-018
-- @TITLE Product selling and cost prices
-- @PROBLEM Compare catalogue selling and cost values.
-- @CONCEPTS Converts both monetary fields for display.
-- @EXPECTED Returns 30 rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT product_name, unit_price_cents / 100.0 AS selling_euros, cost_price_cents / 100.0 AS cost_euros FROM products;

-- @QUERY ID=BQ-019
-- @TITLE Average monthly department budgets
-- @PROBLEM Estimate monthly budget allocations.
-- @CONCEPTS Uses floating presentation division only after cent arithmetic.
-- @EXPECTED Returns 6 rows; / 12.0 avoids integer division.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT department_name, annual_budget_cents / 12.0 / 100.0 AS average_monthly_budget_euros FROM departments;

-- @QUERY ID=BQ-020
-- @TITLE Stock valuation at selling prices
-- @PROBLEM Estimate inventory value using catalogue prices.
-- @CONCEPTS Multiplies stock quantity by catalogue cents.
-- @EXPECTED Returns 30 rows; this is a catalogue-value estimate.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT product_name, stock_quantity * unit_price_cents / 100.0 AS stock_value_euros FROM products;
