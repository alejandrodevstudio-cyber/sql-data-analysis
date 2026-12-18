import json
import shutil
import sqlite3
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEMO = ROOT / "demo"
ASSETS = DEMO / "assets"
SOURCE_DATABASE = ROOT / "database" / "nexora.db"


def parse_queries(path):
    text = path.read_text(encoding="utf-8")
    marker = "-- @QUERY ID="
    queries = {}
    for part in text.split(marker)[1:]:
        lines = part.splitlines()
        identifier = lines[0].strip()
        sql_lines = []
        for line in lines[1:]:
            if line.startswith("-- @"):
                continue
            sql_lines.append(line)
        queries[identifier] = "\n".join(sql_lines).strip()
    return queries


def create_database():
    ASSETS.mkdir(parents=True, exist_ok=True)
    target = ASSETS / "nexora.sqlite"
    if target.exists():
        target.unlink()
    connection = sqlite3.connect(target)
    connection.execute("PRAGMA foreign_keys = ON")
    connection.executescript((ROOT / "database" / "schema.sql").read_text(encoding="utf-8"))
    connection.executescript((ROOT / "data" / "seed.sql").read_text(encoding="utf-8"))
    connection.executescript((ROOT / "database" / "indexes.sql").read_text(encoding="utf-8"))
    integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
    fk_errors = connection.execute("PRAGMA foreign_key_check").fetchall()
    if integrity != "ok" or fk_errors:
        raise RuntimeError(f"Generated demo database is invalid: integrity={integrity}, fk={fk_errors}")
    connection.close()
    return target


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    target = create_database()
    catalogue = json.loads((ROOT / "queries" / "catalogue.json").read_text(encoding="utf-8"))
    implementations = {}
    for sql_file in sorted((ROOT / "queries").glob("*.sql")):
        implementations.update(parse_queries(sql_file))
    browser_catalogue = []
    for item in catalogue:
        browser_catalogue.append({**item, "sql": implementations[item["id"]]})
    (ASSETS / "catalogue.json").write_text(json.dumps(browser_catalogue, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"Prepared {target}")
    print(f"Prepared browser catalogue with {len(browser_catalogue)} queries")


if __name__ == "__main__":
    main()
