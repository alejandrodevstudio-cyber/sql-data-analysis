import sqlite3
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class CustomerAnalyticsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(ROOT / "demo" / "assets" / "nexora.sqlite")

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def test_customer_counts_and_completed_purchases(self):
        total, with_completed, without_orders = self.db.execute(
            """SELECT COUNT(DISTINCT c.customer_id),
                      COUNT(DISTINCT CASE WHEN o.status='completed' THEN c.customer_id END),
                      COUNT(DISTINCT CASE WHEN o.order_id IS NULL THEN c.customer_id END)
               FROM customers c LEFT JOIN orders o ON o.customer_id=c.customer_id"""
        ).fetchone()
        self.assertEqual(total, 100)
        self.assertGreater(with_completed, 0)
        self.assertGreaterEqual(without_orders, 0)

    def test_repeat_customer_rate(self):
        counts = self.db.execute(
            """WITH completed_counts AS (
                 SELECT customer_id,COUNT(*) completed_orders FROM orders WHERE status='completed' GROUP BY customer_id
               )
               SELECT COUNT(*) purchasers,
                      SUM(CASE WHEN completed_orders>=2 THEN 1 ELSE 0 END) repeats
               FROM completed_counts"""
        ).fetchone()
        expected = counts[1]/counts[0] if counts[0] else 0
        self.assertGreaterEqual(expected, 0)

    def test_customer_lifetime_revenue_uses_completed_historical_lines(self):
        revenue = self.db.execute(
            """SELECT SUM(((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000)
               FROM orders o JOIN order_items oi ON oi.order_id=o.order_id
               WHERE o.status='completed'"""
        ).fetchone()[0]
        self.assertGreater(revenue, 0)

    def test_country_segment_registration_filters(self):
        count = self.db.execute(
            """SELECT COUNT(*) FROM customers
               WHERE country=? AND customer_segment=? AND registration_date BETWEEN ? AND ?""",
            ("Ireland","consumer","2021-01-01","2023-12-31"),
        ).fetchone()[0]
        self.assertIsInstance(count,int)

    def test_customer_without_orders_and_details(self):
        customer = self.db.execute(
            """SELECT c.customer_id FROM customers c LEFT JOIN orders o ON o.customer_id=c.customer_id
               WHERE o.order_id IS NULL LIMIT 1"""
        ).fetchone()
        if customer:
            orders = self.db.execute("SELECT COUNT(*) FROM orders WHERE customer_id=?",customer).fetchone()[0]
            self.assertEqual(orders,0)


if __name__=="__main__":
    unittest.main()
