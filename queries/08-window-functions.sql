-- ALEDEV / SQL & Data Analysis
-- Module: Window Functions

-- @QUERY ID=WF-001
-- @TITLE Product price row numbers
-- @PROBLEM Create deterministic product price ranks.
-- @CONCEPTS ROW_NUMBER assigns deterministic sequential positions.
-- @EXPECTED Returns 30 product rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT product_id, product_name, unit_price_cents, ROW_NUMBER() OVER (ORDER BY unit_price_cents DESC, product_id ASC) AS price_row FROM products;

-- @QUERY ID=WF-002
-- @TITLE Employee salary ranks
-- @PROBLEM Compare employee salary ranks.
-- @CONCEPTS RANK and DENSE_RANK differ when ties occur.
-- @EXPECTED Returns 40 employee rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT employee_id, salary_cents, RANK() OVER (ORDER BY salary_cents DESC) AS salary_rank, DENSE_RANK() OVER (ORDER BY salary_cents DESC) AS dense_salary_rank FROM employees;

-- @QUERY ID=WF-003
-- @TITLE Running product inventory
-- @PROBLEM Calculate cumulative stock in catalogue order.
-- @CONCEPTS Window SUM uses an explicit running frame.
-- @EXPECTED Returns 30 rows with cumulative stock.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
SELECT product_id, product_name, stock_quantity, SUM(stock_quantity) OVER (ORDER BY product_id ASC ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_stock FROM products;

-- @QUERY ID=WF-004
-- @TITLE Employee salary lag and lead
-- @PROBLEM Compare adjacent employee salaries in deterministic order.
-- @CONCEPTS LAG and LEAD access adjacent partition rows.
-- @EXPECTED Returns 40 rows.
-- @DIFFICULTY Intermediate
-- @CLASSIFICATION read-only
SELECT employee_id, salary_cents, LAG(salary_cents) OVER (ORDER BY employee_id) AS previous_salary, LEAD(salary_cents) OVER (ORDER BY employee_id) AS next_salary FROM employees;

-- @QUERY ID=WF-005
-- @TITLE Department salary partition
-- @PROBLEM Calculate employee salary rank within department.
-- @CONCEPTS Partitioned windows restart for each department.
-- @EXPECTED Returns 40 rows.
-- @DIFFICULTY Advanced
-- @CLASSIFICATION read-only
SELECT employee_id, department_id, salary_cents, ROW_NUMBER() OVER (PARTITION BY department_id ORDER BY salary_cents DESC, employee_id ASC) AS department_salary_row, AVG(salary_cents) OVER (PARTITION BY department_id) AS department_average_salary FROM employees;
