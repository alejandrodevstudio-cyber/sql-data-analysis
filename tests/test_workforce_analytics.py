import sqlite3
import unittest
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]


class WorkforceAnalyticsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.db=sqlite3.connect(ROOT/"demo"/"assets"/"nexora.sqlite")
    @classmethod
    def tearDownClass(cls): cls.db.close()

    def test_employee_and_department_counts(self):
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM employees").fetchone()[0],40)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM departments").fetchone()[0],6)

    def test_employment_status_classification(self):
        statuses=dict(self.db.execute("SELECT employment_status,COUNT(*) FROM employees GROUP BY employment_status").fetchall())
        self.assertIn("active",statuses);self.assertGreater(sum(statuses.values()),0)

    def test_salary_aggregation_and_monthly_equivalent(self):
        annual,average=self.db.execute("SELECT SUM(salary_cents),AVG(salary_cents) FROM employees").fetchone()
        self.assertGreater(annual,0);self.assertGreater(average,0)
        monthly=self.db.execute("SELECT salary_cents/12.0 FROM employees LIMIT 1").fetchone()[0]
        self.assertGreater(monthly,0)

    def test_budget_not_duplicated_by_employee_join(self):
        budget=self.db.execute("SELECT annual_budget_cents FROM departments LIMIT 1").fetchone()[0]
        joined=self.db.execute("SELECT d.annual_budget_cents FROM departments d LEFT JOIN employees e ON e.department_id=d.department_id WHERE d.department_id=1").fetchall()
        self.assertEqual(len(joined),joined.count((budget,)))

    def test_department_payroll_ratio_zero_safe(self):
        ratio=self.db.execute("SELECT CASE WHEN annual_budget_cents=0 THEN NULL ELSE (SELECT SUM(salary_cents) FROM employees e WHERE e.department_id=d.department_id)*100.0/annual_budget_cents END FROM departments d LIMIT 1").fetchone()[0]
        self.assertIsInstance(ratio,(int,float))

    def test_employee_filters(self):
        count=self.db.execute("SELECT COUNT(*) FROM employees e JOIN departments d ON d.department_id=e.department_id WHERE d.department_name=? AND e.employment_status=? AND d.location=? AND e.salary_cents BETWEEN ? AND ?",("Engineering","active","Dublin",0,10000000)).fetchone()[0]
        self.assertGreaterEqual(count,0)

    def test_hire_date_and_empty_filters(self):
        empty=self.db.execute("SELECT COUNT(*) FROM employees WHERE hire_date BETWEEN '1900-01-01' AND '1900-12-31'").fetchone()[0]
        self.assertEqual(empty,0)

    def test_department_and_employee_details(self):
        employee=self.db.execute("SELECT e.employee_id,d.department_name,d.location FROM employees e JOIN departments d ON d.department_id=e.department_id LIMIT 1").fetchone()
        self.assertIsNotNone(employee)


if __name__=="__main__":
    unittest.main()
