import json
import sqlite3
import subprocess
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class DemoAssetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        subprocess.run([sys.executable, str(ROOT / "scripts" / "prepare_demo_assets.py")], cwd=ROOT, check=True)
        cls.catalogue = json.loads((ROOT / "demo" / "assets" / "catalogue.json").read_text(encoding="utf-8"))

    def test_demo_database_consistency(self):
        database = ROOT / "demo" / "assets" / "nexora.sqlite"
        self.assertTrue(database.exists())
        connection = sqlite3.connect(database)
        try:
            counts = {table: connection.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0] for table in
                      ("customers", "products", "orders", "order_items", "departments", "employees")}
            self.assertEqual(counts, {"customers": 100, "products": 30, "orders": 250, "order_items": 600, "departments": 6, "employees": 40})
            self.assertEqual(connection.execute("PRAGMA integrity_check").fetchone()[0], "ok")
            self.assertEqual(connection.execute("PRAGMA foreign_key_check").fetchall(), [])
        finally:
            connection.close()

    def test_browser_catalogue_matches_authoritative_catalogue(self):
        authoritative = json.loads((ROOT / "queries" / "catalogue.json").read_text(encoding="utf-8"))
        self.assertEqual(len(self.catalogue), 100)
        self.assertEqual([item["id"] for item in self.catalogue], [item["id"] for item in authoritative])
        for browser_item, source_item in zip(self.catalogue, authoritative):
            self.assertEqual({key: browser_item[key] for key in source_item}, source_item)
            self.assertTrue(browser_item["sql"].strip())

    def test_browser_dependencies_exist(self):
        for name in ("sql-wasm.js", "sql-wasm.wasm", "chart.umd.min.js"):
            self.assertTrue((ROOT / "demo" / "assets" / name).stat().st_size > 0)

    def test_synthetic_product_category_mapping(self):
        source = (ROOT / "scripts" / "generate_seed_data.py").read_text(encoding="utf-8")
        expected = {
            '"Atlas Laptop": "Laptops"',
            '"Pulse Monitor": "Monitors"',
            '"Analytics Cloud": "Software"',
            '"Conference Speaker": "Accessories"',
            '"Gaming Laptop": "Laptops"',
        }
        for mapping in expected:
            self.assertIn(mapping, source)

        connection = sqlite3.connect(ROOT / "demo" / "assets" / "nexora.sqlite")
        try:
            inconsistent = connection.execute("""
                SELECT product_name, category FROM products
                WHERE (product_name IN ('Nexora Laptop','Atlas Laptop','Gaming Laptop') AND category <> 'Laptops')
                   OR (product_name IN ('Pulse Monitor','Vista Monitor','Ultra Monitor') AND category <> 'Monitors')
                   OR (product_name = 'Analytics Cloud' AND category <> 'Software')
                   OR (product_name = 'Conference Speaker' AND category <> 'Accessories')
            """).fetchall()
            self.assertEqual(inconsistent, [])
        finally:
            connection.close()


if __name__ == "__main__":
    unittest.main()
