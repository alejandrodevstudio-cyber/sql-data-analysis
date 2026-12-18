import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class SalesJavaScriptRegressionTests(unittest.TestCase):
    def test_dom_methods_are_valid_and_sales_uses_get_element_by_id(self):
        source = (ROOT / "demo" / "js" / "app.js").read_text(encoding="utf-8")
        self.assertIn('const page=document.getElementById("sales")', source)
        self.assertNotRegex(source, r"document\.getElementBy[A-Za-z]*\s*\.")
        self.assertNotRegex(source, r"\bgetElementById\s*\b(?!\()")
        self.assertNotIn(".toLower.toLower", source)

    def test_demo_directory_has_no_known_invalid_dom_method_names(self):
        invalid = re.compile(r"document\.getElementById[A-Za-z]|document\.getElementbyId|document\.getElementBy[A-Za-z]*\s*\.", re.I)
        for path in (ROOT / "demo").rglob("*.js"):
            if "assets" in path.parts:
                continue
            source = path.read_text(encoding="utf-8")
            matches = [line for line in source.splitlines() if invalid.search(line) and "getElementById" not in line]
            self.assertEqual(matches, [], f"Invalid DOM method in {path}")

    def test_sales_chart_canvases_do_not_duplicate_filter_ids(self):
        source = (ROOT / "demo" / "js" / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="sales-category-chart"', source)
        self.assertIn('id="sales-country-chart"', source)
        self.assertIn('id="sales-category"', source)
        self.assertIn('id="sales-country"', source)
        self.assertNotIn('id="sales-category"></canvas>', source)
        self.assertNotIn('id="sales-country"></canvas>', source)


if __name__ == "__main__":
    unittest.main()
