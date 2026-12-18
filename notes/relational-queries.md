# Relational Queries

The order-items table resolves the many-to-many relationship between orders and products. Customers and departments are related through orders and employees respectively. Join cardinality should be reviewed before relational aggregation to avoid multiplying line values.

Customers or products without relationships are demonstrated with `LEFT JOIN ... WHERE ... IS NULL` and `NOT EXISTS`.
