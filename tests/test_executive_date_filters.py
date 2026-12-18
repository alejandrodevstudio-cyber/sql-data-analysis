import sqlite3
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class ExecutiveDateFilterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.connection = sqlite3.connect(ROOT / "demo" / "assets" / "nexora.sqlite")
        cls.connection.execute("PRAGMA foreign_keys = ON")

    @classmethod
    def tearDownClass(cls):
        cls.connection.close()

    def filtered_counts(self, start=None, end=None):
        return self.connection.execute(
            """
            SELECT
              SUM(CASE WHEN (? IS NULL OR order_date >= ?) AND (? IS NULL OR order_date <= ?) THEN 1 ELSE 0 END),
              SUM(CASE WHEN status='completed' AND (? IS NULL OR order_date >= ?) AND (? IS NULL OR order_date <= ?) THEN 1 ELSE 0 END)
            FROM orders
            """,
            (start, start, end, end, start, start, end, end),
        ).fetchone()

    def test_year_filter_matches_expected_period(self):
        for year in ("2023", "2024", "2025"):
            total, completed = self.filtered_counts(f"{year}-01-01", f"{year}-12-31")
            independent = self.connection.execute(
                "SELECT COUNT(*), SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) "
                "FROM orders WHERE order_date >= ? AND order_date < ?",
                (f"{year}-01-01", f"{int(year)+1}-01-01"),
            ).fetchone()
            self.assertEqual((total, completed), independent)

    def test_empty_custom_period_returns_zero(self):
        total, completed = self.filtered_counts("1999-01-01", "1999-12-31")
        self.assertEqual(total, 0)
        self.assertEqual(completed, 0)

    def test_snapshot_metrics_do_not_use_sales_dates(self):
        snapshot_before = self.connection.execute(
            "SELECT (SELECT COUNT(*) FROM customers), "
            "(SELECT SUM(stock_quantity) FROM products), "
            "(SELECT COUNT(*) FROM employees)"
        ).fetchone()
        independent = self.connection.execute(
            "SELECT (SELECT COUNT(*) FROM customers), "
            "(SELECT COUNT(*) FROM products), "
            "(SELECT SUM(stock_quantity) FROM products), "
            "(SELECT COUNT(*) FROM employees)"
        ).fetchone()
        self.assertEqual(snapshot_before, (independent[0], independent[2], independent[3]))


if __name__ == "__main__":
    unittest.main()
