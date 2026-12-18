-- ALEDEV / SQL & Data Analysis
-- Module: Sorting and Limiting

-- @QUERY ID=SL-001
-- @TITLE Customers ascending
-- @PROBLEM Review customer names alphabetically.
-- @CONCEPTS ASC sorts ascending; multiple keys resolve ties.
-- @EXPECTED Deterministically sorted customer rows.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers ORDER BY last_name ASC, first_name ASC;

-- @QUERY ID=SL-002
-- @TITLE Most expensive products
-- @PROBLEM Find premium catalogue items.
-- @CONCEPTS DESC sorts numeric cents descending.
-- @EXPECTED Products ordered by selling price.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM products ORDER BY unit_price_cents DESC;

-- @QUERY ID=SL-003
-- @TITLE Employees by salary
-- @PROBLEM Review compensation from low to high.
-- @CONCEPTS Multiple sort keys with deterministic tie-breaker.
-- @EXPECTED Employees ordered by salary.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM employees ORDER BY salary_cents ASC, employee_id ASC;

-- @QUERY ID=SL-004
-- @TITLE Top 10 products
-- @PROBLEM Present the ten highest catalogue prices.
-- @CONCEPTS Combines top-N selection and tie-breaking.
-- @EXPECTED Returns at most 10 products.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM products ORDER BY unit_price_cents DESC, product_id ASC LIMIT 10;

-- @QUERY ID=SL-005
-- @TITLE Bottom 10 products
-- @PROBLEM Present the ten lowest catalogue prices.
-- @CONCEPTS Ascending sort selects lower values.
-- @EXPECTED Returns at most 10 products.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM products ORDER BY unit_price_cents ASC, product_id ASC LIMIT 10;

-- @QUERY ID=SL-006
-- @TITLE Customers page 2
-- @PROBLEM Demonstrate offset-based customer pagination.
-- @CONCEPTS LIMIT controls page size; OFFSET skips prior rows.
-- @EXPECTED Returns customer IDs 21-40 if present.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM customers ORDER BY customer_id ASC LIMIT 20 OFFSET 20;

-- @QUERY ID=SL-007
-- @TITLE Orders newest first
-- @PROBLEM Review recent order activity.
-- @CONCEPTS Sorts ISO dates and breaks ties.
-- @EXPECTED Orders ordered newest to oldest.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM orders ORDER BY order_date DESC, order_id DESC;

-- @QUERY ID=SL-008
-- @TITLE Departments by budget
-- @PROBLEM Rank department budget allocations.
-- @CONCEPTS Descending budget with stable identifier tie-breaker.
-- @EXPECTED Departments ordered by budget.
-- @DIFFICULTY Beginner
-- @CLASSIFICATION read-only
SELECT * FROM departments ORDER BY annual_budget_cents DESC, department_id ASC;

-- @QUERY ID=SL-009
-- @TITLE Deterministic customer directory
-- @PROBLEM Create stable alphabetical exports.
-- @CONCEPTS A final unique tie-breaker makes output reproducible.
-- @EXPECTED Deterministic customer directory.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT customer_id, last_name, first_name FROM customers ORDER BY last_name ASC, first_name ASC, customer_id ASC;

-- @QUERY ID=SL-010
-- @TITLE Third page of products
-- @PROBLEM Demonstrate stable pagination with a composite key.
-- @CONCEPTS LIMIT/OFFSET paginate a deterministic ordering.
-- @EXPECTED Returns up to 5 product rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT * FROM products ORDER BY category ASC, product_name ASC LIMIT 5 OFFSET 10;
