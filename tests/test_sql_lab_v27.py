import json
import unittest
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]


class SQLLabV27Tests(unittest.TestCase):
    def test_catalogue_remains_100_and_classifications_present(self):
        catalogue=json.loads((ROOT/"queries"/"catalogue.json").read_text(encoding="utf-8"))
        self.assertEqual(len(catalogue),100)
        self.assertTrue(all(item.get("classification") in ("read-only","mutation") for item in catalogue))

    def test_sql_lab_has_code_mirror_assets(self):
        html=(ROOT/"demo"/"index.html").read_text(encoding="utf-8")
        app=(ROOT/"demo"/"js"/"app.js").read_text(encoding="utf-8")
        for asset in ("codemirror.js","sql.js","show-hint.js","sql-hint.js"):
            self.assertNotIn(f'vendor/codemirror/{asset}',html)
            self.assertIn(asset,app)
            self.assertTrue((ROOT/"demo"/"vendor"/"codemirror"/asset).is_file())

    def test_worker_has_readonly_and_sandbox_policy(self):
        worker=(ROOT/"demo"/"js"/"sql-worker.js").read_text(encoding="utf-8")
        self.assertIn('message.mode === "analytics"',worker)
        self.assertIn("ATTACH",worker)

    def test_explorer_open_lab_integration_present(self):
        app=(ROOT/"demo"/"js"/"app.js").read_text(encoding="utf-8")
        self.assertIn("labPendingQuery",app)
        self.assertIn("explorer-open-lab",app)


if __name__=="__main__":
    unittest.main()
