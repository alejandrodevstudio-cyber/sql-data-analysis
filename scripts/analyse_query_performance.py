import argparse
import sqlite3
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATABASE = ROOT / "database" / "nexora.db"
INDEXES = ROOT / "database" / "indexes.sql"


QUERIES = {
    "customer-country": "SELECT * FROM customers WHERE country = 'Ireland'",
    "completed-revenue-lines": """
        SELECT o.order_id, oi.unit_price_cents
        FROM orders o JOIN order_items oi ON oi.order_id = o.order_id
        WHERE o.status = 'completed'
    """,
    "department-employees": """
        SELECT d.department_name, COUNT(e.employee_id)
        FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id
        GROUP BY d.department_id, d.department_name
    """,
}


def main(argv=None):
    parser = argparse.ArgumentParser(description="Inspect SQLite plans for representative NEXORA queries")
    parser.add_argument("--database", type=Path, default=DEFAULT_DATABASE)
    parser.add_argument("--apply-indexes", action="store_true")
    args = parser.parse_args(argv)
    if not args.database.exists():
        parser.error(f"Database not found: {args.database}")
    connection = sqlite3.connect(args.database)
    try:
        if args.apply_indexes:
            connection.executescript(INDEXES.read_text(encoding="utf-8"))
            connection.commit()
        for name, sql in QUERIES.items():
            print(f"\n{name}")
            print(sql.strip())
            for row in connection.execute("EXPLAIN QUERY PLAN " + sql):
                print("  " + " | ".join(str(value) for value in row))
    finally:
        connection.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
