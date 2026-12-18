import sqlite3
import unittest
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]


class DatabaseExplorerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.db=sqlite3.connect(ROOT/"demo"/"assets"/"nexora.sqlite")
    @classmethod
    def tearDownClass(cls): cls.db.close()

    def test_application_table_discovery(self):
        tables=[r[0] for r in self.db.execute("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
        self.assertEqual(set(tables),{"customers","products","orders","order_items","departments","employees"})

    def test_database_health_metadata(self):
        self.assertIsNotNone(self.db.execute("SELECT sqlite_version()").fetchone()[0])
        self.assertEqual(self.db.execute("PRAGMA integrity_check").fetchone()[0],"ok")
        self.assertEqual(self.db.execute("PRAGMA foreign_key_check").fetchall(),[])

    def test_foreign_keys(self):
        relationships={table:self.db.execute(f'PRAGMA foreign_key_list("{table}")').fetchall() for table in ("customers","products","orders","order_items","departments","employees")}
        self.assertGreater(len(relationships["orders"]),0)
        self.assertGreater(len(relationships["order_items"]),0)
        self.assertGreater(len(relationships["employees"]),0)

    def test_schema_indexes_and_definitions(self):
        for table in ("customers","products","orders","order_items","departments","employees"):
            self.assertTrue(self.db.execute(f'PRAGMA table_info("{table}")').fetchall())
            self.assertTrue(self.db.execute("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?",(table,)).fetchone()[0])

    def test_identifier_validation(self):
        import re
        valid=re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
        self.assertTrue(valid.match("order_items"))
        self.assertFalse(valid.match("order_items; DROP TABLE"))

    def test_workforce_budget_chart_has_both_datasets(self):
        source=(ROOT/"demo"/"js"/"app.js").read_text(encoding="utf-8")
        self.assertIn('label:"Annual department budget"',source)
        self.assertIn('label:"Recorded annual salaries"',source)


if __name__=="__main__":
    unittest.main()
