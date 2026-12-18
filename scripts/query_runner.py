import argparse
import json
import sqlite3
import sys
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "queries" / "catalogue.json"
DATABASE = ROOT / "database" / "nexora.db"
SCHEMA = ROOT / "database" / "schema.sql"
SEED = ROOT / "data" / "seed.sql"
MARKER = "-- @QUERY ID="


def load_catalogue():
    return json.loads(CATALOGUE.read_text(encoding="utf-8"))


def parse_queries(path):
    text = path.read_text(encoding="utf-8")
    parts = text.split(MARKER)
    result = {}
    for part in parts[1:]:
        lines = part.splitlines()
        identifier = lines[0].strip()
        sql_lines = []
        for line in lines[1:]:
            if line.startswith("-- @"):
                continue
            sql_lines.append(line)
        sql_text = "\n".join(sql_lines).strip()
        if sql_text:
            result[identifier] = sql_text
    return result


def isolated_connection():
    connection = sqlite3.connect(":memory:")
    connection.execute("PRAGMA foreign_keys = ON")
    connection.executescript(SCHEMA.read_text(encoding="utf-8"))
    connection.executescript(SEED.read_text(encoding="utf-8"))
    return connection


def execute_query(item, limit=20, database=None):
    path = ROOT / item["sql_file"]
    sql_text = parse_queries(path)[item["id"]]
    if item["classification"] == "mutation":
        connection = isolated_connection()
    else:
        target = Path(database) if database else DATABASE
        if not target.exists():
            raise FileNotFoundError(f"Database not found: {target}")
        connection = sqlite3.connect(target)
        connection.execute("PRAGMA foreign_keys = ON")
    try:
        if item["classification"] == "mutation":
            connection.executescript(sql_text)
            return [], ["Mutation query completed in an isolated database."]
        cursor = connection.execute(sql_text)
        columns = [description[0] for description in cursor.description]
        rows = cursor.fetchmany(limit)
        return columns, rows
    finally:
        connection.close()


def print_rows(columns, rows, limit):
    if not columns:
        for message in rows:
            print(message)
        return
    print(" | ".join(columns))
    print("-+-".join("-" * len(column) for column in columns))
    for row in rows[:limit]:
        print(" | ".join("" if value is None else str(value) for value in row))


def main(argv=None):
    parser = argparse.ArgumentParser(description="Run the NEXORA SQL portfolio")
    subparsers = parser.add_subparsers(dest="command")
    subparsers.add_parser("list-modules")
    list_queries = subparsers.add_parser("list-queries")
    list_queries.add_argument("--module")
    run = subparsers.add_parser("run")
    run.add_argument("query_id")
    run.add_argument("--limit", type=int, default=20)
    run.add_argument("--database")
    module = subparsers.add_parser("module")
    module.add_argument("module_name")
    module.add_argument("--limit", type=int, default=20)
    module.add_argument("--database")
    args = parser.parse_args(argv)

    catalogue = load_catalogue()
    if args.command == "list-modules":
        for name in sorted({item["module"] for item in catalogue}):
            print(name)
        return 0
    if args.command == "list-queries":
        for item in catalogue:
            if not args.module or item["module"] == args.module:
                print(f"{item['id']}\t{item['module']}\t{item['title']}")
        return 0
    if args.command == "run":
        item = next((entry for entry in catalogue if entry["id"].upper() == args.query_id.upper()), None)
        if item is None:
            print(f"Unknown query: {args.query_id}", file=sys.stderr)
            return 1
        try:
            columns, rows = execute_query(item, args.limit, args.database)
            print_rows(columns, rows, args.limit)
        except Exception as exc:
            print(f"Execution error for {item['id']}: {exc}", file=sys.stderr)
            return 1
        return 0
    if args.command == "module":
        items = [entry for entry in catalogue if entry["module"] == args.module_name and entry["classification"] == "read-only"]
        if not items:
            print(f"No read-only queries found for module: {args.module_name}", file=sys.stderr)
            return 1
        for item in items:
            print(f"\n{item['id']} - {item['title']}")
            try:
                columns, rows = execute_query(item, args.limit, args.database)
                print_rows(columns, rows, args.limit)
            except Exception as exc:
                print(f"Execution error for {item['id']}: {exc}", file=sys.stderr)
                return 1
        return 0
    parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
