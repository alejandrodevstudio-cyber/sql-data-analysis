import json
import sqlite3
import subprocess
import sys
import unittest
from pathlib import Path

import importlib.util


ROOT = Path(__file__).resolve().parents[1]
CATALOGUE_PATH = ROOT / "queries" / "catalogue.json"


def load_runner():
    spec = importlib.util.spec_from_file_location("query_runner", ROOT / "scripts" / "query_runner.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


runner = load_runner()


class SQLPortfolioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalogue = json.loads(CATALOGUE_PATH.read_text(encoding="utf-8"))

    def test_catalogue_integrity(self):
        ids = [item["id"] for item in self.catalogue]
        self.assertEqual(len(ids), 100)
        self.assertEqual(len(set(ids)), 100)
        expected = {
            "01-basic-queries": 20,
            "02-filtering-data": 15,
            "03-sorting-and-limiting": 10,
            "04-aggregations": 10,
            "05-relational-queries": 15,
            "06-data-manipulation": 5,
            "07-subqueries-and-ctes": 10,
            "08-window-functions": 5,
            "09-business-intelligence": 10,
        }
        actual = {module: sum(item["module"] == module for item in self.catalogue) for module in expected}
        self.assertEqual(actual, expected)

    def test_all_queries_execute(self):
        failures = []
        for item in self.catalogue:
            try:
                runner.execute_query(item, 5)
            except Exception as exc:
                failures.append((item["id"], str(exc)))
        self.assertEqual(failures, [])

    def test_expected_counts_and_filtering(self):
        connection = runner.isolated_connection()
        try:
            self.assertEqual(connection.execute("SELECT COUNT(*) FROM customers").fetchone()[0], 100)
            irish = connection.execute("SELECT COUNT(*) FROM customers WHERE country = 'Ireland'").fetchone()[0]
            self.assertGreater(irish, 0)
            self.assertEqual(connection.execute("SELECT COUNT(*) FROM order_items").fetchone()[0], 600)
        finally:
            connection.close()

    def test_join_and_anti_join_cardinality(self):
        connection = runner.isolated_connection()
        try:
            self.assertEqual(connection.execute(
                "SELECT COUNT(*) FROM orders o JOIN customers c ON c.customer_id = o.customer_id"
            ).fetchone()[0], 250)
            orphan_products = connection.execute(
                "SELECT COUNT(*) FROM products p LEFT JOIN order_items oi ON oi.product_id = p.product_id "
                "WHERE oi.order_item_id IS NULL"
            ).fetchone()[0]
            self.assertGreater(orphan_products, 0)
        finally:
            connection.close()

    def test_financial_calculation_uses_historical_and_discounted_prices(self):
        connection = runner.isolated_connection()
        try:
            row = connection.execute(
                "SELECT COUNT(*) FROM order_items oi JOIN products p ON p.product_id = oi.product_id "
                "WHERE oi.unit_price_cents <> p.unit_price_cents"
            ).fetchone()
            self.assertGreater(row[0], 0)
            revenue = connection.execute(
                "SELECT SUM(((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000) "
                "FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'completed'"
            ).fetchone()[0]
            self.assertIsInstance(revenue, int)
            self.assertGreater(revenue, 0)
        finally:
            connection.close()

    def test_window_and_recursive_cte(self):
        connection = runner.isolated_connection()
        try:
            self.assertEqual(connection.execute(
                "WITH RECURSIVE numbers(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM numbers WHERE n < 12) "
                "SELECT COUNT(*) FROM numbers"
            ).fetchone()[0], 12)
            self.assertEqual(connection.execute(
                "SELECT COUNT(*) FROM (SELECT ROW_NUMBER() OVER (ORDER BY product_id) FROM products)"
            ).fetchone()[0], 30)
        finally:
            connection.close()

    def test_mutation_examples_are_isolated(self):
        before = (ROOT / "database" / "nexora.db").read_bytes() if (ROOT / "database" / "nexora.db").exists() else None
        for item in self.catalogue:
            if item["classification"] == "mutation":
                runner.execute_query(item, 5)
        after = (ROOT / "database" / "nexora.db").read_bytes() if (ROOT / "database" / "nexora.db").exists() else None
        self.assertEqual(before, after)

    def test_query_runner_list_and_run(self):
        modules = subprocess.run(
            [sys.executable, str(ROOT / "scripts" / "query_runner.py"), "list-modules"],
            cwd=ROOT, text=True, capture_output=True, check=True,
        )
        self.assertIn("01-basic-queries", modules.stdout)
        run = subprocess.run(
            [sys.executable, str(ROOT / "scripts" / "query_runner.py"), "run", "BQ-001", "--limit", "2"],
            cwd=ROOT, text=True, capture_output=True, check=True,
        )
        self.assertIn("customer_id", run.stdout)


if __name__ == "__main__":
    unittest.main()
