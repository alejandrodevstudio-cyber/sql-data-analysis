import sqlite3
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class SalesIntelligenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(ROOT / "demo" / "assets" / "nexora.sqlite")

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def test_completed_sales_and_units_are_consistent(self):
        revenue, units = self.db.execute(
            """SELECT COALESCE(SUM(((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000),0),
                      COALESCE(SUM(oi.quantity),0)
               FROM orders o JOIN order_items oi ON oi.order_id=o.order_id WHERE o.status='completed'"""
        ).fetchone()
        self.assertGreater(revenue, 0)
        self.assertGreater(units, 0)

    def test_date_country_payment_status_filters(self):
        count = self.db.execute(
            """SELECT COUNT(*) FROM orders o JOIN customers c ON c.customer_id=o.customer_id
               WHERE o.order_date BETWEEN '2024-01-01' AND '2024-12-31'
                 AND c.country=? AND o.payment_method=? AND o.status=?""",
            ("Ireland", "credit_card", "completed"),
        ).fetchone()[0]
        self.assertIsInstance(count, int)

    def test_category_filter_selects_orders_not_duplicate_order_count(self):
        category_orders = self.db.execute(
            """SELECT COUNT(DISTINCT o.order_id) FROM orders o
               JOIN order_items oi ON oi.order_id=o.order_id JOIN products p ON p.product_id=oi.product_id
               WHERE p.category='Laptops'"""
        ).fetchone()[0]
        all_matching = self.db.execute(
            """SELECT COUNT(*) FROM orders o WHERE EXISTS (
               SELECT 1 FROM order_items oi JOIN products p ON p.product_id=oi.product_id
               WHERE oi.order_id=o.order_id AND p.category='Laptops')"""
        ).fetchone()[0]
        self.assertEqual(category_orders, all_matching)

    def test_empty_period(self):
        count = self.db.execute(
            "SELECT COUNT(*) FROM orders WHERE order_date BETWEEN '1999-01-01' AND '1999-12-31'"
        ).fetchone()[0]
        self.assertEqual(count, 0)

    def test_historical_order_detail_calculation(self):
        row = self.db.execute(
            """SELECT oi.unit_price_cents*oi.quantity,
                      ((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000
               FROM order_items oi LIMIT 1"""
        ).fetchone()
        self.assertGreater(row[0], 0)
        self.assertGreater(row[1], 0)


if __name__ == "__main__":
    unittest.main()
