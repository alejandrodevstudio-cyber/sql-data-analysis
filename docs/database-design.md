# Database design

The synthetic database has six tables and four declared foreign-key relationships. The authoritative schema is `database/schema.sql`.

Foreign keys include customer-to-order, order-to-order-item, product-to-order-item and employee-to-department relationships. Constraints and integrity checks validate core identifiers, quantities, statuses and financial values. Additional indexes are in `database/indexes.sql`.

Money is stored as integer cents and discounts as basis points. Historical order-item prices and discounts preserve transaction pricing rather than rereading current product prices.
