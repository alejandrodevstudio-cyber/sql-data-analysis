# Relational Concepts

## Tables and relations

A relational table represents an entity or relationship set. Columns define attributes and rows define instances. Consistent data types and constraints keep values meaningful.

## Keys

A primary key uniquely identifies a row. Foreign keys reference primary or other uniquely constrained keys in related tables. This foundation uses surrogate integer primary keys and foreign keys for customer, order, product, and department relationships.

## Cardinality

Customers have zero or many orders; orders have one or many items; products have zero or many order-item references; departments have zero or many employees. `order_items` resolves the many-to-many association between orders and products and also stores quantity, snapshot price, and discount.

## Normalisation

Normalisation reduces duplicate and update-anomalous data. Repeated customer details belong in `customers`, reusable product details in `products`, and order-specific snapshots in `order_items`. Historical transaction prices intentionally remain independent from mutable catalog prices.

## Transactions

A transaction groups statements into an atomic unit. The seed is committed only when all statements succeed. Initialisation and resets should be coordinated with the filesystem and database connection so partial databases are not presented as valid.

## Integrity

Entity integrity comes from primary keys and `NOT NULL`; referential integrity comes from foreign keys; domain integrity comes from checks and allowed values. `foreign_key_check` and `integrity_check` provide two separate validation perspectives.
