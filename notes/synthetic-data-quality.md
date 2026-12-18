# Synthetic Data Quality

Product names, descriptions and categories use an explicit deterministic mapping in `scripts/generate_seed_data.py`. Examples include laptops in `Laptops`, monitors in `Monitors`, software in `Software`, accessories in `Accessories`, and conference speakers in `Accessories`.

Stable product IDs and order relationships are preserved. Regenerating `data/seed.sql` changes the authoritative seed but does not silently overwrite `database/nexora.db`.

To rebuild a local development database deliberately:

```powershell
py scripts/generate_seed_data.py
py scripts/initialise_database.py --reset
py scripts/prepare_demo_assets.py
```

Review the category changes before resetting because browser and category analyses will reflect the corrected authoritative seed.
