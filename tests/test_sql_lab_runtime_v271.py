import unittest
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]


class SQLLabRuntimeV271Tests(unittest.TestCase):
    def test_worker_uses_separate_ready_and_execution_messages(self):
        worker=(ROOT/"demo"/"js"/"sql-worker.js").read_text(encoding="utf-8")
        app=(ROOT/"demo"/"js"/"app.js").read_text(encoding="utf-8")
        self.assertIn('postMessage({ type: "ready" })',worker)
        self.assertIn('type: "init-error"',worker)
        self.assertIn("activeExecution",app)

    def test_explain_is_allowed_in_worker_policy(self):
        worker=(ROOT/"demo"/"js"/"sql-worker.js").read_text(encoding="utf-8")
        self.assertIn("EXPLAIN",worker)

    def test_stale_results_and_history_behavior_present(self):
        app=(ROOT/"demo"/"js"/"app.js").read_text(encoding="utf-8")
        self.assertIn("previous results cleared",app)
        self.assertIn("renderLabHistory()",app)
        self.assertIn("data-delete-history",app)


if __name__=="__main__":
    unittest.main()
