"""Create and validate the persistent NEXORA SQLite database."""

import argparse
import sqlite3
import sys
from pathlib import Path


REPOSITORY = Path(__file__).resolve().parents[1]
DATABASE = REPOSITORY / "database" / "nexora.db"
SCHEMA = REPOSITORY / "database" / "schema.sql"
SEED = REPOSITORY / "data" / "seed.sql"
TABLES = ("customers", "products", "orders", "order_items", "departments", "employees")


def connect(path):
    connection = sqlite3.connect(path)
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def validate(connection):
    for table in TABLES:
        connection.execute(f"SELECT 1 FROM {table} LIMIT 1")
    foreign_key_errors = connection.execute("PRAGMA foreign_key_check").fetchall()
    integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
    if foreign_key_errors:
        raise sqlite3.DatabaseError(f"foreign key violations: {foreign_key_errors}")
    if integrity != "ok":
        raise sqlite3.DatabaseError(f"integrity check failed: {integrity}")


def initialise(reset=False):
    if DATABASE.exists() and not reset:
        raise FileExistsError(
            f"{DATABASE} already exists. Use --reset to intentionally replace it."
        )
    if reset and DATABASE.exists():
        DATABASE.unlink()

    DATABASE.parent.mkdir(parents=True, exist_ok=True)
    connection = connect(DATABASE)
    try:
        connection.executescript(SCHEMA.read_text(encoding="utf-8"))
        connection.executescript(SEED.read_text(encoding="utf-8"))
        validate(connection)
        counts = {table: connection.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0] for table in TABLES}
        return counts
    except (sqlite3.Error, OSError) as exc:
        raise sqlite3.DatabaseError(f"database initialisation failed: {exc}") from exc
    finally:
        connection.close()


def main():
    parser = argparse.ArgumentParser(description="Initialise the NEXORA SQLite database.")
    parser.add_argument("--reset", action="store_true", help="intentionally replace an existing nexora.db")
    args = parser.parse_args()
    try:
        counts = initialise(args.reset)
    except (FileExistsError, sqlite3.DatabaseError, OSError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    print(f"Initialised database: {DATABASE}")
    for table in TABLES:
        print(f"{table}: {counts[table]}")
    print(f"total: {sum(counts.values())}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
