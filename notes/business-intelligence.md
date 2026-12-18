# Business Intelligence

## Metric definitions

- Recognised net sales: completed order item quantity multiplied by its historical transaction unit price, less a per-line basis-point discount.
- Monthly revenue: recognised net sales grouped by `substr(order_date, 1, 7)`.
- Average completed order value: sum of recognised line net values at order grain, then averaged.
- Repeat purchase rate: completed purchasers with more than one completed order divided by all completed purchasers.
- Inventory valuation: current stock quantity multiplied by current catalogue selling cents.
- Gross profit: catalogue selling cents less catalogue cost cents; it is not net profit.

## Rounding

Each discounted line is rounded to nearest euro cent using `(gross_cents + 5000) / 10000`, equivalent to half-up for non-negative values in SQLite integer arithmetic. Final euros are cents divided by 100. This rounding policy is documented because it can differ from rounding aggregated cents.
