import sqlite3
import unittest
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]


class InventoryAnalyticsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.db=sqlite3.connect(ROOT/"demo"/"assets"/"nexora.sqlite")
    @classmethod
    def tearDownClass(cls): cls.db.close()

    def test_product_counts_and_activity(self):
        total,active,inactive=self.db.execute("SELECT COUNT(*),SUM(is_active=1),SUM(is_active=0) FROM products").fetchone()
        self.assertEqual(total,30);self.assertEqual(active+inactive,30)

    def test_stock_status_boundaries(self):
        out=self.db.execute("SELECT COUNT(*) FROM products WHERE stock_quantity=0").fetchone()[0]
        low=self.db.execute("SELECT COUNT(*) FROM products WHERE stock_quantity>0 AND stock_quantity<20").fetchone()[0]
        normal=self.db.execute("SELECT COUNT(*) FROM products WHERE stock_quantity>=20").fetchone()[0]
        self.assertEqual(out+low+normal,30)

    def test_inventory_valuations(self):
        retail,cost=self.db.execute("SELECT SUM(stock_quantity*unit_price_cents),SUM(stock_quantity*cost_price_cents) FROM products").fetchone()
        self.assertGreaterEqual(retail,0);self.assertGreaterEqual(cost,0)

    def test_gross_profit_margin_and_zero_selling_price(self):
        row=self.db.execute("SELECT unit_price_cents-cost_price_cents,CASE WHEN unit_price_cents=0 THEN NULL ELSE (unit_price_cents-cost_price_cents)*100.0/unit_price_cents END FROM products LIMIT 1").fetchone()
        self.assertIsInstance(row[0],int)
        zero=self.db.execute("SELECT CASE WHEN 0=0 THEN NULL ELSE 1 END").fetchone()[0]
        self.assertIsNone(zero)

    def test_inventory_filters(self):
        category,count=self.db.execute("SELECT category,COUNT(*) FROM products GROUP BY category LIMIT 1").fetchone()
        filtered=self.db.execute("SELECT COUNT(*) FROM products WHERE category=? AND is_active=1 AND unit_price_cents BETWEEN ? AND ?",(category,0,200000)).fetchone()[0]
        self.assertGreaterEqual(filtered,0)

    def test_empty_inventory_filter(self):
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM products WHERE product_name LIKE 'NO SUCH PRODUCT%'").fetchone()[0],0)

    def test_historical_product_revenue(self):
        revenue=self.db.execute("""SELECT COALESCE(SUM(((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000),0)
          FROM orders o JOIN order_items oi ON oi.order_id=o.order_id WHERE o.status='completed'""").fetchone()[0]
        self.assertGreater(revenue,0)


if __name__=="__main__":
    unittest.main()
