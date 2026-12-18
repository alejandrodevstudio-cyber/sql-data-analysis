"""Generate the deterministic synthetic NEXORA seed SQL."""

import random
from datetime import date, timedelta
from pathlib import Path


SEED = 20260417
REPOSITORY = Path(__file__).resolve().parents[1]
OUTPUT = REPOSITORY / "data" / "seed.sql"


def sql_text(value):
    return "'" + str(value).replace("'", "''") + "'"


def weighted_choice(rng, choices):
    return rng.choices([item[0] for item in choices], [item[1] for item in choices], k=1)[0]


def iso_date(rng, start=date(2023, 1, 1), end=date(2025, 12, 31)):
    span = (end - start).days
    return (start + timedelta(days=rng.randint(0, span))).isoformat()


def generate_seed_sql(seed=SEED):
    rng = random.Random(seed)
    lines = [
        "-- Synthetic NEXORA Analytics seed data.",
        "-- Generated deterministically; all persons, companies, and addresses are fictional.",
        "-- Re-run scripts/generate_seed_data.py to reproduce this file.",
        "BEGIN;",
        "",
        "-- Departments",
    ]
    departments = [
        ("Engineering", "Dublin", 420000000),
        ("Sales", "Madrid", 260000000),
        ("Marketing", "Amsterdam", 180000000),
        ("Finance", "Dublin", 150000000),
        ("Human Resources", "Berlin", 120000000),
        ("Operations", "Lisbon", 210000000),
    ]
    for i, (name, location, budget) in enumerate(departments, 1):
        lines.append(
            f"INSERT INTO departments (department_id, department_name, location, annual_budget_cents) "
            f"VALUES ({i}, {sql_text(name)}, {sql_text(location)}, {budget});"
        )

    lines += ["", "-- Customers"]
    first_names = ["Alex", "Marta", "Leo", "Nora", "Sam", "Iris", "Owen", "Lina", "Eli", "Maya"]
    last_names = ["Morgan", "Silva", "Weber", "Chen", "Keller", "Novak", "Duarte", "Peters", "Rossi", "Ivers"]
    countries = ["Ireland", "Spain", "Germany", "Portugal", "France", "Netherlands", "Italy", "Belgium"]
    cities = {
        "Ireland": "Dublin", "Spain": "Madrid", "Germany": "Berlin", "Portugal": "Lisbon",
        "France": "Paris", "Netherlands": "Amsterdam", "Italy": "Rome", "Belgium": "Brussels",
    }
    segments = [("consumer", 52), ("small_business", 24), ("enterprise", 16), ("student", 8)]
    for i in range(1, 101):
        country = weighted_choice(rng, [(c, 18 if c in ("Ireland", "Spain", "Germany") else 11) for c in countries])
        first = rng.choice(first_names)
        last = rng.choice(last_names)
        segment = weighted_choice(rng, segments)
        registered = iso_date(rng, date(2021, 1, 1), date(2023, 12, 31))
        lines.append(
            f"INSERT INTO customers (customer_id, first_name, last_name, email, country, city, registration_date, customer_segment) "
            f"VALUES ({i}, {sql_text(first)}, {sql_text(last)}, "
            f"{sql_text(f'customer{i:03d}@example.com')}, {sql_text(country)}, {sql_text(cities[country])}, "
            f"{sql_text(registered)}, {sql_text(segment)});"
        )

    lines += ["", "-- Products"]
    categories = ["Laptops", "Monitors", "Networking", "Software", "Accessories", "Storage"]
    product_names = [
        "Nexora Laptop", "Atlas Laptop", "Pulse Monitor", "Vista Monitor", "Nova Router", "Mesh Node",
        "SecureSuite Pro", "Analytics Cloud", "Dev Toolkit", "Ergo Keyboard", "Travel Mouse",
        "USB Dock", "NoiseHeadset", "Web Camera", "Portable SSD", "NAS Station", "Backup Disk",
        "Gaming Laptop", "Ultra Monitor", "Switch 8P", "Switch 24P", "Endpoint Shield",
        "CRM Addon", "Team Workspace", "Laptop Stand", "Monitor Arm", "Ethernet Kit",
        "Encryption Key", "Power Hub", "Conference Speaker",
    ]
    product_category_mapping = {
        "Nexora Laptop": "Laptops", "Atlas Laptop": "Laptops",
        "Pulse Monitor": "Monitors", "Vista Monitor": "Monitors", "Ultra Monitor": "Monitors",
        "Nova Router": "Networking", "Mesh Node": "Networking", "Switch 8P": "Networking",
        "Switch 24P": "Networking", "Ethernet Kit": "Networking",
        "SecureSuite Pro": "Software", "Analytics Cloud": "Software", "Dev Toolkit": "Software",
        "CRM Addon": "Software", "Team Workspace": "Software", "Endpoint Shield": "Software",
        "Ergo Keyboard": "Accessories", "Travel Mouse": "Accessories", "USB Dock": "Accessories",
        "NoiseHeadset": "Accessories", "Web Camera": "Accessories", "Laptop Stand": "Accessories",
        "Monitor Arm": "Accessories", "Power Hub": "Accessories", "Conference Speaker": "Accessories",
        "Portable SSD": "Storage", "NAS Station": "Storage", "Backup Disk": "Storage",
        "Gaming Laptop": "Laptops", "Encryption Key": "Security",
    }
    prices = [89900, 129900, 24900, 39900, 12900, 9900, 79900, 49900, 29900, 8900, 4900,
              15900, 12900, 7900, 11900, 32900, 5900, 149900, 52900, 22900, 6900, 44900,
              15900, 5900, 7900, 6900, 4900, 3900, 9900, 17900]
    for i, name in enumerate(product_names, 1):
        category = product_category_mapping[name]
        price = prices[i - 1]
        cost = int(price * rng.uniform(0.55, 0.78))
        stock = 0 if i in (7, 23) else rng.randint(0, 150)
        active = 0 if i in (11, 24) else 1
        lines.append(
            f"INSERT INTO products (product_id, product_name, category, description, unit_price_cents, "
            f"cost_price_cents, stock_quantity, is_active) VALUES "
            f"({i}, {sql_text(name)}, {sql_text(category)}, {sql_text(name + ' synthetic technology product')}, "
            f"{price}, {cost}, {stock}, {active});"
        )

    lines += ["", "-- Orders"]
    statuses = [("completed", 55), ("shipped", 18), ("processing", 12), ("pending", 8), ("cancelled", 7)]
    payments = [("credit_card", 38), ("debit_card", 23), ("paypal", 20), ("bank_transfer", 14), ("invoice", 5)]
    for i in range(1, 251):
        customer_id = rng.randint(1, 90)
        order_date = iso_date(rng)
        status = weighted_choice(rng, statuses)
        payment = weighted_choice(rng, payments)
        lines.append(
            f"INSERT INTO orders (order_id, customer_id, order_date, status, payment_method) VALUES "
            f"({i}, {customer_id}, {sql_text(order_date)}, {sql_text(status)}, {sql_text(payment)});"
        )

    lines += ["", "-- Order items: 600 items (250 base items plus 350 additional items)"]
    item_id = 1
    never_ordered = set(range(26, 31))
    for order_id in range(1, 251):
        count = 3 if order_id <= 175 else 1
        chosen = set()
        for _ in range(count):
            available = [p for p in range(1, 26) if p not in chosen]
            product_id = rng.choice(available)
            chosen.add(product_id)
            price = prices[product_id - 1]
            # Snapshot prices can vary from current catalog prices to model historical changes.
            snapshot = price if rng.random() < 0.75 else max(1, int(price * rng.uniform(0.82, 1.12)))
            quantity = rng.choices(range(1, 6), [35, 25, 17, 13, 10], k=1)[0]
            discount = rng.choices([0, 500, 1000, 1500, 2000, 2500], [43, 19, 15, 10, 8, 5], k=1)[0]
            lines.append(
                f"INSERT INTO order_items (order_item_id, order_id, product_id, quantity, unit_price_cents, "
                f"discount_basis_points) VALUES ({item_id}, {order_id}, {product_id}, {quantity}, {snapshot}, {discount});"
            )
            item_id += 1

    lines += ["", "-- Employees"]
    job_titles = ["Engineer", "Account Executive", "Campaign Specialist", "Financial Analyst", "People Partner", "Operations Coordinator"]
    employment = [("active", 78), ("on_leave", 12), ("terminated", 10)]
    emp_first = ["Ava", "Ben", "Chloe", "Diego", "Emma", "Felix", "Grace", "Hugo", "Julia", "Kai"]
    emp_last = ["Baker", "Costa", "Evans", "Fischer", "Gomez", "Hunt", "Jensen", "Kovac", "Larsen", "Martin"]
    salary_bands = [("Engineer", 65000), ("Account Executive", 52000), ("Campaign Specialist", 48000),
                    ("Financial Analyst", 61000), ("People Partner", 56000), ("Operations Coordinator", 47000)]
    for i in range(1, 41):
        department_id = ((i - 1) % 6) + 1
        title = job_titles[department_id - 1]
        band = next(s for t, s in salary_bands if t == title)
        salary = (band * 100 + rng.randint(-4000, 8000) * 100)
        status = weighted_choice(rng, employment)
        hire = iso_date(rng, date(2018, 1, 1), date(2025, 12, 31))
        lines.append(
            f"INSERT INTO employees (employee_id, department_id, first_name, last_name, job_title, salary_cents, "
            f"hire_date, employment_status) VALUES ({i}, {department_id}, {sql_text(rng.choice(emp_first))}, "
            f"{sql_text(rng.choice(emp_last))}, {sql_text(title)}, {salary}, {sql_text(hire)}, {sql_text(status)});"
        )
    lines += ["COMMIT;", ""]
    return "\n".join(lines)


def main():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(generate_seed_sql(), encoding="utf-8", newline="\n")
    print(f"Generated deterministic seed data: {OUTPUT}")


if __name__ == "__main__":
    main()
