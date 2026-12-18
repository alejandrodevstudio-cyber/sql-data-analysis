import { rows, single } from "./db.js";

export function eur(cents) {
  if (cents === null || cents === undefined) return "—";
  return new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function number(value) {
  return new Intl.NumberFormat("en-IE").format(value ?? 0);
}

export function netSalesSql() {
  return `WITH line_net AS (
    SELECT ((oi.unit_price_cents * oi.quantity * (10000 - oi.discount_basis_points)) + 5000) / 10000 AS net_cents
    FROM orders o JOIN order_items oi ON oi.order_id = o.order_id
    WHERE o.status = 'completed' AND (:start IS NULL OR o.order_date >= :start) AND (:end IS NULL OR o.order_date <= :end))
    SELECT COALESCE(SUM(net_cents),0) AS cents FROM line_net`;
}

const periodParameters = period => ({
  ":start": period?.start || null,
  ":end": period?.end || null,
});

export function datasetCoverage() {
  return single(`SELECT MIN(order_date) AS start_date, MAX(order_date) AS end_date FROM orders`);
}

export function datasetYears() {
  return rows(`SELECT DISTINCT substr(order_date,1,4) AS year FROM orders ORDER BY year`);
}

export function executiveMetrics(period={}) {
  const parameters = periodParameters(period);
  const counts = single(`
    SELECT
      (SELECT COUNT(*) FROM orders o WHERE (:start IS NULL OR o.order_date >= :start) AND (:end IS NULL OR o.order_date <= :end)) AS total_orders,
      (SELECT COUNT(*) FROM orders o WHERE o.status='completed' AND (:start IS NULL OR o.order_date >= :start) AND (:end IS NULL OR o.order_date <= :end)) AS completed_orders,
      (SELECT COUNT(*) FROM customers) AS customers,
      (SELECT COUNT(*) FROM products) AS products,
      (SELECT COUNT(*) FROM employees) AS employees,
      (SELECT COALESCE(SUM(stock_quantity),0) FROM products) AS stock_units
  `, parameters);
  const sales = single(netSalesSql(), parameters);
  const average = single(`WITH o AS (
    SELECT o.order_id, SUM(((oi.unit_price_cents * oi.quantity * (10000-oi.discount_basis_points))+5000)/10000) net
    FROM orders o JOIN order_items oi ON oi.order_id=o.order_id
    WHERE o.status='completed' AND (:start IS NULL OR o.order_date >= :start) AND (:end IS NULL OR o.order_date <= :end)
    GROUP BY o.order_id)
    SELECT COALESCE(AVG(net),0) cents FROM o`, parameters);
  const inventory = single(`SELECT COALESCE(SUM(stock_quantity*unit_price_cents),0) cents FROM products`);
  return { ...counts, net_sales_cents: sales.cents, average_cents: average.cents, inventory_cents: inventory.cents };
}

export function monthlyRevenue(period={}) {
  const parameters = periodParameters(period);
  return rows(`WITH line_net AS (
    SELECT substr(o.order_date,1,7) month,
      ((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000 net_cents
    FROM orders o JOIN order_items oi ON oi.order_id=o.order_id
    WHERE o.status='completed' AND (:start IS NULL OR o.order_date >= :start) AND (:end IS NULL OR o.order_date <= :end))
    SELECT month, SUM(net_cents) cents FROM line_net GROUP BY month ORDER BY month`, parameters);
}

export function statusDistribution(period={}) {
  const parameters = periodParameters(period);
  return rows(`SELECT status, COUNT(*) count FROM orders o
    WHERE (:start IS NULL OR o.order_date >= :start) AND (:end IS NULL OR o.order_date <= :end)
    GROUP BY status ORDER BY count DESC`, parameters);
}

export function revenueByDimension(dimension, period={}) {
  const parameters = periodParameters(period);
  const join = dimension === "category"
    ? "JOIN products p ON p.product_id=oi.product_id"
    : "JOIN customers c ON c.customer_id=o.customer_id";
  const key = dimension === "category" ? "p.category" : "c.country";
  return rows(`WITH line_net AS (
    SELECT ${key} dimension,
      ((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000 net_cents
    FROM orders o JOIN order_items oi ON oi.order_id=o.order_id ${join}
    WHERE o.status='completed' AND (:start IS NULL OR o.order_date >= :start) AND (:end IS NULL OR o.order_date <= :end))
    SELECT dimension, SUM(net_cents) cents FROM line_net GROUP BY dimension ORDER BY cents DESC`, parameters);
}

export function bestSelling(period={}) {
  const parameters = periodParameters(period);
  return rows(`SELECT p.product_name, SUM(oi.quantity) units
    FROM orders o JOIN order_items oi ON oi.order_id=o.order_id JOIN products p ON p.product_id=oi.product_id
    WHERE o.status='completed' AND (:start IS NULL OR o.order_date >= :start) AND (:end IS NULL OR o.order_date <= :end)
    GROUP BY p.product_id,p.product_name ORDER BY units DESC,p.product_name LIMIT 10`, parameters);
}

export function salesFilterOptions() {
  return {
    years: rows(`SELECT DISTINCT substr(order_date,1,4) year FROM orders ORDER BY year`),
    statuses: rows(`SELECT DISTINCT status FROM orders ORDER BY status`),
    payments: rows(`SELECT DISTINCT payment_method FROM orders ORDER BY payment_method`),
    countries: rows(`SELECT DISTINCT country FROM customers ORDER BY country`),
    categories: rows(`SELECT DISTINCT category FROM products ORDER BY category`)
  };
}

export function salesMetrics(period={}, filters={}) {
  const p = periodParameters(period);
  const named = { ...p, ":status": filters.status && filters.status !== "all" ? filters.status : null,
    ":payment": filters.payment && filters.payment !== "all" ? filters.payment : null,
    ":country": filters.country && filters.country !== "all" ? filters.country : null,
    ":category": filters.category && filters.category !== "all" ? filters.category : null };
  const categoryJoin = filters.category && filters.category !== "all"
    ? `AND EXISTS (SELECT 1 FROM order_items ci JOIN products cp ON cp.product_id=ci.product_id WHERE ci.order_id=o.order_id AND cp.category=:category)`
    : "";
  const netSales = single(`WITH matching_orders AS (
      SELECT o.order_id,o.status FROM orders o JOIN customers c ON c.customer_id=o.customer_id
      WHERE (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end)
        AND (:status IS NULL OR o.status=:status) AND (:payment IS NULL OR o.payment_method=:payment)
        AND (:country IS NULL OR c.country=:country) ${categoryJoin}
    ), lines AS (
      SELECT oi.order_item_id,oi.unit_price_cents,oi.quantity,oi.discount_basis_points
      FROM order_items oi JOIN matching_orders mo ON mo.order_id=oi.order_id WHERE mo.status='completed'
    )
    SELECT COALESCE(SUM(((unit_price_cents*quantity*(10000-discount_basis_points))+5000)/10000),0) cents FROM lines`, named);
  const counts = single(`SELECT
      (SELECT COUNT(*) FROM orders o JOIN customers c ON c.customer_id=o.customer_id
       WHERE (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end)
       AND (:status IS NULL OR o.status=:status) AND (:payment IS NULL OR o.payment_method=:payment)
       AND (:country IS NULL OR c.country=:country) ${categoryJoin}) total_orders,
      (SELECT COUNT(*) FROM orders o JOIN customers c ON c.customer_id=o.customer_id
       WHERE o.status='completed' AND (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end)
       AND (:status IS NULL OR o.status=:status) AND (:payment IS NULL OR o.payment_method=:payment)
       AND (:country IS NULL OR c.country=:country) ${categoryJoin}) completed_orders,
      (SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN customers c ON c.customer_id=o.customer_id
       WHERE o.status='completed' AND (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end)
       AND (:status IS NULL OR o.status=:status) AND (:payment IS NULL OR o.payment_method=:payment)
       AND (:country IS NULL OR c.country=:country) ${categoryJoin}) units`, named);
  const average = counts.completed_orders ? netSales.cents / counts.completed_orders : 0;
  return { ...counts, net_sales_cents:netSales.cents, average_cents:average,
    completion_rate: counts.total_orders ? counts.completed_orders/counts.total_orders*100 : 0 };
}

function salesParameters(period={}, filters={}) {
  return { ...periodParameters(period),
    ":status": filters.status && filters.status !== "all" ? filters.status : null,
    ":payment": filters.payment && filters.payment !== "all" ? filters.payment : null,
    ":country": filters.country && filters.country !== "all" ? filters.country : null,
    ":category": filters.category && filters.category !== "all" ? filters.category : null };
}

export function salesOrderRows(period={}, filters={}) {
  const p=salesParameters(period,filters);
  const category = p[":category"] ? `AND EXISTS (SELECT 1 FROM order_items ci JOIN products cp ON cp.product_id=ci.product_id WHERE ci.order_id=o.order_id AND cp.category=:category)` : "";
  return rows(`SELECT o.order_id,o.order_date,c.first_name||' '||c.last_name customer,c.country,o.status,o.payment_method,
      COALESCE(SUM(oi.quantity),0) units,
      COALESCE(SUM(oi.unit_price_cents*oi.quantity),0) historical_cents,
      COALESCE(SUM(CASE WHEN o.status='completed' THEN ((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000 ELSE 0 END),0) recognised_cents
    FROM orders o JOIN customers c ON c.customer_id=o.customer_id LEFT JOIN order_items oi ON oi.order_id=o.order_id
    WHERE (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end)
      AND (:status IS NULL OR o.status=:status) AND (:payment IS NULL OR o.payment_method=:payment)
      AND (:country IS NULL OR c.country=:country) ${category}
    GROUP BY o.order_id,o.order_date,c.first_name,c.last_name,c.country,o.status,o.payment_method
    ORDER BY o.order_date DESC,o.order_id DESC`,p);
}

export function salesMonthly(period={}, filters={}) {
  const p=salesParameters(period,filters); const category=p[":category"]?`AND EXISTS (SELECT 1 FROM order_items ci JOIN products cp ON cp.product_id=ci.product_id WHERE ci.order_id=o.order_id AND cp.category=:category)`:"";
  return {
    revenue: rows(`WITH matching AS (SELECT o.* FROM orders o JOIN customers c ON c.customer_id=o.customer_id
      WHERE (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end) AND (:status IS NULL OR o.status=:status)
      AND (:payment IS NULL OR o.payment_method=:payment) AND (:country IS NULL OR c.country=:country) ${category})
      SELECT substr(m.order_date,1,7) period,SUM(((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000) cents
      FROM matching m JOIN order_items oi ON oi.order_id=m.order_id WHERE m.status='completed' GROUP BY period ORDER BY period`,p),
    volume: rows(`SELECT substr(o.order_date,1,7) period,COUNT(*) count FROM orders o JOIN customers c ON c.customer_id=o.customer_id
      WHERE (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end) AND (:status IS NULL OR o.status=:status)
      AND (:payment IS NULL OR o.payment_method=:payment) AND (:country IS NULL OR c.country=:country) ${category}
      GROUP BY period ORDER BY period`,p)
  };
}

export function salesDistribution(period={}, filters={}, dimension="category") {
  const p=salesParameters(period,filters); const category=p[":category"]?`AND EXISTS (SELECT 1 FROM order_items ci JOIN products cp ON cp.product_id=ci.product_id WHERE ci.order_id=o.order_id AND cp.category=:category)`:"";
  if(dimension==="payment") return rows(`SELECT payment_method dimension,COUNT(*) count FROM orders o JOIN customers c ON c.customer_id=o.customer_id
    WHERE (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end) AND (:status IS NULL OR o.status=:status)
    AND (:payment IS NULL OR o.payment_method=:payment) AND (:country IS NULL OR c.country=:country) ${category} GROUP BY payment_method ORDER BY count DESC`,p);
  if(dimension==="status") return rows(`SELECT status dimension,COUNT(*) count FROM orders o JOIN customers c ON c.customer_id=o.customer_id
    WHERE (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end) AND (:status IS NULL OR o.status=:status)
    AND (:payment IS NULL OR o.payment_method=:payment) AND (:country IS NULL OR c.country=:country) ${category} GROUP BY status ORDER BY count DESC`,p);
  const key=dimension==="country"?"c.country":"p.category";
  return rows(`SELECT ${key} dimension,SUM(((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000) cents
    FROM orders o JOIN customers c ON c.customer_id=o.customer_id JOIN order_items oi ON oi.order_id=o.order_id JOIN products p ON p.product_id=oi.product_id
    WHERE o.status='completed' AND (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end)
    AND (:status IS NULL OR o.status=:status) AND (:payment IS NULL OR o.payment_method=:payment) AND (:country IS NULL OR c.country=:country)
    ${p[":category"]?"AND p.category=:category":""} GROUP BY dimension ORDER BY cents DESC`,p);
}

export function salesBestSelling(period={}, filters={}) {
  const p=salesParameters(period,filters);
  return rows(`SELECT p.product_name,SUM(oi.quantity) units FROM orders o JOIN customers c ON c.customer_id=o.customer_id
    JOIN order_items oi ON oi.order_id=o.order_id JOIN products p ON p.product_id=oi.product_id
    WHERE o.status='completed' AND (:start IS NULL OR o.order_date>=:start) AND (:end IS NULL OR o.order_date<=:end)
    AND (:status IS NULL OR o.status=:status) AND (:payment IS NULL OR o.payment_method=:payment) AND (:country IS NULL OR c.country=:country)
    ${p[":category"]?"AND p.category=:category":""} GROUP BY p.product_id,p.product_name ORDER BY units DESC,p.product_name LIMIT 10`,p);
}

export function customerFilterOptions() {
  return {
    countries: rows(`SELECT DISTINCT country FROM customers ORDER BY country`),
    segments: rows(`SELECT DISTINCT customer_segment FROM customers ORDER BY customer_segment`)
  };
}

function customerParameters(filters={}) {
  return {
    ":country": filters.country && filters.country !== "all" ? filters.country : null,
    ":segment": filters.segment && filters.segment !== "all" ? filters.segment : null,
    ":start": filters.start || null,
    ":end": filters.end || null,
  };
}

const customerBaseWhere = `WHERE (:country IS NULL OR c.country=:country)
  AND (:segment IS NULL OR c.customer_segment=:segment)
  AND (:start IS NULL OR c.registration_date>=:start)
  AND (:end IS NULL OR c.registration_date<=:end)`;

export function customerStats(filters={}) {
  const p=customerParameters(filters);
  return rows(`WITH base AS (
    SELECT c.customer_id,c.first_name,c.last_name,c.country,c.city,c.customer_segment,c.registration_date,
      COUNT(o.order_id) total_orders,
      SUM(CASE WHEN o.status='completed' THEN 1 ELSE 0 END) completed_orders
    FROM customers c LEFT JOIN orders o ON o.customer_id=c.customer_id
    ${customerBaseWhere}
    GROUP BY c.customer_id,c.first_name,c.last_name,c.country,c.city,c.customer_segment,c.registration_date
  ), activity AS (
    SELECT *, CASE WHEN total_orders=0 THEN 'no_orders'
      WHEN completed_orders=0 THEN 'no_completed'
      WHEN completed_orders=1 THEN 'one_completed'
      ELSE 'multiple_completed' END activity
    FROM base
  )
  SELECT * FROM activity
  ${filters.activity && filters.activity !== "all" ? "WHERE activity=:activity" : ""}`,{
    ...p,
    ":activity": filters.activity && filters.activity !== "all" ? filters.activity : null
  });
}

export function customerMetrics(filters={}) {
  const customers=customerStats(filters);
  const ids=customers.map(x=>x.customer_id);
  if(!ids.length) return {total:0,with_completed:0,without_orders:0,repeat_customers:0,repeat_rate:0,average_lifetime_cents:0};
  const placeholders=ids.map((_,i)=>`:id${i}`).join(",");
  const named=Object.fromEntries(ids.map((id,i)=>[`:id${i}`,id]));
  const revenues=rows(`WITH line_net AS (
    SELECT o.customer_id,SUM(((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000) cents
    FROM orders o JOIN order_items oi ON oi.order_id=o.order_id
    WHERE o.status='completed' AND o.customer_id IN (${placeholders})
    GROUP BY o.customer_id
  ) SELECT c.customer_id,COALESCE(l.cents,0) cents FROM customers c LEFT JOIN line_net l ON l.customer_id=c.customer_id WHERE c.customer_id IN (${placeholders})`,{...named,...named});
  const revenueMap=new Map(revenues.map(x=>[x.customer_id,x.cents]));
  const withCompleted=customers.filter(x=>Number(x.completed_orders)>0);
  const repeat=customers.filter(x=>Number(x.completed_orders)>=2);
  const lifetime=[...revenueMap.values()].reduce((sum,value)=>sum+Number(value),0);
  return {
    total:customers.length,
    with_completed:withCompleted.length,
    without_orders:customers.filter(x=>Number(x.total_orders)==0).length,
    repeat_customers:repeat.length,
    repeat_rate:withCompleted.length ? repeat.length/withCompleted.length*100 : 0,
    average_lifetime_cents:customers.length ? lifetime/customers.length : 0
  };
}

export function customerCharts(filters={}) {
  const customers=customerStats(filters);
  const segments=new Map(), countries=new Map(), frequencies=new Map();
  customers.forEach(customer=>{
    segments.set(customer.customer_segment,(segments.get(customer.customer_segment)||0)+1);
    countries.set(customer.country,(countries.get(customer.country)||0)+1);
    const completed=Number(customer.completed_orders);
    const bucket=completed===0?"0 completed":completed===1?"1 completed":"2+ completed";
    frequencies.set(bucket,(frequencies.get(bucket)||0)+1);
  });
  const revenueCustomers=customerStats(filters).map(customer=>{
    const dbCustomers=customerMetrics(filters);
    return customer;
  });
  const ids=customers.map(x=>x.customer_id);
  const top=[];
  if(ids.length){
    const placeholders=ids.map((_,i)=>`:id${i}`).join(",");
    const named=Object.fromEntries(ids.map((id,i)=>[`:id${i}`,id]));
    top.push(...rows(`SELECT c.customer_id,c.first_name,c.last_name,c.country,
      COALESCE(SUM(CASE WHEN o.status='completed' THEN ((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000 ELSE 0 END),0) cents
      FROM customers c LEFT JOIN orders o ON o.customer_id=c.customer_id LEFT JOIN order_items oi ON oi.order_id=o.order_id
      WHERE c.customer_id IN (${placeholders}) GROUP BY c.customer_id,c.first_name,c.last_name,c.country
      ORDER BY cents DESC,c.customer_id LIMIT 10`,named));
  }
  const registrations=new Map();
  customers.forEach(customer=>{const month=String(customer.registration_date).slice(0,7);registrations.set(month,(registrations.get(month)||0)+1)});
  return {
    segments:[...segments.entries()].map(([dimension,count])=>({dimension,count})),
    countries:[...countries.entries()].map(([dimension,count])=>({dimension,count})).sort((a,b)=>b.count-a.count),
    registrations:[...registrations.entries()].map(([dimension,count])=>({dimension,count})).sort((a,b)=>a.dimension.localeCompare(b.dimension)),
    frequencies:[...frequencies.entries()].map(([dimension,count])=>({dimension,count})),
    top
  };
}

export function inventoryCategories() {
  return rows(`SELECT DISTINCT category FROM products ORDER BY category`);
}

export function inventoryProducts(filters={}) {
  const p={
    ":category": filters.category && filters.category !== "all" ? filters.category : null,
    ":activity": filters.activity && filters.activity !== "all" ? Number(filters.activity) : null,
    ":stock": filters.stock && filters.stock !== "all" ? filters.stock : null,
    ":min": filters.min !== null && filters.min !== undefined && filters.min !== "" ? Number(filters.min)*100 : null,
    ":max": filters.max !== null && filters.max !== undefined && filters.max !== "" ? Number(filters.max)*100 : null,
  };
  return rows(`SELECT p.*, CASE WHEN stock_quantity=0 THEN 'out'
      WHEN stock_quantity<20 THEN 'low' ELSE 'in_stock' END stock_status,
      (unit_price_cents-cost_price_cents) gross_profit_cents,
      CASE WHEN unit_price_cents=0 THEN NULL ELSE (unit_price_cents-cost_price_cents)*100.0/unit_price_cents END gross_margin_pct,
      stock_quantity*unit_price_cents retail_cents,
      stock_quantity*cost_price_cents cost_cents
    FROM products p
    WHERE (:category IS NULL OR category=:category)
      AND (:activity IS NULL OR is_active=:activity)
      AND (:min IS NULL OR unit_price_cents>=:min)
      AND (:max IS NULL OR unit_price_cents<=:max)
      AND (:stock IS NULL OR (:stock='out' AND stock_quantity=0)
        OR (:stock='low' AND stock_quantity>0 AND stock_quantity<20)
        OR (:stock='in_stock' AND stock_quantity>=20))
      AND (:search IS NULL OR lower(product_name) LIKE '%'||lower(:search)||'%')
    ORDER BY product_name`,{...p,":search":filters.search||null});
}

export function inventoryMetrics(products) {
  const active=products.filter(p=>Number(p.is_active)==1);
  return {
    total:products.length,
    active:active.length,
    inactive:products.length-active.length,
    stock_units:products.reduce((sum,p)=>sum+Number(p.stock_quantity),0),
    out:products.filter(p=>Number(p.stock_quantity)==0).length,
    low:products.filter(p=>Number(p.stock_quantity)>0&&Number(p.stock_quantity)<20).length,
    retail_cents:products.reduce((sum,p)=>sum+Number(p.retail_cents),0),
    cost_cents:products.reduce((sum,p)=>sum+Number(p.cost_cents),0)
  };
}

export function inventoryCharts(products) {
  const byCategory=new Map(), retailByCategory=new Map(), costByCategory=new Map();
  products.forEach(p=>{
    byCategory.set(p.category,(byCategory.get(p.category)||0)+Number(p.stock_quantity));
    retailByCategory.set(p.category,(retailByCategory.get(p.category)||0)+Number(p.retail_cents));
    costByCategory.set(p.category,(costByCategory.get(p.category)||0)+Number(p.cost_cents));
  });
  const categories=[...byCategory.keys()].sort();
  const statuses={in_stock:0,low:0,out:0};
  products.forEach(p=>statuses[p.stock_status]=(statuses[p.stock_status]||0)+1);
  return {
    categories,
    stock:categories.map(category=>byCategory.get(category)||0),
    retail:categories.map(category=>retailByCategory.get(category)||0),
    cost:categories.map(category=>costByCategory.get(category)||0),
    prices:products.map(p=>({name:p.product_name,selling:p.unit_price_cents,cost:p.cost_price_cents,margin:p.gross_margin_pct})),
    statuses:Object.entries(statuses).map(([dimension,count])=>({dimension,count}))
  };
}

export function workforceFilterOptions() {
  return {
    departments: rows(`SELECT department_id,department_name FROM departments ORDER BY department_name`),
    statuses: rows(`SELECT DISTINCT employment_status FROM employees ORDER BY employment_status`),
    locations: rows(`SELECT DISTINCT location FROM departments ORDER BY location`)
  };
}

export function workforceEmployees(filters={}) {
  const p={
    ":department":filters.department&&filters.department!="all"?Number(filters.department):null,
    ":status":filters.status&&filters.status!="all"?filters.status:null,
    ":location":filters.location&&filters.location!="all"?filters.location:null,
    ":min":filters.min!==""&&filters.min!=null?Number(filters.min)*100:null,
    ":max":filters.max!==""&&filters.max!=null?Number(filters.max)*100:null,
    ":start":filters.start||null,
    ":end":filters.end||null,
    ":search":filters.search||null
  };
  return rows(`SELECT e.*,d.department_name,d.location,
      e.salary_cents/12.0 monthly_cents
    FROM employees e JOIN departments d ON d.department_id=e.department_id
    WHERE (:department IS NULL OR e.department_id=:department)
      AND (:status IS NULL OR e.employment_status=:status)
      AND (:location IS NULL OR d.location=:location)
      AND (:min IS NULL OR e.salary_cents>=:min)
      AND (:max IS NULL OR e.salary_cents<=:max)
      AND (:start IS NULL OR e.hire_date>=:start)
      AND (:end IS NULL OR e.hire_date<=:end)
      AND (:search IS NULL OR lower(e.first_name||' '||e.last_name||' '||e.job_title) LIKE '%'||lower(:search)||'%')
    ORDER BY e.last_name,e.first_name`,p);
}

export function workforceMetrics(employees) {
  const active=employees.filter(e=>e.employment_status==="active");
  const departments=single(`SELECT COUNT(*) count FROM departments`).count;
  const budgets=single(`SELECT COALESCE(SUM(annual_budget_cents),0) cents FROM departments`).cents;
  const recorded=employees.reduce((sum,e)=>sum+Number(e.salary_cents),0);
  const activePayroll=active.reduce((sum,e)=>sum+Number(e.salary_cents),0);
  return {
    total:employees.length,
    active:active.length,
    other:employees.length-active.length,
    departments,
    average:employees.length?recorded/employees.length:0,
    recorded,
    activePayroll,
    budgets,
    budgetRatio:budgets?activePayroll/budgets*100:0
  };
}

export function workforceCharts(employees) {
  const departments=new Map(), statusMap=new Map(), salaryByDepartment=new Map(), countsByDepartment=new Map(), hires=new Map();
  employees.forEach(e=>{
    departments.set(e.department_name,(departments.get(e.department_name)||0)+1);
    statusMap.set(e.employment_status,(statusMap.get(e.employment_status)||0)+1);
    salaryByDepartment.set(e.department_name,(salaryByDepartment.get(e.department_name)||0)+Number(e.salary_cents));
    countsByDepartment.set(e.department_name,(countsByDepartment.get(e.department_name)||0)+1);
    const month=String(e.hire_date).slice(0,7);hires.set(month,(hires.get(month)||0)+1);
  });
  const departmentNames=[...departments.keys()].sort();
  const salaries=employees.map(e=>Number(e.salary_cents)).sort((a,b)=>a-b);
  const min=salaries.length?salaries[0]:0,max=salaries.length?salaries[salaries.length-1]:0;
  const width=salaries.length?Math.max(100000,Math.ceil((max-min)/4/100000)*100000):100000;
  const rangeStart=Math.floor(min/width)*width;
  const bins=[];
  for(let start=rangeStart;start<=max+width;start+=width) bins.push({start,end:start+width,count:0});
  salaries.forEach(salary=>{const index=Math.min(bins.length-1,Math.floor((salary-rangeStart)/width));bins[index].count++});
  return {
    departments:departmentNames.map(department=>({department,count:departments.get(department)})),
    statuses:[...statusMap.entries()].map(([dimension,count])=>({dimension,count})),
    averageSalaries:departmentNames.map(department=>({department,cents:(salaryByDepartment.get(department)||0)/(countsByDepartment.get(department)||1)})),
    salaryBins:bins.filter(bin=>bin.count>0).map(bin=>({label:`€${(bin.start/100).toLocaleString("en-IE")}–€${(bin.end/100).toLocaleString("en-IE")}`,count:bin.count})),
    hires:[...hires.entries()].map(([month,count])=>({month,count})).sort((a,b)=>a.month.localeCompare(b.month))
  };
}
