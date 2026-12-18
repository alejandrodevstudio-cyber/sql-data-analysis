import importlib.util
import sqlite3
import tempfile
import unittest
from pathlib import Path


REPOSITORY = Path(__file__).resolve().parents[1]
SCHEMA = (REPOSITORY / "database" / "schema.sql").read_text(encoding="utf-8")
SEED = (REPOSITORY / "data" / "seed.sql").read_text(encoding="utf-8")


def load_script(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


generator = load_script("generate_seed_data", REPOSITORY / "scripts" / "generate_seed_data.py")


class DatabaseTestCase(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.execute("PRAGMA foreign_keys = ON")
        self.db.executescript(SCHEMA)
        self.db.executescript(SEED)

    def tearDown(self):
        self.db.close()

    def count(self, table):
        return self.db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]

    def assertConstraintRejected(self, sql, parameters=()):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(sql, parameters)

    def test_successful_initialisation_and_all_tables_exist(self):
        tables = {row[0] for row in self.db.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
        )}
        self.assertEqual(
            tables,
            {"customers", "products", "orders", "order_items", "departments", "employees"},
        )

    def test_expected_record_counts(self):
        expected = {
            "customers": 100,
            "products": 30,
            "orders": 250,
            "order_items": 600,
            "departments": 6,
            "employees": 40,
        }
        self.assertEqual({table: self.count(table) for table in expected}, expected)
        self.assertEqual(sum(expected.values()), 1026)

    def test_foreign_key_enforcement_and_invalid_foreign_key(self):
        self.assertEqual(self.db.execute("PRAGMA foreign_keys").fetchone()[0], 1)
        self.assertConstraintRejected(
            "INSERT INTO orders (order_id, customer_id, order_date, status, payment_method) "
            "VALUES (?, ?, ?, ?, ?)",
            (9999, 9999, "2025-01-01", "pending", "paypal"),
        )

    def test_unique_customer_email(self):
        self.assertConstraintRejected(
            "INSERT INTO customers (customer_id, first_name, last_name, email, country, city, registration_date, customer_segment) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (9999, "Test", "Person", "CUSTOMER001@example.com", "Ireland", "Dublin", "2025-01-01", "consumer"),
        )

    def test_rejects_negative_product_price(self):
        self.assertConstraintRejected(
            "INSERT INTO products (product_id, product_name, category, description, unit_price_cents, "
            "cost_price_cents, stock_quantity, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (9999, "Invalid Product", "Accessories", "Invalid", -1, 0, 1, 1),
        )

    def test_rejects_invalid_quantity(self):
        self.assertConstraintRejected(
            "UPDATE order_items SET quantity = 0 WHERE order_item_id = 1"
        )

    def test_rejects_invalid_discount(self):
        self.assertConstraintRejected(
            "UPDATE order_items SET discount_basis_points = 10001 WHERE order_item_id = 1"
        )

    def test_rejects_invalid_order_status(self):
        self.assertConstraintRejected(
            "UPDATE orders SET status = 'lost' WHERE order_id = 1"
        )

    def test_historical_order_item_pricing_is_preserved(self):
        differences = self.db.execute(
            "SELECT COUNT(*) FROM order_items oi JOIN products p ON p.product_id = oi.product_id "
            "WHERE oi.unit_price_cents <> p.unit_price_cents"
        ).fetchone()[0]
        self.assertGreater(differences, 0)
        self.assertGreaterEqual(
            self.db.execute("SELECT COUNT(*) FROM order_items WHERE unit_price_cents >= 0").fetchone()[0],
            600,
        )

    def test_customers_and_products_without_relationships(self):
        customers_without_orders = self.db.execute(
            "SELECT COUNT(*) FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id "
            "WHERE o.order_id IS NULL"
        ).fetchone()[0]
        products_without_items = self.db.execute(
            "SELECT COUNT(*) FROM products p LEFT JOIN order_items oi ON oi.product_id = p.product_id "
            "WHERE oi.order_item_id IS NULL"
        ).fetchone()[0]
        self.assertGreater(customers_without_orders, 0)
        self.assertGreater(products_without_items, 0)

    def test_every_order_has_at_least_one_item(self):
        self.assertEqual(
            self.db.execute(
                "SELECT COUNT(*) FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.order_id "
                "WHERE oi.order_item_id IS NULL"
            ).fetchone()[0],
            0,
        )

    def test_database_integrity(self):
        self.assertEqual(self.db.execute("PRAGMA integrity_check").fetchone()[0], "ok")
        self.assertEqual(self.db.execute("PRAGMA foreign_key_check").fetchall(), [])

    def test_deterministic_dataset_generation(self):
        self.assertEqual(generator.generate_seed_sql(), generator.generate_seed_sql())
        self.assertEqual(SEED, generator.generate_seed_sql())


if __name__ == "__main__":
    unittest.main()
