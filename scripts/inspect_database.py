"""Inspect the persistent NEXORA SQLite database."""

import sqlite3
from pathlib import Path


REPOSITORY = Path(__file__).resolve().parents[1]
DATABASE = REPOSITORY / "database" / "nexora.db"


def main():
    print("NEXORA Analytics database inspection")
    print("=" * 38)
    print(f"Database location: {DATABASE}")
    if not DATABASE.exists():
        print("Database not found. Run py scripts/initialise_database.py first.")
        return 1

    connection = sqlite3.connect(DATABASE)
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        print(f"SQLite version: {sqlite3.sqlite_version}")
        tables = [row[0] for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        )]
        print("\nAvailable tables:")
        for table in tables:
            print(f"- {table}")

        print("\nRecord counts:")
        total = 0
        for table in tables:
            count = connection.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0]
            print(f"{table}: {count}")
            total += count
        print(f"total: {total}")

        fk_errors = connection.execute("PRAGMA foreign_key_check").fetchall()
        print("\nForeign key validation:")
        print("ok" if not fk_errors else f"FAILED ({len(fk_errors)} violations)")
        if fk_errors:
            for error in fk_errors:
                print(error)
        print("\nDatabase integrity check:")
        print(connection.execute("PRAGMA integrity_check").fetchone()[0])
    finally:
        connection.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
