import { initialiseDatabase, resetDatabase, getDatabase, createIsolatedDatabase, getSourceBytes, rows, single } from "./db.js";
import { executiveMetrics, eur, number, monthlyRevenue, statusDistribution, revenueByDimension, bestSelling, datasetCoverage, datasetYears,
  salesFilterOptions, salesMetrics, salesOrderRows, salesMonthly, salesDistribution, salesBestSelling,
  customerFilterOptions, customerMetrics, customerStats, customerCharts,
  inventoryCategories, inventoryProducts, inventoryMetrics, inventoryCharts,
  workforceFilterOptions, workforceEmployees, workforceMetrics, workforceCharts } from "./metrics.js";
import { renderChart } from "./charts.js";
import { downloadCsv } from "./export.js";

const titles = {
  overview:["Analytics workspace","Executive Overview"], sales:["Commercial performance","Sales Intelligence"],
  customers:["Customer insights","Customer Analytics"], inventory:["Catalogue operations","Inventory Management"],
  workforce:["People operations","Workforce Analytics"], explorer:["Schema and records","Database Explorer"],
  lab:["Analytical workspace","Interactive SQL Lab"]
};
const forbidden = /\b(ATTACH|DETACH|VACUUM|load_extension|pragma\s+load_extension|readfile|writefile)\b/i;
const mutation = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE)\b/i;

function el(tag, attrs={}, text="") {
  const node=document.createElement(tag); Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v)); if(text!=="") node.textContent=text; return node;
}
function toast(message) { const node=document.getElementById("toast"); node.textContent=message; node.classList.add("show"); setTimeout(()=>node.classList.remove("show"),2600); }
function humanize(value) { return String(value??"").replaceAll("_"," ").replace(/\b\w/g, letter=>letter.toUpperCase()); }
function escapeHtml(value) { const node=document.createElement("div"); node.textContent=String(value??""); return node.innerHTML; }
function panel(title, content, className="") { return `<article class="panel ${className}"><h2>${title}</h2>${content}</article>`; }
function kpi(label,value,note="") { return `<article class="kpi"><small>${label}</small><strong>${value}</strong><em>${note}</em></article>`; }

async function fetchJson(path) { const response=await fetch(path); if(!response.ok) throw new Error(`Could not load ${path}`); return response.json(); }

function tableFromRows(container, columns, data, options={}) {
  container.replaceChildren();
  let state={search:"", sort:null, dir:1, page:0, pageSize:options.pageSize||15};
  const toolbar=el("div",{class:"toolbar"});
  const search=el("input",{type:"search","aria-label":"Search table","placeholder":"Search rows"});
  toolbar.append(search); container.append(toolbar);
  const wrap=el("div",{class:"table-wrap"}), table=el("table",{class:"data-table"});
  const thead=el("thead"), header=el("tr");
  columns.forEach((column,index)=>{
    const th=el("th",{tabindex:"0",role:"button"},column);
    th.addEventListener("click",()=>{state.sort=column;state.dir=state.sort===column?-state.dir:1;render()});
    th.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" ") th.click()});
    header.append(th);
  }); thead.append(header); table.append(thead);
  const tbody=el("tbody"); table.append(tbody); wrap.append(table); container.append(wrap);
  const pager=el("div",{class:"pager"}); container.append(pager);
  function render() {
    let filtered=data.filter(row=>JSON.stringify(row).toLowerCase().includes(state.search));
    if(state.sort) filtered=[...filtered].sort((a,b)=>String(a[state.sort]??"").localeCompare(String(b[state.sort]??""),undefined,{numeric:true})*state.dir);
    const pages=Math.max(1,Math.ceil(filtered.length/state.pageSize)); state.page=Math.min(state.page,pages-1);
    tbody.replaceChildren();
    filtered.slice(state.page*state.pageSize,(state.page+1)*state.pageSize).forEach(row=>{
      const tr=el("tr");
      columns.forEach(column=>tr.append(el("td",{},row[column]===null?"NULL":String(row[column]))));
      tbody.append(tr);
    });
    pager.replaceChildren();
    pager.append(el("span",{},`${filtered.length} rows`));
    const prev=el("button",{},"Previous"), next=el("button",{},"Next");
    prev.disabled=state.page===0; next.disabled=state.page>=pages-1;
    prev.onclick=()=>{state.page--;render()}; next.onclick=()=>{state.page++;render()};
    pager.append(prev,el("span",{},`${state.page+1}/${pages}`),next);
  }
  search.addEventListener("input",()=>{state.search=search.value.toLowerCase();state.page=0;render()}); render();
}

function dbRows(sql) { return rows(sql); }

let overviewPeriod={start:null,end:null,label:"All time"};

const kpiSvg = type => {
  const icons={
    revenue:'<svg viewBox="0 0 24 24"><path d="M12 2v20M17 6.5c0-2-2-3.5-5-3.5S7 4.5 7 6.5 9 9.5 12 10s5 1.5 5 3.5S15 17 12 17s-5-1.5-5-3.5"/></svg>',
    average:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/></svg>',
    orders:'<svg viewBox="0 0 24 24"><path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/></svg>',
    customers:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 2.5-6 6-6s6 2 6 6M16 7c2 0 3 1 3 3s-1 3-3 3M16 14c3 0 5 2 5 6"/></svg>',
    products:'<svg viewBox="0 0 24 24"><path d="M4 7l8-4 8 4-8 4zM4 7v10l8 4 8-4V7M12 11v10"/></svg>',
    inventory:'<svg viewBox="0 0 24 24"><path d="M3 7h18v13H3zM7 7V4h10v3M3 12h18"/></svg>',
    workforce:'<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/></svg>',
    completion:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'
  };
  return icons[type]||icons.orders;
};

function kpiCard(title,value,definition,icon,accent="cyan",snapshot=false){
  return `<article class="kpi-card ${accent}"><span class="kpi-icon ${accent}" aria-hidden="true">${kpiSvg(icon)}</span><div><p>${title}${snapshot?' <span class="snapshot-tag">Snapshot</span>':''}</p><strong>${value}</strong><small>${definition}</small></div></article>`;
}

function overview() {
  const coverage=datasetCoverage();
  const years=datasetYears();
  const m=executiveMetrics(overviewPeriod);
  const completion=m.total_orders ? m.completed_orders/m.total_orders*100 : 0;
  const page=document.getElementById("overview");
  page.innerHTML=`<div class="executive-heading">
    <div><p class="eyebrow">NEXORA Executive Intelligence</p><h2>Business Performance</h2><p>Monitor sales, customer behaviour and operational performance through real SQL analytics.</p></div>
    <div class="coverage"><span>Dataset coverage</span><strong>${coverage.start_date} — ${coverage.end_date}</strong></div>
  </div>
  <section class="period-filter" aria-label="Executive date filters">
    <div class="period-presets">
      <button type="button" data-period="all" class="${!overviewPeriod.start&&!overviewPeriod.end?'active':''}">All time</button>
      ${years.map(row=>`<button type="button" data-period="${row.year}" class="${overviewPeriod.label===row.year?'active':''}">${row.year}</button>`).join("")}
    </div>
    <div class="custom-period">
      <label>Start date<input id="overview-start" type="date" value="${overviewPeriod.start||coverage.start_date}" min="${coverage.start_date}" max="${coverage.end_date}"></label>
      <label>End date<input id="overview-end" type="date" value="${overviewPeriod.end||coverage.end_date}" min="${coverage.start_date}" max="${coverage.end_date}"></label>
      <button id="overview-apply" class="primary-button" type="button">Apply filters</button>
      <button id="overview-reset" class="secondary-button" type="button">Reset</button>
    </div>
    <div class="selected-period">Selected period: <strong>${overviewPeriod.label}</strong></div>
  </section>
  <h3 class="kpi-section-title">Sales performance</h3>
  <div class="kpi-grid executive-kpis">
    ${kpiCard("Completed-order net sales",eur(m.net_sales_cents),"Recognised revenue in selected period","revenue","cyan")}
    ${kpiCard("Average completed order",eur(m.average_cents),"Average recognised value per completed order","average","violet")}
    ${kpiCard("Total orders",number(m.total_orders),"All statuses in selected period","orders","blue")}
    ${kpiCard("Completed orders",number(m.completed_orders),"Completed orders in selected period","completion","cyan")}
    ${kpiCard("Order completion rate",`${completion.toFixed(1)}%`,"Completed ÷ all orders in selected period","completion","violet")}
  </div>
  <h3 class="kpi-section-title snapshot-section">Business snapshots</h3>
  <div class="kpi-grid executive-kpis snapshot-kpis">
    ${kpiCard("Registered customers",number(m.customers),"Current registered customer snapshot","customers","blue",true)}
    ${kpiCard("Product catalogue",number(m.products),"Current catalogue snapshot","products","violet",true)}
    ${kpiCard("Inventory valuation",eur(m.inventory_cents),"Current selling-price inventory snapshot","inventory","cyan",true)}
    ${kpiCard("Workforce",number(m.employees),"Current employee snapshot across statuses","workforce","blue",true)}
  </div>
  <div class="executive-grid revenue-status">
    ${panel("Monthly recognised revenue",'<div class="chart-wrap chart-large"><canvas id="monthly-chart"></canvas></div>',"executive-panel")}
    ${panel("Order status",'<div class="chart-wrap doughnut-wrap"><canvas id="status-chart"></canvas></div><div id="status-legend" class="status-legend"></div>',"executive-panel")}
  </div>
  <div class="executive-grid category-country">
    ${panel("Revenue by category",'<div class="chart-wrap chart-medium"><canvas id="category-chart"></canvas></div>',"executive-panel")}
    ${panel("Revenue by customer country",'<div class="chart-wrap chart-medium"><canvas id="country-chart"></canvas></div>',"executive-panel")}
  </div>
  ${panel("Best-selling completed-order products",'<p class="panel-description">Ranking based on quantities in completed orders.</p><div class="chart-wrap chart-ranked"><canvas id="best-chart"></canvas></div>',"executive-panel")}
  <div class="dataset-note">Inventory and workforce figures are snapshots and do not change with sales date filters. Registered customers is also a current dataset snapshot.</div>`;

  document.querySelectorAll("[data-period]").forEach(button=>button.onclick=()=>{
    if(button.dataset.period==="all"){overviewPeriod={start:null,end:null,label:"All time"};}
    else{overviewPeriod={start:`${button.dataset.period}-01-01`,end:`${button.dataset.period}-12-31`,label:button.dataset.period};}
    overview();
  });
  document.getElementById("overview-apply").onclick=()=>{
    const start=document.getElementById("overview-start").value||null;
    const end=document.getElementById("overview-end").value||null;
    if(start&&end&&start>end){toast("Start date must be on or before end date");return;}
    overviewPeriod={start,end,label:start||end?`${start||coverage.start_date} — ${end||coverage.end_date}`:"All time"};
    overview();
  };
  document.getElementById("overview-reset").onclick=()=>{overviewPeriod={start:null,end:null,label:"All time"};overview();};
  renderExecutiveCharts();
}

function renderExecutiveCharts(){
  const euroTooltip={label(context){const value=context.parsed.y??context.parsed;return ` ${new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"}).format(value)}`}};
  const months=monthlyRevenue(overviewPeriod);
  renderChart("monthly-chart","line",months.map(x=>x.month),months.map(x=>x.cents/100),{label:"Net sales (EUR)",area:true,yCallback:value=>`€${Number(value).toLocaleString("en-IE")}`,tooltip:euroTooltip,emptyMessage:"No revenue in the selected period."});
  const statuses=statusDistribution(overviewPeriod);
  const statusOrder=["completed","shipped","processing","pending","cancelled"];
  const colors={completed:"#55e6e2",shipped:"#a78bfa",processing:"#4e91e6",pending:"#e6ad50",cancelled:"#ef6b73"};
  const sorted=statusOrder.map(status=>statuses.find(x=>x.status===status)||{status,count:0});
  const total=sorted.reduce((sum,x)=>sum+Number(x.count),0);
  renderChart("status-chart","doughnut",sorted.map(x=>x.status),sorted.map(x=>x.count),{legend:false,colors:sorted.map(x=>colors[x.status]),centerText:String(total),emptyMessage:"No orders in the selected period."});
  const legend=document.getElementById("status-legend");
  if(legend) legend.innerHTML=sorted.map(x=>`<div><i style="background:${colors[x.status]}"></i><span>${x.status}</span><strong>${x.count} · ${total?((x.count/total)*100).toFixed(1):"0.0"}%</strong></div>`).join("");
  const categories=revenueByDimension("category",overviewPeriod);
  renderChart("category-chart","bar",categories.map(x=>x.dimension),categories.map(x=>x.cents/100),{label:"Net sales",yCallback:value=>`€${Number(value).toLocaleString("en-IE")}`,tooltip:euroTooltip,emptyMessage:"No category revenue in the selected period."});
  const countries=revenueByDimension("country",overviewPeriod);
  renderChart("country-chart","bar",countries.map(x=>x.dimension),countries.map(x=>x.cents/100),{label:"Net sales",yCallback:value=>`€${Number(value).toLocaleString("en-IE")}`,tooltip:euroTooltip,emptyMessage:"No country revenue in the selected period."});
  const best=bestSelling(overviewPeriod);
  renderChart("best-chart","bar",best.map(x=>x.product_name),best.map(x=>x.units),{indexAxis:"y",label:"Completed-order units",legend:false,emptyMessage:"No completed products in the selected period."});
}

function sales() {
  const page=document.getElementById("sales");
  if(!page) throw new Error("Sales Intelligence container is missing.");
  const coverage=datasetCoverage(), options=salesFilterOptions();
  let period={start:null,end:null,label:"All time"}, filters={status:"all",payment:"all",country:"all",category:"all"};
  const opt=(values,key)=>["<option value='all'>All</option>",...values.map(x=>{const v=x[key];return `<option value="${String(v).replaceAll('"',"&quot;")}">${humanize(v)}</option>`}).join("")].join("");
  page.innerHTML=`<div class="section-heading"><div><p class="eyebrow">Commercial Analytics</p><h2>Sales Intelligence</h2><p>Analyse recognised completed-order revenue and transaction activity within the selected filters.</p></div><div class="coverage"><span>Dataset coverage</span><strong>${coverage.start_date} — ${coverage.end_date}</strong></div></div>
  <section class="sales-filter period-filter" aria-label="Sales filters">
    <div class="period-presets" id="sales-presets"><button data-period="all" class="active">All time</button>${options.years.map(x=>`<button data-period="${x.year}">${x.year}</button>`).join("")}</div>
    <div class="sales-filter-grid">
      <label>Start date<input id="sales-start" type="date" value="${coverage.start_date}" min="${coverage.start_date}" max="${coverage.end_date}"></label>
      <label>End date<input id="sales-end" type="date" value="${coverage.end_date}" min="${coverage.start_date}" max="${coverage.end_date}"></label>
      <label>Order status<select id="sales-status">${opt(options.statuses,"status")}</select></label>
      <label>Payment method<select id="sales-payment">${opt(options.payments,"payment_method")}</select></label>
      <label>Customer country<select id="sales-country">${opt(options.countries,"country")}</select></label>
      <label>Product category<select id="sales-category">${opt(options.categories,"category")}</select></label>
    </div>
    <div class="filter-actions"><button id="sales-apply" class="primary-button">Apply filters</button><button id="sales-reset" class="secondary-button">Reset</button><strong id="sales-selected">All time</strong></div>
  </section>
  <div id="sales-kpis" class="kpi-grid sales-kpis"></div>
  <div class="sales-charts">
    ${panel("Monthly recognised revenue",'<div class="chart-wrap chart-large"><canvas id="sales-monthly-revenue"></canvas></div>',"executive-panel")}
    ${panel("Monthly order volume",'<div class="chart-wrap chart-large"><canvas id="sales-monthly-volume"></canvas></div>',"executive-panel")}
    ${panel("Revenue by product category",'<div class="chart-wrap chart-medium"><canvas id="sales-category-chart"></canvas></div>',"executive-panel")}
    ${panel("Revenue by customer country",'<div class="chart-wrap chart-medium"><canvas id="sales-country-chart"></canvas></div>',"executive-panel")}
    ${panel("Best-selling completed-order products",'<div class="chart-wrap chart-medium"><canvas id="sales-best"></canvas></div>',"executive-panel")}
    ${panel("Payment method distribution",'<div class="chart-wrap chart-medium"><canvas id="sales-payment-chart"></canvas></div><div id="sales-payment-legend" class="distribution-legend"></div>',"executive-panel")}
    ${panel("Order status distribution",'<div class="chart-wrap chart-medium"><canvas id="sales-status-chart"></canvas></div><div id="sales-status-legend" class="distribution-legend"></div>',"executive-panel")}
  </div>
  <section class="sales-table-section">${panel("Transactions","<div class='table-toolbar'><input id='sales-search' type='search' placeholder='Search transactions'><label>Rows<select id='sales-page-size'><option>10</option><option selected>25</option><option>50</option></select></label><button id='sales-export' class='secondary-button'>Export CSV</button><span id='sales-row-count'></span></div><div id='sales-table-wrap' class='table-wrap'></div><div id='sales-pager' class='pager'></div><p class='metric-note'>Category filtering selects complete orders containing at least one matching category. Financial KPIs include complete matching orders, except that recognised revenue remains completed-order-only. Status-filtered non-completed selections therefore have zero recognised revenue.</p>","executive-panel")}</section>
  <div id="order-modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="order-modal-title" hidden><div class="modal-card"><button id="order-modal-close" class="modal-close" aria-label="Close order details">×</button><div id="order-modal-content"></div></div></div>`;

  const setFilterValues=()=>{filters={status:document.getElementById("sales-status").value,payment:document.getElementById("sales-payment").value,country:document.getElementById("sales-country").value,category:document.getElementById("sales-category").value}};
  let salesRows=[], salesSort={key:"order_date",dir:-1}, salesPage=0;
  function apply(){
    setFilterValues();
    const start=document.getElementById("sales-start").value||null,end=document.getElementById("sales-end").value||null;
    if(start&&end&&start>end){toast("Start date must be on or before end date");return}
    period={start,end,label:start||end?`${start||coverage.start_date} — ${end||coverage.end_date}`:"All time"};
    document.querySelectorAll("#sales-presets button").forEach(x=>x.classList.toggle("active",x.dataset.period==="all"&&!start&&!end));
    document.getElementById("sales-selected").textContent=period.label;
    renderSales();
  }
  document.getElementById("sales-apply").onclick=apply;
  document.getElementById("sales-reset").onclick=()=>{period={start:null,end:null,label:"All time"};filters={status:"all",payment:"all",country:"all",category:"all"};document.getElementById("sales-start").value=coverage.start_date;document.getElementById("sales-end").value=coverage.end_date;["status","payment","country","category"].forEach(x=>document.getElementById(`sales-${x}`).value="all");document.getElementById("sales-selected").textContent="All time";renderSales()};
  document.querySelectorAll("#sales-presets [data-period]").forEach(button=>button.onclick=()=>{document.querySelectorAll("#sales-presets button").forEach(x=>x.classList.remove("active"));button.classList.add("active");if(button.dataset.period==="all"){period={start:null,end:null,label:"All time"};}else{period={start:`${button.dataset.period}-01-01`,end:`${button.dataset.period}-12-31`,label:button.dataset.period};}document.getElementById("sales-start").value=period.start||coverage.start_date;document.getElementById("sales-end").value=period.end||coverage.end_date;renderSales();});
  document.getElementById("sales-search").oninput=()=>{salesPage=0;renderTable()};
  document.getElementById("sales-page-size").onchange=()=>{salesPage=0;renderTable()};
  document.getElementById("sales-export").onclick=()=>exportSalesCsv();
  renderSales();

  function renderSales(){
    setFilterValues();
    const m=salesMetrics(period,filters);
    document.getElementById("sales-kpis").innerHTML=
      kpiCard("Completed-order net sales",eur(m.net_sales_cents),"Recognised revenue","revenue","cyan")+
      kpiCard("Average completed order",eur(m.average_cents),"Average recognised value","average","violet")+
      kpiCard("Total orders",number(m.total_orders),"All statuses matching filters","orders","blue")+
      kpiCard("Completed orders",number(m.completed_orders),"Recognised subset","completion","cyan")+
      kpiCard("Order completion rate",`${m.completion_rate.toFixed(1)}%`,"Completed ÷ matching orders","completion","violet")+
      kpiCard("Units sold",number(m.units),"In completed matching orders","products","blue");
    renderSalesCharts();
    salesRows=salesOrderRows(period,filters);salesPage=0;renderTable();
  }

  function renderSalesCharts(){
    const euro={label(context){const value=context.parsed.y??context.parsed;return ` ${eur(Number(value)*100)}`}};
    const monthly=salesMonthly(period,filters);
    renderChart("sales-monthly-revenue","line",monthly.revenue.map(x=>x.period),monthly.revenue.map(x=>x.cents/100),{label:"Net sales (EUR)",yCallback:value=>`€${Number(value).toLocaleString("en-IE")}`,tooltip:euro,area:true,emptyMessage:"No revenue in the selected period."});
    renderChart("sales-monthly-volume","bar",monthly.volume.map(x=>x.period),monthly.volume.map(x=>x.count),{label:"Orders",legend:false,emptyMessage:"No orders in the selected period."});
    const category=salesDistribution(period,filters,"category");    renderChart("sales-category-chart","bar",category.map(x=>x.dimension),category.map(x=>x.cents/100),{label:"Net sales",yCallback:value=>`€${Number(value).toLocaleString("en-IE")}`,tooltip:euro,emptyMessage:"No category revenue."});
    const country=salesDistribution(period,filters,"country");renderChart("sales-country-chart","bar",country.map(x=>x.dimension),country.map(x=>x.cents/100),{label:"Net sales",yCallback:value=>`€${Number(value).toLocaleString("en-IE")}`,tooltip:euro,emptyMessage:"No country revenue."});
    const best=salesBestSelling(period,filters);renderChart("sales-best","bar",best.map(x=>x.product_name),best.map(x=>x.units),{indexAxis:"y",label:"Units",legend:false,emptyMessage:"No completed products."});
    const payment=salesDistribution(period,filters,"payment");
    const paymentTotal=payment.reduce((sum,x)=>sum+Number(x.count),0);
    const paymentColors=["#55e6e2","#a78bfa","#4e91e6","#e6ad50","#ef6b73","#61b58b"];
    renderChart("sales-payment-chart","doughnut",payment.map(x=>humanize(x.dimension)),payment.map(x=>x.count),{colors:paymentColors,emptyMessage:"No payment data."});
    const paymentLegend=document.getElementById("sales-payment-legend");
    if(paymentLegend) paymentLegend.innerHTML=payment.map((x,index)=>`<div><i style="background:${paymentColors[index%paymentColors.length]}"></i><span>${humanize(x.dimension)}</span><strong>${x.count} · ${paymentTotal?((x.count/paymentTotal)*100).toFixed(1):"0.0"}%</strong></div>`).join("");
    const statuses=salesDistribution(period,filters,"status");
    const statusTotal=statuses.reduce((sum,x)=>sum+Number(x.count),0);
    const statusColors={completed:"#55e6e2",shipped:"#a78bfa",processing:"#4e91e6",pending:"#e6ad50",cancelled:"#ef6b73"};
    const statusOrder=["completed","shipped","processing","pending","cancelled"];
    const orderedStatuses=statusOrder.map(status=>statuses.find(x=>x.dimension===status)||{dimension:status,count:0});
    renderChart("sales-status-chart","doughnut",orderedStatuses.map(x=>humanize(x.dimension)),orderedStatuses.map(x=>x.count),{colors:orderedStatuses.map(x=>statusColors[x.dimension]),emptyMessage:"No status data."});
    const statusLegend=document.getElementById("sales-status-legend");
    if(statusLegend) statusLegend.innerHTML=orderedStatuses.map(x=>`<div><i style="background:${statusColors[x.dimension]}"></i><span>${humanize(x.dimension)}</span><strong>${x.count} · ${statusTotal?((x.count/statusTotal)*100).toFixed(1):"0.0"}%</strong></div>`).join("");
  }

  function renderTable(){
    const term=document.getElementById("sales-search").value.toLowerCase();
    let filtered=salesRows.filter(row=>Object.values(row).join(" ").toLowerCase().includes(term));
    filtered=[...filtered].sort((a,b)=>{const av=a[salesSort.key],bv=b[salesSort.key];if(typeof av==="number"&&typeof bv==="number")return(av-bv)*salesSort.dir;return String(av).localeCompare(String(bv),undefined,{numeric:true})*salesSort.dir});
    const size=Number(document.getElementById("sales-page-size").value),pages=Math.max(1,Math.ceil(filtered.length/size));salesPage=Math.min(salesPage,pages-1);
    document.getElementById("sales-row-count").textContent=`${filtered.length} filtered rows · page ${salesPage+1} of ${pages}`;
    const columns=[["order_id","Order ID"],["order_date","Order date"],["customer","Customer"],["country","Country"],["status","Status"],["payment_method","Payment method"],["units","Units"],["historical_cents","Historical order value"],["recognised_cents","Recognised revenue"]];
    let html="<table class='data-table'><thead><tr>"+columns.map(([key,label])=>`<th tabindex='0' role='button' data-sort='${key}'>${label}</th>`).join("")+"</tr></thead><tbody>";
    filtered.slice(salesPage*size,(salesPage+1)*size).forEach(row=>{html+=`<tr class='clickable-row' data-order='${row.order_id}'><td>${row.order_id}</td><td>${row.order_date}</td><td>${escapeHtml(row.customer)}</td><td>${escapeHtml(row.country)}</td><td><span class='status-badge ${row.status}'>${humanize(row.status)}</span></td><td>${humanize(row.payment_method)}</td><td>${row.units}</td><td>${eur(row.historical_cents)}</td><td>${eur(row.recognised_cents)}</td></tr>`});html+="</tbody></table>";
    document.getElementById("sales-table-wrap").innerHTML=html;
    document.querySelectorAll("#sales-table-wrap th[data-sort]").forEach(th=>{th.onclick=()=>{if(salesSort.key===th.dataset.sort)salesSort.dir*=-1;else{salesSort={key:th.dataset.sort,dir:1}}renderTable()};th.onkeydown=e=>{if(e.key==="Enter")th.click()}});
    document.querySelectorAll("#sales-table-wrap tr[data-order]").forEach(tr=>{tr.onclick=()=>openOrderDetails(tr.dataset.order);tr.tabIndex=0;tr.onkeydown=e=>{if(e.key==="Enter")openOrderDetails(tr.dataset.order)}});
    document.getElementById("sales-pager").innerHTML=`<button ${salesPage===0?"disabled":""} id="sales-prev">Previous</button><span>${salesPage+1}/${pages}</span><button ${salesPage>=pages-1?"disabled":""} id="sales-next">Next</button>`;
    document.getElementById("sales-prev").onclick=()=>{salesPage--;renderTable()};document.getElementById("sales-next").onclick=()=>{salesPage++;renderTable()};
  }
  function exportSalesCsv(){
    const headers=["Order ID","Order date","Customer","Country","Status","Payment method","Units","Historical order value","Recognised revenue"];
    const rowsToExport=salesRows.map(row=>[row.order_id,row.order_date,row.customer,row.country,row.status,row.payment_method,row.units,(row.historical_cents/100).toFixed(2),(row.recognised_cents/100).toFixed(2)]);
    downloadCsv([headers,...rowsToExport],"nexora-sales.csv");
  }
  function openOrderDetails(orderId){
    const db=getDatabase();
    const orderResult=db.exec(`SELECT o.order_id,o.order_date,o.status,o.payment_method,c.first_name,c.last_name,c.email,c.country,c.city FROM orders o JOIN customers c ON c.customer_id=o.customer_id WHERE o.order_id=?`,[Number(orderId)]);
    if(!orderResult.length)return;
    const cols=orderResult[0].columns, vals=orderResult[0].values[0], order=Object.fromEntries(cols.map((c,i)=>[c,vals[i]]));
    const lineResult=db.exec(`SELECT p.product_name,oi.quantity,oi.unit_price_cents,oi.discount_basis_points,
      oi.unit_price_cents*oi.quantity historical_cents,
      ((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000 recognised_cents
      FROM order_items oi JOIN products p ON p.product_id=oi.product_id WHERE oi.order_id=? ORDER BY oi.order_item_id`,[Number(orderId)]);
    const lineCols=lineResult[0]?.columns||[], lines=lineResult[0]?.values||[];
    const historical=lines.reduce((sum,row)=>sum+Number(row[4]),0);
    const recognised=order.status==="completed"?lines.reduce((sum,row)=>sum+Number(row[5]),0):0;
    const modal=document.getElementById("order-modal"),content=document.getElementById("order-modal-content");
    content.innerHTML=`<p class="eyebrow">Order ${order.order_id}</p><h2 id="order-modal-title">Order details</h2>
      <dl class="order-summary"><div><dt>Customer</dt><dd>${escapeHtml(order.first_name+" "+order.last_name)}</dd></div><div><dt>Order date</dt><dd>${order.order_date}</dd></div><div><dt>Status</dt><dd><span class="status-badge ${order.status}">${humanize(order.status)}</span></dd></div><div><dt>Payment</dt><dd>${humanize(order.payment_method)}</dd></div><div><dt>Location</dt><dd>${escapeHtml(order.city+", "+order.country)}</dd></div></dl>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Product</th><th>Quantity</th><th>Historical unit price</th><th>Discount</th><th>Line total</th><th>Recognised line</th></tr></thead><tbody>
      ${lines.map(row=>`<tr><td>${escapeHtml(row[0])}</td><td>${row[1]}</td><td>${eur(row[2])}</td><td>${(row[3]/100).toFixed(2)}%</td><td>${eur(row[4])}</td><td>${eur(order.status==="completed"?row[5]:0)}</td></tr>`).join("")}
      </tbody></table></div><div class="order-totals"><div><span>Historical order value</span><strong>${eur(historical)}</strong></div><div><span>Recognised revenue</span><strong>${eur(recognised)}</strong></div></div>`;
    modal.hidden=false;document.getElementById("order-modal-close").focus();
    const close=()=>{modal.hidden=true;document.activeElement?.blur()};
    document.getElementById("order-modal-close").onclick=close;
    modal.onkeydown=e=>{if(e.key==="Escape")close()};
  }
}

function customers() {
  const page=document.getElementById("customers");
  if(!page) throw new Error("Customer Analytics container is missing.");
  const options=customerFilterOptions();
  let filters={country:"all",segment:"all",start:null,end:null,activity:"all"};
  const opt=(values,key)=>["<option value='all'>All</option>",...values.map(x=>`<option value="${String(x[key]).replaceAll('"',"&quot;")}">${humanize(x[key])}</option>`).join("")].join("");
  page.innerHTML=`<div class="section-heading"><div><p class="eyebrow">Customer Intelligence</p><h2>Customer Analytics</h2><p>Understand customer value and purchasing behaviour within the synthetic dataset.</p></div></div>
  <section class="period-filter customer-filter" aria-label="Customer filters">
    <div class="sales-filter-grid">
      <label>Country<select id="customer-country">${opt(options.countries,"country")}</select></label>
      <label>Segment<select id="customer-segment">${opt(options.segments,"customer_segment")}</select></label>
      <label>Registration start<input id="customer-start" type="date"></label>
      <label>Registration end<input id="customer-end" type="date"></label>
      <label>Purchase activity<select id="customer-activity"><option value="all">All customers</option><option value="no_orders">Without orders</option><option value="no_completed">Orders but no completed orders</option><option value="one_completed">One completed order</option><option value="multiple_completed">Multiple completed orders</option></select></label>
      <label>Search<input id="customer-search" type="search" placeholder="Name, email or city"></label>
    </div>
    <div class="filter-actions"><button id="customer-apply" class="primary-button">Apply filters</button><button id="customer-reset" class="secondary-button">Reset</button></div>
  </section>
  <div id="customer-kpis" class="kpi-grid sales-kpis"></div>
  <div class="sales-charts">
    ${panel("Customer segmentation",'<div class="chart-wrap chart-medium"><canvas id="customer-segment-chart"></canvas></div><div id="customer-segment-legend" class="distribution-legend"></div>',"executive-panel")}
    ${panel("Customers by country",'<div class="chart-wrap chart-medium"><canvas id="customer-country-chart"></canvas></div><div id="customer-country-legend" class="distribution-legend"></div>',"executive-panel")}
    ${panel("Customer registration trends",'<div class="chart-wrap chart-medium"><canvas id="customer-registration-chart"></canvas></div>',"executive-panel")}
    ${panel("Customer purchasing frequency",'<div class="chart-wrap chart-medium"><canvas id="customer-frequency-chart"></canvas></div><div id="customer-frequency-legend" class="distribution-legend"></div>',"executive-panel")}
    ${panel("Top customers by recognised revenue",'<div class="chart-wrap chart-medium"><canvas id="customer-top-chart"></canvas></div>',"executive-panel")}
  </div>
  ${panel("Customer directory",'<div class="table-toolbar"><span id="customer-row-count"></span><label>Rows<select id="customer-page-size"><option>10</option><option selected>25</option><option>50</option></select></label><button id="customer-export" class="secondary-button">Export CSV</button></div><div id="customer-table-wrap" class="table-wrap"></div><div id="customer-pager" class="pager"></div><p class="metric-note">Average lifetime revenue denominator: filtered customers. Repeat purchase rate: customers with 2+ completed orders ÷ customers with 1+ completed orders. Lifetime revenue is historical dataset revenue, not future customer value.</p>',"executive-panel")}
  <div id="customer-modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="customer-modal-title" hidden><div class="modal-card"><button id="customer-modal-close" class="modal-close" aria-label="Close customer details">×</button><div id="customer-modal-content"></div></div></div>`;

  let customerRows=[], customerSort={key:"customer_id",dir:1},customerPage=0;
  const readFilters=()=>{filters={country:document.getElementById("customer-country").value,segment:document.getElementById("customer-segment").value,start:document.getElementById("customer-start").value||null,end:document.getElementById("customer-end").value||null,activity:document.getElementById("customer-activity").value}};
  document.getElementById("customer-apply").onclick=()=>{readFilters();renderCustomers()};
  document.getElementById("customer-reset").onclick=()=>{["customer-country","customer-segment","customer-activity"].forEach(id=>document.getElementById(id).value="all");document.getElementById("customer-start").value="";document.getElementById("customer-end").value="";document.getElementById("customer-search").value="";filters={country:"all",segment:"all",start:null,end:null,activity:"all"};renderCustomers()};
  document.getElementById("customer-search").oninput=()=>{customerPage=0;renderDirectory()};
  document.getElementById("customer-page-size").onchange=()=>{customerPage=0;renderDirectory()};
  document.getElementById("customer-export").onclick=()=>exportCustomers();
  renderCustomers();

  function renderCustomers(){
    readFilters();
    const metrics=customerMetrics(filters);
    document.getElementById("customer-kpis").innerHTML=
      kpiCard("Registered customers",number(metrics.total),"Filtered customers","customers","blue")+
      kpiCard("Completed purchasers",number(metrics.with_completed),"At least one completed order","completion","cyan")+
      kpiCard("Customers without orders",number(metrics.without_orders),"No orders in dataset","orders","violet")+
      kpiCard("Repeat customers",number(metrics.repeat_customers),"2+ completed orders","customers","violet")+
      kpiCard("Repeat purchase rate",`${metrics.repeat_rate.toFixed(1)}%`,"Repeat customers ÷ completed purchasers","average","cyan")+
      kpiCard("Average lifetime revenue",eur(metrics.average_lifetime_cents),"Historical revenue ÷ filtered customers","revenue","blue");
    renderCustomerCharts();
    customerRows=customerStats(filters).map(customer=>{
      const revenue=getCustomerRevenue(customer.customer_id);
      return {...customer,full_name:`${customer.first_name} ${customer.last_name}`,lifetime_cents:revenue};
    });
    customerPage=0;renderDirectory();
  }

  function getCustomerRevenue(id){
    const result=getDatabase().exec(`SELECT COALESCE(SUM(((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000),0) FROM orders o JOIN order_items oi ON oi.order_id=o.order_id WHERE o.customer_id=? AND o.status='completed'`,[id]);
    return result[0]?.values[0]?.[0]||0;
  }

  function renderCustomerCharts(){
    const data=customerCharts(filters);
    const legend=(id,items,colors)=>{const node=document.getElementById(id);if(!node)return;const total=items.reduce((sum,x)=>sum+Number(x.count),0);node.innerHTML=items.map((x,i)=>`<div><i style="background:${colors[i%colors.length]}"></i><span>${humanize(x.dimension)}</span><strong>${x.count} · ${total?((x.count/total)*100).toFixed(1):"0.0"}%</strong></div>`).join("")};
    const colors=["#55e6e2","#a78bfa","#4e91e6","#e6ad50","#ef6b73","#61b58b"];
    renderChart("customer-segment-chart","doughnut",data.segments.map(x=>humanize(x.dimension)),data.segments.map(x=>x.count),{colors,emptyMessage:"No customer segments."});legend("customer-segment-legend",data.segments,colors);
    renderChart("customer-country-chart","bar",data.countries.map(x=>x.dimension),data.countries.map(x=>x.count),{label:"Customers",legend:false,emptyMessage:"No customer countries."});legend("customer-country-legend",data.countries,colors);
    renderChart("customer-registration-chart","line",data.registrations.map(x=>x.dimension),data.registrations.map(x=>x.count),{label:"Registrations",area:true,emptyMessage:"No registrations."});
    renderChart("customer-frequency-chart","doughnut",data.frequencies.map(x=>humanize(x.dimension)),data.frequencies.map(x=>x.count),{colors,emptyMessage:"No purchasing frequency data."});legend("customer-frequency-legend",data.frequencies,colors);
    renderChart("customer-top-chart","bar",data.top.map(x=>`${x.first_name} ${x.last_name} #${x.customer_id}`),data.top.map(x=>x.cents/100),{indexAxis:"y",label:"Recognised revenue (EUR)",yCallback:value=>`€${Number(value).toLocaleString("en-IE")}`,legend:false,emptyMessage:"No customer revenue."});
  }

  function renderDirectory(){
    const term=document.getElementById("customer-search").value.toLowerCase();
    let filtered=customerRows.filter(row=>Object.values(row).join(" ").toLowerCase().includes(term));
    filtered=[...filtered].sort((a,b)=>{const av=a[customerSort.key],bv=b[customerSort.key];if(typeof av==="number"&&typeof bv==="number")return(av-bv)*customerSort.dir;return String(av).localeCompare(String(bv),undefined,{numeric:true})*customerSort.dir});
    const size=Number(document.getElementById("customer-page-size").value),pages=Math.max(1,Math.ceil(filtered.length/size));customerPage=Math.min(customerPage,pages-1);
    document.getElementById("customer-row-count").textContent=`${filtered.length} filtered customers · page ${customerPage+1} of ${pages}`;
    const columns=[["customer_id","Customer ID"],["full_name","Customer"],["country","Country"],["city","City"],["customer_segment","Segment"],["registration_date","Registered"],["total_orders","Total orders"],["completed_orders","Completed"],["lifetime_cents","Lifetime revenue"],["activity","Activity"]];
    let html="<table class='data-table'><thead><tr>"+columns.map(([key,label])=>`<th tabindex='0' role='button' data-sort='${key}'>${label}</th>`).join("")+"</tr></thead><tbody>";
    filtered.slice(customerPage*size,(customerPage+1)*size).forEach(row=>{html+=`<tr class='clickable-row' data-customer='${row.customer_id}'><td>${row.customer_id}</td><td>${escapeHtml(row.full_name)}</td><td>${escapeHtml(row.country)}</td><td>${escapeHtml(row.city)}</td><td>${humanize(row.customer_segment)}</td><td>${row.registration_date}</td><td>${row.total_orders}</td><td>${row.completed_orders}</td><td>${eur(row.lifetime_cents)}</td><td>${humanize(row.activity)}</td></tr>`});html+="</tbody></table>";
    document.getElementById("customer-table-wrap").innerHTML=html;
    document.querySelectorAll("#customer-table-wrap th[data-sort]").forEach(th=>{th.onclick=()=>{if(customerSort.key===th.dataset.sort)customerSort.dir*=-1;else customerSort={key:th.dataset.sort,dir:1};renderDirectory()};th.onkeydown=e=>{if(e.key==="Enter")th.click()}});
    document.querySelectorAll("#customer-table-wrap tr[data-customer]").forEach(tr=>{tr.onclick=()=>openCustomer(tr.dataset.customer);tr.tabIndex=0;tr.onkeydown=e=>{if(e.key==="Enter")openCustomer(tr.dataset.customer)}});
    document.getElementById("customer-pager").innerHTML=`<button ${customerPage===0?"disabled":""} id="customer-prev">Previous</button><span>${customerPage+1}/${pages}</span><button ${customerPage>=pages-1?"disabled":""} id="customer-next">Next</button>`;
    document.getElementById("customer-prev").onclick=()=>{customerPage--;renderDirectory()};document.getElementById("customer-next").onclick=()=>{customerPage++;renderDirectory()};
  }

  function exportCustomers(){
    downloadCsv([["Customer ID","Name","Country","City","Segment","Registered","Total orders","Completed","Lifetime revenue","Activity"],...customerRows.map(x=>[x.customer_id,x.full_name,x.country,x.city,x.customer_segment,x.registration_date,x.total_orders,x.completed_orders,(x.lifetime_cents/100).toFixed(2),x.activity])],"nexora-customers.csv");
  }

  function openCustomer(customerId){
    const db=getDatabase();
    const customerResult=db.exec(`SELECT * FROM customers WHERE customer_id=?`,[Number(customerId)]);
    if(!customerResult.length)return;
    const customer=Object.fromEntries(customerResult[0].columns.map((c,i)=>[c,customerResult[0].values[0][i]]));
    const ordersResult=db.exec(`SELECT o.order_id,o.order_date,o.status,o.payment_method,
      COALESCE(SUM(oi.quantity),0) units,
      COALESCE(SUM(oi.unit_price_cents*oi.quantity),0) historical_cents,
      COALESCE(SUM(CASE WHEN o.status='completed' THEN ((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000 ELSE 0 END),0) recognised_cents
      FROM orders o LEFT JOIN order_items oi ON oi.order_id=o.order_id WHERE o.customer_id=? GROUP BY o.order_id,o.order_date,o.status,o.payment_method ORDER BY o.order_date DESC,o.order_id DESC`,[Number(customerId)]);
    const oc=ordersResult[0]?.columns||[],ov=ordersResult[0]?.values||[];
    const total=ov.length,completed=ov.filter(row=>row[2]==="completed").length;
    const lifetime=ov.reduce((sum,row)=>sum+Number(row[5]),0);
    const average=completed?lifetime/completed:0;
    const activity=total===0?"No orders":completed===0?"Orders without completed purchases":completed===1?"One completed order":"Multiple completed orders";
    const modal=document.getElementById("customer-modal"),content=document.getElementById("customer-modal-content");
    content.innerHTML=`<p class="eyebrow">Customer ${customer.customer_id}</p><h2 id="customer-modal-title">${escapeHtml(customer.first_name+" "+customer.last_name)}</h2>
      <dl class="order-summary"><div><dt>Email</dt><dd>${escapeHtml(customer.email)}</dd></div><div><dt>Location</dt><dd>${escapeHtml(customer.city+", "+customer.country)}</dd></div><div><dt>Registered</dt><dd>${customer.registration_date}</dd></div><div><dt>Segment</dt><dd>${humanize(customer.customer_segment)}</dd></div><div><dt>Total / completed orders</dt><dd>${total} / ${completed}</dd></div><div><dt>Lifetime / average completed</dt><dd>${eur(lifetime)} / ${eur(average)}</dd></div></dl>
      <p>${escapeHtml(activity)}</p><div class="table-wrap"><table class="data-table"><thead><tr><th>Order ID</th><th>Date</th><th>Status</th><th>Payment</th><th>Units</th><th>Historical value</th><th>Recognised revenue</th></tr></thead><tbody>${ov.map(row=>`<tr><td>${row[0]}</td><td>${row[1]}</td><td>${humanize(row[2])}</td><td>${humanize(row[3])}</td><td>${row[4]}</td><td>${eur(row[5])}</td><td>${eur(row[6])}</td></tr>`).join("")}</tbody></table></div>`;
    modal.hidden=false;document.getElementById("customer-modal-close").focus();
    const close=()=>{modal.hidden=true};
    document.getElementById("customer-modal-close").onclick=close;modal.onkeydown=e=>{if(e.key==="Escape")close()};
  }
}

function inventory() {
  const page=document.getElementById("inventory");
  if(!page) throw new Error("Inventory Management container is missing.");
  const categories=inventoryCategories();
  let filters={category:"all",activity:"all",stock:"all",min:"",max:"",search:""};
  const categoryOptions=["<option value='all'>All categories</option>",...categories.map(x=>`<option value="${x.category}">${x.category}</option>`)].join("");
  page.innerHTML=`<div class="section-heading"><div><p class="eyebrow">Inventory Operations</p><h2>Inventory Management</h2><p>Monitor current stock position, potential inventory value and catalogue economics.</p></div></div>
  <section class="period-filter" aria-label="Inventory filters"><div class="sales-filter-grid">
    <label>Category<select id="inventory-category">${categoryOptions}</select></label>
    <label>Activity<select id="inventory-activity"><option value="all">All</option><option value="1">Active</option><option value="0">Inactive</option></select></label>
    <label>Stock status<select id="inventory-stock"><option value="all">All</option><option value="out">Out of stock</option><option value="low">Low stock</option><option value="in_stock">In stock</option></select></label>
    <label>Minimum selling price (€)<input id="inventory-min" type="number" min="0" step="0.01"></label>
    <label>Maximum selling price (€)<input id="inventory-max" type="number" min="0" step="0.01"></label>
    <label>Product search<input id="inventory-search" type="search" placeholder="Product name"></label>
  </div><div class="filter-actions"><button id="inventory-apply" class="primary-button">Apply filters</button><button id="inventory-reset" class="secondary-button">Reset</button><strong>Low stock: 1–19 units</strong></div></section>
  <div id="inventory-kpis" class="kpi-grid sales-kpis"></div>
  <div class="sales-charts">
    ${panel("Stock quantity by category",'<div class="chart-wrap chart-medium"><canvas id="inventory-stock-category-chart"></canvas></div>',"executive-panel")}
    ${panel("Inventory valuation by category",'<div class="chart-wrap chart-medium"><canvas id="inventory-value-category-chart"></canvas></div>',"executive-panel")}
    ${panel("Selling price versus cost price",'<div class="chart-wrap chart-medium"><canvas id="inventory-price-chart"></canvas></div>',"executive-panel")}
    ${panel("Product gross margin percentage",'<div class="chart-wrap chart-medium"><canvas id="inventory-margin-chart"></canvas></div>',"executive-panel")}
    ${panel("Stock status distribution",'<div class="chart-wrap chart-medium"><canvas id="inventory-status-chart"></canvas></div><div id="inventory-status-legend" class="distribution-legend"></div>',"executive-panel")}
  </div>
  <div class="inventory-layout">${panel("Inventory alerts",'<div id="inventory-alerts"></div>',"executive-panel")} ${panel("Product catalogue",'<div class="table-toolbar"><span id="inventory-row-count"></span><label>Rows<select id="inventory-page-size"><option>10</option><option selected>25</option><option>50</option></select></label><button id="inventory-export" class="secondary-button">Export CSV</button></div><div id="inventory-table-wrap" class="table-wrap"></div><div id="inventory-pager" class="pager"></div>',"executive-panel")}</div>
  <div id="inventory-modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="inventory-modal-title" hidden><div class="modal-card"><button id="inventory-modal-close" class="modal-close" aria-label="Close product details">×</button><div id="inventory-modal-content"></div></div></div>`;

  let inventoryRows=[],inventorySort={key:"product_name",dir:1},inventoryPage=0;
  const readFilters=()=>{filters={category:document.getElementById("inventory-category").value,activity:document.getElementById("inventory-activity").value,stock:document.getElementById("inventory-stock").value,min:document.getElementById("inventory-min").value,max:document.getElementById("inventory-max").value,search:document.getElementById("inventory-search").value}};
  document.getElementById("inventory-apply").onclick=()=>{readFilters();if(filters.min!==""&&filters.max!==""&&Number(filters.min)>Number(filters.max)){toast("Minimum price must not exceed maximum price");return}renderInventory()};
  document.getElementById("inventory-reset").onclick=()=>{["inventory-category","inventory-activity","inventory-stock"].forEach(id=>document.getElementById(id).value="all");["inventory-min","inventory-max","inventory-search"].forEach(id=>document.getElementById(id).value="");filters={category:"all",activity:"all",stock:"all",min:"",max:"",search:""};renderInventory()};
  document.getElementById("inventory-search").oninput=()=>{inventoryPage=0;renderInventoryTable()};
  document.getElementById("inventory-page-size").onchange=()=>{inventoryPage=0;renderInventoryTable()};
  document.getElementById("inventory-export").onclick=exportInventory;
  renderInventory();

  function renderInventory(){
    readFilters();inventoryRows=inventoryProducts(filters);const m=inventoryMetrics(inventoryRows);
    document.getElementById("inventory-kpis").innerHTML=
      kpiCard("Total products",number(m.total),"Filtered catalogue","products","blue")+kpiCard("Active products",number(m.active),"is_active = 1","completion","cyan")+
      kpiCard("Inactive products",number(m.inactive),"is_active = 0","completion","violet")+kpiCard("Total stock units",number(m.stock_units),"Across filtered products","inventory","blue")+
      kpiCard("Out of stock",number(m.out),"Quantity equals 0","orders","violet")+kpiCard("Low stock",number(m.low),"Quantity 1–19","orders","cyan")+
      kpiCard("Retail inventory value",eur(m.retail_cents),"Current selling prices","revenue","cyan")+kpiCard("Cost inventory value",eur(m.cost_cents),"Current cost prices","average","violet");
    renderInventoryCharts(inventoryRows);renderInventoryAlerts(inventoryRows);inventoryPage=0;renderInventoryTable();
  }

  function renderInventoryCharts(rowsData){
    const data=inventoryCharts(rowsData);
    renderChart("inventory-stock-category-chart","bar",data.categories,data.stock,{label:"Units",legend:false,emptyMessage:"No stock quantity data."});
    const priceCanvas=document.getElementById("inventory-value-category-chart");
    if(priceCanvas && data.categories.length){
      Chart.getChart(priceCanvas)?.destroy();
      new Chart(priceCanvas,{type:"bar",data:{labels:data.categories,datasets:[
        {label:"Retail",data:data.retail.map(v=>v/100),backgroundColor:"#55e6e2"},
        {label:"Cost",data:data.cost.map(v=>v/100),backgroundColor:"#a78bfa"}
      ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:"#bbc9e7"}},tooltip:{callbacks:{label:ctx=>` ${new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"}).format(ctx.parsed.y)}`}}},scales:{x:{ticks:{color:"#bbc9e7"}},y:{beginAtZero:true,ticks:{color:"#bbc9e7",callback:v=>`€${Number(v).toLocaleString("en-IE")}`}}}}});
    }
    renderChart("inventory-price-chart","bar",data.prices.map(p=>p.name),data.prices.map(p=>p.selling/100),{label:"Selling price",legend:false,emptyMessage:"No price data."});
    const priceChart=Chart.getChart(document.getElementById("inventory-price-chart"));
    if(priceChart){priceChart.data.datasets.push({label:"Cost price",data:data.prices.map(p=>p.cost/100),backgroundColor:"#a78bfa"});priceChart.update()}
    renderChart("inventory-margin-chart","bar",data.prices.map(p=>p.name),data.prices.map(p=>p.margin===null?0:p.margin),{label:"Gross margin %",legend:false,yCallback:v=>`${Number(v).toFixed(1)}%`,emptyMessage:"No margin data."});
    const statusColors={in_stock:"#55e6e2",low:"#e6ad50",out:"#ef6b73"};
    renderChart("inventory-status-chart","doughnut",data.statuses.map(x=>humanize(x.dimension)),data.statuses.map(x=>x.count),{colors:data.statuses.map(x=>statusColors[x.dimension]),emptyMessage:"No stock statuses."});
    const total=data.statuses.reduce((sum,x)=>sum+Number(x.count),0),legend=document.getElementById("inventory-status-legend");
    if(legend)legend.innerHTML=data.statuses.map(x=>`<div><i style="background:${statusColors[x.dimension]}"></i><span>${humanize(x.dimension)}</span><strong>${x.count} · ${total?((x.count/total)*100).toFixed(1):"0.0"}%</strong></div>`).join("");
  }

  function renderInventoryAlerts(products){
    const alerts=[...products.filter(p=>p.stock_status==="out"),...products.filter(p=>p.stock_status==="low")].sort((a,b)=>a.stock_quantity-b.stock_quantity);
    document.getElementById("inventory-alerts").innerHTML=alerts.length?alerts.map(p=>`<button class="inventory-alert ${p.stock_status}" data-product="${p.product_id}"><span>${escapeHtml(p.product_name)}</span><strong>${p.stock_quantity} units</strong><small>${p.is_active?"Active":"Inactive"}</small></button>`).join(""):"<p class='metric-note'>No out-of-stock or low-stock products match the filters.</p>";
    document.querySelectorAll("#inventory-alerts [data-product]").forEach(button=>button.onclick=()=>openProduct(button.dataset.product));
  }

  function renderInventoryTable(){
    const term=document.getElementById("inventory-search").value.toLowerCase();
    let filtered=inventoryRows.filter(p=>Object.values(p).join(" ").toLowerCase().includes(term));
    filtered=[...filtered].sort((a,b)=>{const av=a[inventorySort.key],bv=b[inventorySort.key];if(typeof av==="number"&&typeof bv==="number")return(av-bv)*inventorySort.dir;return String(av).localeCompare(String(bv),undefined,{numeric:true})*inventorySort.dir});
    const size=Number(document.getElementById("inventory-page-size").value),pages=Math.max(1,Math.ceil(filtered.length/size));inventoryPage=Math.min(inventoryPage,pages-1);
    document.getElementById("inventory-row-count").textContent=`${filtered.length} filtered products · page ${inventoryPage+1} of ${pages}`;
    const columns=[["product_id","Product ID"],["product_name","Product"],["category","Category"],["stock_quantity","Stock"],["stock_status","Stock status"],["is_active","Activity"],["unit_price_cents","Selling price"],["cost_price_cents","Cost price"],["gross_profit_cents","Gross profit/unit"],["gross_margin_pct","Gross margin"],["retail_cents","Retail valuation"],["cost_cents","Cost valuation"]];
    let html="<table class='data-table'><thead><tr>"+columns.map(([key,label])=>`<th tabindex='0' role='button' data-sort='${key}'>${label}</th>`).join("")+"</tr></thead><tbody>";
    filtered.slice(inventoryPage*size,(inventoryPage+1)*size).forEach(p=>{html+=`<tr class='clickable-row' data-product='${p.product_id}'><td>${p.product_id}</td><td>${escapeHtml(p.product_name)}</td><td>${escapeHtml(p.category)}</td><td>${p.stock_quantity}</td><td><span class='stock-badge ${p.stock_status}'>${humanize(p.stock_status)}</span></td><td>${p.is_active?"Active":"Inactive"}</td><td>${eur(p.unit_price_cents)}</td><td>${eur(p.cost_price_cents)}</td><td>${eur(p.gross_profit_cents)}</td><td>${p.gross_margin_pct===null?"N/A":p.gross_margin_pct.toFixed(1)+"%"}</td><td>${eur(p.retail_cents)}</td><td>${eur(p.cost_cents)}</td></tr>`});html+="</tbody></table>";
    document.getElementById("inventory-table-wrap").innerHTML=html;
    document.querySelectorAll("#inventory-table-wrap th[data-sort]").forEach(th=>{th.onclick=()=>{if(inventorySort.key===th.dataset.sort)inventorySort.dir*=-1;else inventorySort={key:th.dataset.sort,dir:1};renderInventoryTable()};th.onkeydown=e=>{if(e.key==="Enter")th.click()}});
    document.querySelectorAll("#inventory-table-wrap tr[data-product]").forEach(tr=>{tr.onclick=()=>openProduct(tr.dataset.product);tr.tabIndex=0;tr.onkeydown=e=>{if(e.key==="Enter")openProduct(tr.dataset.product)}});
    document.getElementById("inventory-pager").innerHTML=`<button ${inventoryPage===0?"disabled":""} id="inventory-prev">Previous</button><span>${inventoryPage+1}/${pages}</span><button ${inventoryPage>=pages-1?"disabled":""} id="inventory-next">Next</button>`;
    document.getElementById("inventory-prev").onclick=()=>{inventoryPage--;renderInventoryTable()};document.getElementById("inventory-next").onclick=()=>{inventoryPage++;renderInventoryTable()};
  }

  function exportInventory(){
    downloadCsv([["Product ID","Product","Category","Stock","Stock status","Activity","Selling price","Cost price","Gross profit/unit","Gross margin","Retail valuation","Cost valuation"],...inventoryRows.map(p=>[p.product_id,p.product_name,p.category,p.stock_quantity,p.stock_status,p.is_active?"Active":"Inactive",(p.unit_price_cents/100).toFixed(2),(p.cost_price_cents/100).toFixed(2),(p.gross_profit_cents/100).toFixed(2),p.gross_margin_pct===null?"N/A":p.gross_margin_pct.toFixed(1)+"%",(p.retail_cents/100).toFixed(2),(p.cost_cents/100).toFixed(2)])],"nexora-inventory.csv");
  }

  function openProduct(productId){
    const p=inventoryRows.find(x=>Number(x.product_id)==Number(productId))||inventoryProducts({}).find(x=>Number(x.product_id)==Number(productId));
    if(!p)return;
    const sales=getDatabase().exec(`SELECT COALESCE(SUM(CASE WHEN o.status='completed' THEN oi.quantity ELSE 0 END),0),
      COALESCE(SUM(CASE WHEN o.status='completed' THEN ((oi.unit_price_cents*oi.quantity*(10000-oi.discount_basis_points))+5000)/10000 ELSE 0 END),0),
      COUNT(DISTINCT CASE WHEN o.status='completed' THEN o.order_id END)
      FROM orders o JOIN order_items oi ON oi.order_id=o.order_id WHERE oi.product_id=?`,[Number(productId)]);
    const [units,revenue,orders]=sales[0]?.values[0]||[0,0,0];
    const modal=document.getElementById("inventory-modal"),content=document.getElementById("inventory-modal-content");
    content.innerHTML=`<p class="eyebrow">Product ${p.product_id}</p><h2 id="inventory-modal-title">${escapeHtml(p.product_name)}</h2><p>${escapeHtml(p.description)}</p>
      <dl class="order-summary"><div><dt>Category</dt><dd>${escapeHtml(p.category)}</dd></div><div><dt>Activity</dt><dd>${p.is_active?"Active":"Inactive"}</dd></div><div><dt>Stock</dt><dd>${p.stock_quantity} · ${humanize(p.stock_status)}</dd></div><div><dt>Selling / cost</dt><dd>${eur(p.unit_price_cents)} / ${eur(p.cost_price_cents)}</dd></div><div><dt>Gross profit/unit</dt><dd>${eur(p.gross_profit_cents)}</dd></div><div><dt>Gross margin</dt><dd>${p.gross_margin_pct===null?"N/A":p.gross_margin_pct.toFixed(1)+"%"}</dd></div><div><dt>Retail / cost valuation</dt><dd>${eur(p.retail_cents)} / ${eur(p.cost_cents)}</dd></div><div><dt>Completed units / revenue</dt><dd>${units} / ${eur(revenue)}</dd></div></dl>
      <p class="metric-note">Historical recognised revenue uses completed orders and historical order-item prices/discounts. It is not historical profit.</p>`;
    modal.hidden=false;document.getElementById("inventory-modal-close").focus();
    const close=()=>modal.hidden=true;document.getElementById("inventory-modal-close").onclick=close;modal.onkeydown=e=>{if(e.key==="Escape")close()};
  }
}

function workforce() {
  const page=document.getElementById("workforce");
  if(!page) throw new Error("Workforce Analytics container is missing.");
  const options=workforceFilterOptions();
  let filters={department:"all",status:"all",location:"all",min:"",max:"",start:"",end:"",search:""};
  const opt=(values,key)=>["<option value='all'>All</option>",...values.map(x=>`<option value="${x[key]}">${escapeHtml(humanize(String(x[key])))}</option>`)].join("");
  page.innerHTML=`<div class="section-heading"><div><p class="eyebrow">People Operations</p><h2>Workforce Analytics</h2><p>Analyse employee records, annual compensation and department workforce structure.</p></div></div>
  <section class="period-filter" aria-label="Workforce filters"><div class="sales-filter-grid">
    <label>Department<select id="workforce-department">${["<option value='all'>All</option>",...options.departments.map(d=>`<option value="${d.department_id}">${escapeHtml(d.department_name)}</option>`)].join("")}</select></label>
    <label>Status<select id="workforce-status">${opt(options.statuses,"employment_status")}</select></label>
    <label>Location<select id="workforce-location">${opt(options.locations,"location")}</select></label>
    <label>Minimum annual salary (€)<input id="workforce-min" type="number" min="0" step="1000"></label>
    <label>Maximum annual salary (€)<input id="workforce-max" type="number" min="0" step="1000"></label>
    <label>Hire start<input id="workforce-hire-start" type="date"></label><label>Hire end<input id="workforce-hire-end" type="date"></label>
    <label>Employee search<input id="workforce-search" type="search" placeholder="Name or job title"></label>
  </div><div class="filter-actions"><button id="workforce-apply" class="primary-button">Apply filters</button><button id="workforce-reset" class="secondary-button">Reset</button></div></section>
  <div id="workforce-kpis" class="kpi-grid sales-kpis"></div>
  <div class="sales-charts">
    ${panel("Employees by department",'<div class="chart-wrap chart-medium"><canvas id="workforce-department-chart"></canvas></div>',"executive-panel")}
    ${panel("Employment status distribution",'<div class="chart-wrap chart-medium"><canvas id="workforce-status-chart"></canvas></div><div id="workforce-status-legend" class="distribution-legend"></div>',"executive-panel")}
    ${panel("Average annual salary by department",'<div class="chart-wrap chart-medium"><canvas id="workforce-average-chart"></canvas></div>',"executive-panel")}
    ${panel("Annual budget versus annual payroll",'<div class="chart-wrap chart-medium"><canvas id="workforce-budget-chart"></canvas></div>',"executive-panel")}
    ${panel("Annual salary distribution",'<div class="chart-wrap chart-medium"><canvas id="workforce-salary-chart"></canvas></div>',"executive-panel")}
    ${panel("Employee hiring trends",'<div class="chart-wrap chart-medium"><canvas id="workforce-hiring-chart"></canvas></div>',"executive-panel")}
  </div>
  ${panel("Department summary",'<div id="workforce-department-summary-tools" class="table-toolbar"><input id="department-search" type="search" placeholder="Search departments"><button id="department-export" class="secondary-button">Export CSV</button></div><div id="workforce-department-table" class="table-wrap"></div>',"executive-panel")}
  ${panel("Employee directory",'<div class="table-toolbar"><span id="workforce-row-count"></span><label>Rows<select id="workforce-page-size"><option>10</option><option selected>25</option><option>50</option></select></label><button id="employee-export" class="secondary-button">Export CSV</button></div><div id="workforce-table-wrap" class="table-wrap"></div><div id="workforce-pager" class="pager"></div>',"executive-panel")}
  <div id="workforce-modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="workforce-modal-title" hidden><div class="modal-card"><button id="workforce-modal-close" class="modal-close" aria-label="Close workforce details">×</button><div id="workforce-modal-content"></div></div></div>`;

  let employees=[],employeeRows=[],employeeSort={key:"last_name",dir:1},employeePage=0;
  const readFilters=()=>{filters={department:document.getElementById("workforce-department").value,status:document.getElementById("workforce-status").value,location:document.getElementById("workforce-location").value,min:document.getElementById("workforce-min").value,max:document.getElementById("workforce-max").value,start:document.getElementById("workforce-hire-start").value,end:document.getElementById("workforce-hire-end").value,search:document.getElementById("workforce-search").value}};
  document.getElementById("workforce-apply").onclick=()=>{readFilters();if(filters.min!==""&&filters.max!==""&&Number(filters.min)>Number(filters.max)){toast("Minimum salary must not exceed maximum salary");return}if(filters.start&&filters.end&&filters.start>filters.end){toast("Hire start must be on or before hire end");return}renderWorkforce()};
  document.getElementById("workforce-reset").onclick=()=>{["workforce-department","workforce-status","workforce-location"].forEach(id=>document.getElementById(id).value="all");["workforce-min","workforce-max","workforce-hire-start","workforce-hire-end","workforce-search"].forEach(id=>document.getElementById(id).value="");filters={department:"all",status:"all",location:"all",min:"",max:"",start:"",end:"",search:""};renderWorkforce()};
  document.getElementById("workforce-search").oninput=()=>{employeePage=0};
  document.getElementById("workforce-page-size").onchange=()=>{employeePage=0;renderEmployeeTable()};
  document.getElementById("employee-export").onclick=exportEmployees;
  document.getElementById("department-export").onclick=exportDepartments;
  document.getElementById("department-search").oninput=renderDepartmentTable;
  renderWorkforce();

  function renderWorkforce(){
    readFilters();employees=workforceEmployees(filters);const m=workforceMetrics(employees);
    document.getElementById("workforce-kpis").innerHTML=
      kpiCard("Total employees",number(m.total),"Filtered employee records","workforce","blue")+kpiCard("Active employees",number(m.active),"employment_status = active","completion","cyan")+
      kpiCard("Other statuses",number(m.other),"On leave or terminated","workforce","violet")+kpiCard("Departments",number(m.departments),"Dataset departments","products","blue")+
      kpiCard("Average annual salary",eur(m.average),"Filtered recorded salaries","average","violet")+kpiCard("Total recorded salaries",eur(m.recorded),"Annual salary cents","revenue","cyan")+
      kpiCard("Annual department budgets",eur(m.budgets),"One budget per department","inventory","blue")+kpiCard("Active payroll / budget",`${m.budgetRatio.toFixed(1)}%`,"Estimated active annual payroll","completion","violet");
    renderWorkforceCharts();renderDepartmentTable();employeeRows=employees;employeePage=0;renderEmployeeTable();
  }

  function renderWorkforceCharts(){
    const data=workforceCharts(employees), euro=value=>`€${Number(value).toLocaleString("en-IE")}`;
    renderChart("workforce-department-chart","bar",data.departments.map(x=>x.department),data.departments.map(x=>x.count),{label:"Employees",legend:false,emptyMessage:"No employee department data."});
    const colors={active:"#55e6e2",on_leave:"#e6ad50",terminated:"#ef6b73"};
    renderChart("workforce-status-chart","doughnut",data.statuses.map(x=>humanize(x.dimension)),data.statuses.map(x=>x.count),{colors:data.statuses.map(x=>colors[x.dimension]||"#a78bfa"),emptyMessage:"No employment status data."});
    const total=data.statuses.reduce((sum,x)=>sum+Number(x.count),0),legend=document.getElementById("workforce-status-legend");
    if(legend)legend.innerHTML=data.statuses.map(x=>`<div><i style="background:${colors[x.dimension]||"#a78bfa"}"></i><span>${humanize(x.dimension)}</span><strong>${x.count} · ${total?((x.count/total)*100).toFixed(1):"0.0"}%</strong></div>`).join("");
    renderChart("workforce-average-chart","bar",data.averageSalaries.map(x=>x.department),data.averageSalaries.map(x=>x.cents/100),{label:"Average annual salary",yCallback:euro,legend:false,emptyMessage:"No salary data."});
    const departmentNames=data.departments.map(x=>x.department);
    const budgets=departmentNames.map(name=>rows(`SELECT annual_budget_cents FROM departments WHERE department_name=?`,{":name":name})[0]?.annual_budget_cents||0);
    const payroll=departmentNames.map(name=>employees.filter(e=>e.department_name===name).reduce((sum,e)=>sum+Number(e.salary_cents),0));
    const canvas=document.getElementById("workforce-budget-chart");
    Chart.getChart(canvas)?.destroy();
    if(departmentNames.length)new Chart(canvas,{type:"bar",data:{labels:departmentNames,datasets:[
      {label:"Annual department budget",data:budgets.map(v=>v/100),backgroundColor:"#55e6e2",borderColor:"#55e6e2",borderWidth:1},
      {label:"Recorded annual salaries",data:payroll.map(v=>v/100),backgroundColor:"#a78bfa",borderColor:"#a78bfa",borderWidth:1}
    ]},options:{indexAxis:"y",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{color:"#bbc9e7"}},tooltip:{callbacks:{label:ctx=>` ${ctx.dataset.label}: ${eur(ctx.parsed.x*100)}`}}},scales:{x:{beginAtZero:true,ticks:{color:"#bbc9e7",callback:euro}},y:{ticks:{color:"#bbc9e7",autoSkip:false}}}}});
    renderChart("workforce-salary-chart","bar",data.salaryBins.map(x=>x.label),data.salaryBins.map(x=>x.count),{label:"Employees",legend:false,emptyMessage:"No salary distribution data."});
    renderChart("workforce-hiring-chart","line",data.hires.map(x=>x.month),data.hires.map(x=>x.count),{label:"Hires",area:true,legend:false,emptyMessage:"No hiring activity."});
  }

  function departmentRows(){
    const term=(document.getElementById("department-search")?.value||"").toLowerCase();
    return rows(`SELECT d.department_id,d.department_name,d.location,d.annual_budget_cents,
      COUNT(e.employee_id) employee_count,
      SUM(CASE WHEN e.employment_status='active' THEN 1 ELSE 0 END) active_count,
      COALESCE(AVG(e.salary_cents),0) average_cents,
      COALESCE(SUM(e.salary_cents),0) recorded_cents
      FROM departments d LEFT JOIN employees e ON e.department_id=d.department_id
      GROUP BY d.department_id,d.department_name,d.location,d.annual_budget_cents
      HAVING lower(d.department_name||' '||d.location) LIKE '%'||:term||'%' ORDER BY d.department_name`,{":term":term});
  }
  function renderDepartmentTable(){
    const data=departmentRows();
    document.getElementById("workforce-department-table").innerHTML="<table class='data-table'><thead><tr><th>Department</th><th>Location</th><th>Employees</th><th>Active</th><th>Average annual salary</th><th>Recorded salaries</th><th>Annual budget</th><th>Monthly budget</th><th>Payroll/budget</th></tr></thead><tbody>"+data.map(d=>`<tr class='clickable-row' data-department='${d.department_id}'><td>${escapeHtml(d.department_name)}</td><td>${escapeHtml(d.location)}</td><td>${d.employee_count}</td><td>${d.active_count||0}</td><td>${eur(d.average_cents)}</td><td>${eur(d.recorded_cents)}</td><td>${eur(d.annual_budget_cents)}</td><td>${eur(d.annual_budget_cents/12)}</td><td>${d.annual_budget_cents?((d.recorded_cents/d.annual_budget_cents)*100).toFixed(1)+"%":"N/A"}</td></tr>`).join("")+"</tbody></table>";
    document.querySelectorAll("#workforce-department-table [data-department]").forEach(row=>{row.onclick=()=>openDepartment(row.dataset.department);row.tabIndex=0;row.onkeydown=e=>{if(e.key==="Enter")openDepartment(row.dataset.department)}});
  }

  function renderEmployeeTable(){
    const term=document.getElementById("workforce-search").value.toLowerCase();
    let filtered=employeeRows.filter(e=>Object.values(e).join(" ").toLowerCase().includes(term));
    filtered=[...filtered].sort((a,b)=>{const av=a[employeeSort.key],bv=b[employeeSort.key];if(typeof av==="number"&&typeof bv==="number")return(av-bv)*employeeSort.dir;return String(av).localeCompare(String(bv),undefined,{numeric:true})*employeeSort.dir});
    const size=Number(document.getElementById("workforce-page-size").value),pages=Math.max(1,Math.ceil(filtered.length/size));employeePage=Math.min(employeePage,pages-1);
    document.getElementById("workforce-row-count").textContent=`${filtered.length} filtered employees · page ${employeePage+1} of ${pages}`;
    const columns=[["employee_id","Employee ID"],["first_name","Name"],["department_name","Department"],["location","Location"],["job_title","Job title"],["employment_status","Status"],["hire_date","Hire date"],["salary_cents","Annual salary"],["monthly_cents","Monthly equivalent"]];
    let html="<table class='data-table'><thead><tr>"+columns.map(([key,label])=>`<th tabindex='0' role='button' data-sort='${key}'>${label}</th>`).join("")+"</tr></thead><tbody>";
    filtered.slice(employeePage*size,(employeePage+1)*size).forEach(e=>{html+=`<tr class='clickable-row' data-employee='${e.employee_id}'><td>${e.employee_id}</td><td>${escapeHtml(e.first_name+" "+e.last_name)}</td><td>${escapeHtml(e.department_name)}</td><td>${escapeHtml(e.location)}</td><td>${escapeHtml(e.job_title)}</td><td><span class="employment-badge ${e.employment_status}">${humanize(e.employment_status)}</span></td><td>${e.hire_date}</td><td>${eur(e.salary_cents)}</td><td>${eur(e.monthly_cents)}</td></tr>`});html+="</tbody></table>";
    document.getElementById("workforce-table-wrap").innerHTML=html;
    document.querySelectorAll("#workforce-table-wrap th[data-sort]").forEach(th=>{th.onclick=()=>{if(employeeSort.key===th.dataset.sort)employeeSort.dir*=-1;else employeeSort={key:th.dataset.sort,dir:1};renderEmployeeTable()};th.onkeydown=e=>{if(e.key==="Enter")th.click()}});
    document.querySelectorAll("#workforce-table-wrap [data-employee]").forEach(row=>{row.onclick=()=>openEmployee(row.dataset.employee);row.tabIndex=0;row.onkeydown=e=>{if(e.key==="Enter")openEmployee(row.dataset.employee)}});
    document.getElementById("workforce-pager").innerHTML=`<button ${employeePage===0?"disabled":""} id="workforce-prev">Previous</button><span>${employeePage+1}/${pages}</span><button ${employeePage>=pages-1?"disabled":""} id="workforce-next">Next</button>`;
    document.getElementById("workforce-prev").onclick=()=>{employeePage--;renderEmployeeTable()};document.getElementById("workforce-next").onclick=()=>{employeePage++;renderEmployeeTable()};
  }

  function exportEmployees(){downloadCsv([["Employee ID","Name","Department","Location","Job title","Status","Hire date","Annual salary","Monthly equivalent"],...employeeRows.map(e=>[e.employee_id,e.first_name+" "+e.last_name,e.department_name,e.location,e.job_title,e.employment_status,e.hire_date,(e.salary_cents/100).toFixed(2),(e.monthly_cents/100).toFixed(2)])],"nexora-employees.csv")}
  function exportDepartments(){downloadCsv([["Department","Location","Employees","Active","Average annual salary","Recorded salaries","Annual budget","Monthly budget"],...departmentRows().map(d=>[d.department_name,d.location,d.employee_count,d.active_count,d.average_cents/100,d.recorded_cents/100,d.annual_budget_cents/100,d.annual_budget_cents/1200])],"nexora-departments.csv")}

  function openEmployee(employeeId){
    const employee=employees.find(e=>Number(e.employee_id)==Number(employeeId))||workforceEmployees({}).find(e=>Number(e.employee_id)==Number(employeeId));if(!employee)return;
    const departmentAverage=single(`SELECT AVG(salary_cents) cents FROM employees WHERE department_id=?`,[employee.department_id]).cents;
    const modal=document.getElementById("workforce-modal"),content=document.getElementById("workforce-modal-content");
    content.innerHTML=`<p class="eyebrow">Employee ${employee.employee_id}</p><h2 id="workforce-modal-title">${escapeHtml(employee.first_name+" "+employee.last_name)}</h2>
      <dl class="order-summary"><div><dt>Department</dt><dd>${escapeHtml(employee.department_name)}</dd></div><div><dt>Location</dt><dd>${escapeHtml(employee.location)}</dd></div><div><dt>Job title</dt><dd>${escapeHtml(employee.job_title)}</dd></div><div><dt>Status</dt><dd>${humanize(employee.employment_status)}</dd></div><div><dt>Hire date</dt><dd>${employee.hire_date}</dd></div><div><dt>Annual / monthly equivalent</dt><dd>${eur(employee.salary_cents)} / ${eur(employee.monthly_cents)}</dd></div><div><dt>Department average</dt><dd>${eur(departmentAverage)}</dd></div><div><dt>Difference</dt><dd>${eur(employee.salary_cents-departmentAverage)}</dd></div></dl>`;
    modal.hidden=false;document.getElementById("workforce-modal-close").focus();const close=()=>modal.hidden=true;document.getElementById("workforce-modal-close").onclick=close;modal.onkeydown=e=>{if(e.key==="Escape")close()};
  }

  function openDepartment(departmentId){
    const department=rows(`SELECT * FROM departments WHERE department_id=?`,{":department_id":departmentId})[0];if(!department)return;
    const deptEmployees=rows(`SELECT employee_id,first_name,last_name,employment_status,salary_cents FROM employees WHERE department_id=? ORDER BY last_name,first_name`,{":department_id":departmentId});
    const payroll=deptEmployees.reduce((sum,e)=>sum+Number(e.salary_cents),0),average=deptEmployees.length?payroll/deptEmployees.length:0;
    const modal=document.getElementById("workforce-modal"),content=document.getElementById("workforce-modal-content");
    content.innerHTML=`<p class="eyebrow">Department ${department.department_id}</p><h2 id="workforce-modal-title">${escapeHtml(department.department_name)}</h2>
      <dl class="order-summary"><div><dt>Location</dt><dd>${escapeHtml(department.location)}</dd></div><div><dt>Employees</dt><dd>${deptEmployees.length}</dd></div><div><dt>Average annual salary</dt><dd>${eur(average)}</dd></div><div><dt>Recorded salaries</dt><dd>${eur(payroll)}</dd></div><div><dt>Annual budget</dt><dd>${eur(department.annual_budget_cents)}</dd></div><div><dt>Monthly budget</dt><dd>${eur(department.annual_budget_cents/12)}</dd></div></dl>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Employee</th><th>Status</th><th>Annual salary</th></tr></thead><tbody>${deptEmployees.map(e=>`<tr><td>${escapeHtml(e.first_name+" "+e.last_name)}</td><td>${humanize(e.employment_status)}</td><td>${eur(e.salary_cents)}</td></tr>`).join("")}</tbody></table></div>`;
    modal.hidden=false;document.getElementById("workforce-modal-close").focus();const close=()=>modal.hidden=true;document.getElementById("workforce-modal-close").onclick=close;modal.onkeydown=e=>{if(e.key==="Escape")close()};
  }
}

async function explorer() {
  const page=document.getElementById("explorer");
  if(!page) throw new Error("Database Explorer container is missing.");
  const db=getDatabase();
  const safeIdentifier=/^[A-Za-z_][A-Za-z0-9_]*$/;
  const schemaRows=db.exec("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")[0]?.values||[];
  const tables=schemaRows.map(row=>row[0]).filter(name=>safeIdentifier.test(name));
  if(!tables.length){page.innerHTML='<div class="page-error" role="alert"><h2>No application tables discovered</h2></div>';return;}

  const tableMetadata=Object.fromEntries(tables.map(table=>{
    const info=db.exec(`PRAGMA table_info("${table}")`)[0];
    const columns=info?info.values.map(row=>({cid:row[0],name:row[1],type:row[2],notnull:row[3],defaultValue:row[4],pk:row[5]})):[];
    const count=db.exec(`SELECT COUNT(*) FROM "${table}"`)[0]?.values[0]?.[0]||0;
    const foreignKeys=db.exec(`PRAGMA foreign_key_list("${table}")`)[0]?.values||[];
    const indexes=db.exec(`PRAGMA index_list("${table}")`)[0]?.values||[];
    return [table,{columns,count,foreignKeys,indexes}];
  }));
  const foreignKeyCount=tables.reduce((sum,t)=>sum+tableMetadata[t].foreignKeys.length,0);
  const indexCount=new Set(tables.flatMap(t=>tableMetadata[t].indexes.map(index=>index[1]))).size;
  const integrity=db.exec("PRAGMA integrity_check")[0]?.values.map(row=>row[0]).join("; ")||"unknown";
  const fkViolations=db.exec("PRAGMA foreign_key_check").length;
  const sqliteVersion=db.exec("SELECT sqlite_version()")[0]?.values[0]?.[0]||"unknown";
  const pageCount=db.exec("PRAGMA page_count")[0]?.values[0]?.[0]||0;
  const pageSize=db.exec("PRAGMA page_size")[0]?.values[0]?.[0]||0;

  page.innerHTML=`<div class="section-heading"><div><p class="eyebrow">Schema Intelligence</p><h2>Database Explorer</h2><p>Inspect the local relational schema, metadata and records read-only.</p></div></div>
  <div class="explorer-health kpi-grid">
    ${kpiCard("SQLite engine",String(sqliteVersion),"Browser SQLite/WASM","database","cyan")}
    ${kpiCard("Application tables",String(tables.length),"sqlite_schema application tables","products","blue")}
    ${kpiCard("Total records",number(tables.reduce((s,t)=>s+tableMetadata[t].count,0)),"Across six application tables","orders","violet")}
    ${kpiCard("Foreign keys",String(foreignKeyCount),"Declared outgoing constraints","customers","cyan")}
    ${kpiCard("Indexes",String(indexCount),"Automatic + explicit","inventory","blue")}
    ${kpiCard("Integrity",integrity==="ok"?"OK":escapeHtml(integrity),"PRAGMA integrity_check","completion","violet")}
  </div>
  <div class="explorer-meta"><span>Foreign-key violations: <strong>${fkViolations}</strong></span><span>Page allocation: <strong>${number(pageCount*pageSize)} bytes</strong></span><span>Pages: ${number(pageCount)} × ${number(pageSize)} bytes</span></div>
  <div class="explorer-layout"><aside class="explorer-tables"><h3>Tables</h3><div id="explorer-table-nav">${tables.map(t=>`<button data-explorer-table="${t}" class="explorer-table-button"><strong>${escapeHtml(t)}</strong><small>${tableMetadata[t].count} rows · ${tableMetadata[t].columns.length} columns</small></button>`).join("")}</div></aside>
  <section class="explorer-main">${panel("Entity relationship diagram",'<div class="diagram-toolbar"><button id="diagram-zoom-out">−</button><button id="diagram-reset">Reset</button><button id="diagram-fit">Fit</button><button id="diagram-zoom-in">+</button></div><div id="explorer-diagram" class="er-diagram" tabindex="0" aria-label="Interactive entity relationship diagram"><svg id="er-svg" role="img" aria-label="Database relationships"></svg></div>',"executive-panel")}
    <div class="explorer-selected"><strong id="explorer-selected-name"></strong><button id="explorer-open-lab" class="secondary-button">Open in SQL Lab</button></div>
    <div class="explorer-tabs" role="tablist">${["Records","Schema","Relationships","Indexes","Constraints","SQL definition"].map((tab,i)=>`<button role="tab" data-explorer-tab="${tab}" class="${i===0?"active":""}">${tab}</button>`).join("")}</div><div id="explorer-tab-content"></div>
  </section></div>`;

  let selectedTable=tables[0], activeTab="Records", diagramScale=1;
  const relationshipPairs=[];
  tables.forEach(source=>tableMetadata[source].foreignKeys.forEach(fk=>relationshipPairs.push({source,target:fk[2],from:source==="order_items"?fk[3]:fk[3],to:fk[4]})));
  const positions={
    customers:{x:40,y:40},orders:{x:380,y:40},order_items:{x:720,y:40},
    products:{x:720,y:330},departments:{x:40,y:330},employees:{x:380,y:330}
  };

  function renderDiagram(){
    const svg=document.getElementById("er-svg"); if(!svg)return;
    svg.setAttribute("viewBox","0 0 1100 620");
    const connected=new Set();
    relationshipPairs.forEach(r=>{if(r.source===selectedTable||r.target===selectedTable){connected.add(r.source);connected.add(r.target)}});
    const lines=relationshipPairs.map(r=>{
      const a=positions[r.source]||positions.customers,b=positions[r.target]||positions.customers;
      return `<path d="M ${a.x+280} ${a.y+65} C ${a.x+330} ${a.y+65}, ${b.x-50} ${b.y+65}, ${b.x} ${b.y+65}" fill="none" stroke="#55e6e2" stroke-width="2" marker-end="url(#arrow)"/><text x="${(a.x+b.x)/2+140}" y="${(a.y+b.y)/2+58}" fill="#bbc9e7" font-size="10">1:N</text>`;
    }).join("");
    const nodes=tables.map(table=>{
      const p=positions[table]||{x:20,y:20},m=tableMetadata[table],selected=table===selectedTable,related=connected.has(table);
      const pk=m.columns.filter(c=>c.pk).map(c=>c.name).join(", ");
      return `<g class="er-node ${selected?"selected":""} ${related?"connected":""}" data-er-table="${table}" tabindex="0" role="button" aria-label="${table} table" transform="translate(${p.x} ${p.y})"><rect width="280" height="${Math.max(95,54+m.columns.length*18)}" rx="10" fill="#15223a" stroke="${selected?"#55e6e2":related?"#a78bfa":"#344160"}" stroke-width="${selected||related?2:1}"/><rect width="280" height="34" rx="10" fill="#19243d"/><text x="14" y="22" fill="#f1f5f9" font-weight="700">${escapeHtml(table)} · ${m.count}</text>${m.columns.slice(0,12).map((c,i)=>`<text x="14" y="${52+i*18}" fill="${c.pk?"#55e6e2":"#bbc9e7"}" font-size="11">${c.pk?"PK ":""}${escapeHtml(c.name)}${c.type?" · "+escapeHtml(c.type):""}</text>`).join("")}</g>`;
    }).join("");
    svg.innerHTML=`<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#55e6e2"/></marker></defs><g id="er-transform" transform="scale(${diagramScale})">${lines}${nodes}</g>`;
    svg.querySelectorAll("[data-er-table]").forEach(node=>{node.onclick=()=>selectTable(node.dataset.erTable);node.onkeydown=e=>{if(e.key==="Enter"||e.key===" ")selectTable(node.dataset.erTable)}});
  }

  function selectTable(table){
    if(!tableMetadata[table])return;
    selectedTable=table;
    document.querySelectorAll("[data-explorer-table]").forEach(button=>button.classList.toggle("selected",button.dataset.explorerTable===table));
    document.getElementById("explorer-selected-name").textContent=table;
    renderDiagram();renderExplorerTab();
  }

  function definition(table){return db.exec("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?",[table])[0]?.values[0]?.[0]||""}
  function renderExplorerTab(){
    const content=document.getElementById("explorer-tab-content"),meta=tableMetadata[selectedTable];
    if(activeTab==="Records"){
      const result=db.exec(`SELECT * FROM "${selectedTable}" LIMIT 500`),columns=result[0]?.columns||[],values=result[0]?.values||[];
      content.innerHTML=`<div class="table-toolbar"><input id="explorer-record-search" type="search" placeholder="Search records"><span id="explorer-record-count">${values.length} records shown</span><label>Rows<select id="explorer-page-size"><option>25</option><option>50</option><option>100</option></select></label><button id="explorer-csv" class="secondary-button">Export CSV</button></div><div id="explorer-record-table" class="table-wrap"></div>`;
      const source=values.map(row=>Object.fromEntries(columns.map((c,i)=>[c,row[i]])));let sort=null,dir=1,page=0,currentRows=[];
      const render=()=>{const term=document.getElementById("explorer-record-search").value.toLowerCase();let filtered=source.filter(row=>Object.values(row).join(" ").toLowerCase().includes(term));if(sort)filtered=[...filtered].sort((a,b)=>typeof a[sort]==="number"&&typeof b[sort]==="number"?(a[sort]-b[sort])*dir:String(a[sort]).localeCompare(String(b[sort]),undefined,{numeric:true})*dir);currentRows=filtered;const size=Number(document.getElementById("explorer-page-size").value),pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.min(page,pages-1);document.getElementById("explorer-record-count").textContent=`${filtered.length} filtered rows · page ${page+1} of ${pages}`;const table=document.createElement("table");table.className="data-table";table.innerHTML="<thead><tr>"+columns.map(c=>`<th tabindex='0' data-record-sort='${c}'>${escapeHtml(c)}</th>`).join("")+"</tr></thead><tbody>"+filtered.slice(page*size,(page+1)*size).map(row=>"<tr>"+columns.map(c=>`<td>${row[c]===null?"<em>NULL</em>":escapeHtml(String(row[c]))}</td>`).join("")+"</tr>").join("")+"</tbody>";document.getElementById("explorer-record-table").replaceChildren(table);table.querySelectorAll("[data-record-sort]").forEach(th=>th.onclick=()=>{if(sort===th.dataset.recordSort)dir*=-1;else{sort=th.dataset.recordSort;dir=1}render()})};document.getElementById("explorer-record-search").oninput=()=>{page=0;render()};document.getElementById("explorer-page-size").onchange=()=>{page=0;render()};document.getElementById("explorer-csv").onclick=()=>downloadCsv([columns,...currentRows.map(row=>columns.map(c=>row[c]))],selectedTable+".csv");render();
    } else if(activeTab==="Schema"){
      content.innerHTML="<div class='table-wrap'><table class='data-table'><thead><tr><th>Position</th><th>Column</th><th>Type</th><th>PK</th><th>FK</th><th>Not null</th><th>Default</th></tr></thead><tbody>"+meta.columns.map(c=>{const fk=meta.foreignKeys.some(f=>f[3]===c.name);return `<tr><td>${c.cid}</td><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.type||"")}</td><td>${c.pk?"Yes":"No"}</td><td>${fk?"Yes":"No"}</td><td>${c.notnull?"Yes":"No"}</td><td>${c.defaultValue===null?"":escapeHtml(String(c.defaultValue))}</td></tr>`}).join("")+"</tbody></table></div>";
    } else if(activeTab==="Relationships"){
      const outgoing=meta.foreignKeys.map(f=>({id:f[0],source:selectedTable,column:f[3],target:f[2],targetColumn:f[4],onUpdate:f[5],onDelete:f[6]}));
      const incoming=[];tables.forEach(t=>tableMetadata[t].foreignKeys.forEach(f=>{if(f[2]===selectedTable)incoming.push({source:t,column:f[3],target:selectedTable,targetColumn:f[4],onUpdate:f[5],onDelete:f[6]})}));
      content.innerHTML="<h3>Outgoing</h3>"+relationshipTable(outgoing,true)+"<h3>Incoming</h3>"+relationshipTable(incoming,false);
    } else if(activeTab==="Indexes"){
      content.innerHTML="<div class='table-wrap'><table class='data-table'><thead><tr><th>Name</th><th>Columns</th><th>Unique</th><th>Origin</th><th>Partial</th></tr></thead><tbody>"+meta.indexes.map(index=>{
        const info=db.exec(`PRAGMA index_info("${index[1]}")`)[0]?.values||[];return `<tr><td>${escapeHtml(index[1])}</td><td>${escapeHtml(info.map(v=>v[2]).join(", "))}</td><td>${index[2]?"Yes":"No"}</td><td>${escapeHtml(String(index[3]||""))}</td><td>${index[4]?"Yes":"No"}</td></tr>`;
      }).join("")+"</tbody></table></div>";
    } else if(activeTab==="Constraints"){
      content.innerHTML=`<div class="metadata-block"><h3>Authoritative CREATE TABLE definition</h3><pre><code>${escapeHtml(definition(selectedTable))}</code></pre><p class="metric-note">SQLite metadata is incomplete for some CHECK and UNIQUE constraints; the authoritative definition is shown above.</p></div>`;
    } else {
      const sql=definition(selectedTable), indexes=meta.indexes.map(i=>db.exec("SELECT sql FROM sqlite_schema WHERE type='index' AND name=?",[i[1]])[0]?.values[0]?.[0]).filter(Boolean).join("\n\n");
      content.innerHTML=`<div class="metadata-block"><button id="copy-explorer-sql" class="secondary-button">Copy SQL</button><pre><code>${escapeHtml(sql+(indexes?"\n\n"+indexes:""))}</code></pre></div>`;
      document.getElementById("copy-explorer-sql").onclick=async()=>{await navigator.clipboard.writeText(sql+(indexes?"\n\n"+indexes:""));toast("SQL copied")};
    }
    content.querySelectorAll("[data-related-table]").forEach(button=>button.onclick=()=>selectTable(button.dataset.relatedTable));
  }
  function relationshipTable(rows,outgoing){if(!rows.length)return '<p class="metric-note">None.</p>';return "<div class='table-wrap'><table class='data-table'><thead><tr><th>"+(outgoing?"Source":"Source")+ "</th><th>Column</th><th>"+(outgoing?"Referenced table":"Referenced table")+"</th><th>Referenced column</th><th>Update</th><th>Delete</th></tr></thead><tbody>"+rows.map(r=>`<tr><td><button class="link-button" data-related-table="${escapeHtml(outgoing?r.source:r.source)}">${escapeHtml(outgoing?r.source:r.source)}</button></td><td>${escapeHtml(r.column||r.targetColumn||"")}</td><td>${escapeHtml(outgoing?r.target:r.target)}</td><td>${escapeHtml(r.targetColumn||"")}</td><td>${escapeHtml(r.onUpdate||"")}</td><td>${escapeHtml(r.onDelete||"")}</td></tr>`).join("")+"</tbody></table></div>"}
  document.querySelectorAll("[data-explorer-table]").forEach(button=>button.onclick=()=>selectTable(button.dataset.explorerTable));
  document.querySelectorAll("[data-explorer-tab]").forEach(button=>button.onclick=()=>{activeTab=button.dataset.explorerTab;document.querySelectorAll("[data-explorer-tab]").forEach(b=>b.classList.toggle("active",b===button));renderExplorerTab()});
  document.getElementById("diagram-zoom-in").onclick=()=>{diagramScale=Math.min(2,diagramScale+.1);renderDiagram()};
  document.getElementById("diagram-zoom-out").onclick=()=>{diagramScale=Math.max(.5,diagramScale-.1);renderDiagram()};
  document.getElementById("diagram-reset").onclick=()=>{diagramScale=1;renderDiagram()};
  document.getElementById("diagram-fit").onclick=()=>{diagramScale=1;renderDiagram()};
  document.getElementById("explorer-open-lab").onclick=()=>{labPendingQuery=`SELECT * FROM "${selectedTable}" LIMIT 100;`;navigate("lab")};
  selectTable(selectedTable);
}

let catalogue=[];
let labPendingQuery="";
let sqlWorker;
let sqlWorkerRequest;
let sqlWorkerTimer;
let sqlWorkerMode=null;
let sqlWorkerReadyResolve=null;
let sqlWorkerReadyReject=null;
let activeExecution=null;

function startSqlWorker(mode="analytics") {
  if(sqlWorker && sqlWorkerMode===mode) return sqlWorker.ready;
  sqlWorker?.terminate();
  sqlWorkerMode=mode;
  sqlWorker = new Worker("./js/sql-worker.js");
  sqlWorker.ready = new Promise((resolve,reject)=>{
    sqlWorkerReadyResolve=resolve;
    sqlWorkerReadyReject=reject;
  });
  sqlWorker.addEventListener("message",event=>{
    const message=event.data;
    if(message.type==="ready"){
      sqlWorkerReadyResolve?.();sqlWorkerReadyResolve=null;sqlWorkerReadyReject=null;return;
    }
    if(message.type==="init-error"){
      sqlWorkerReadyReject?.(new Error(message.error));sqlWorkerReadyResolve=null;sqlWorkerReadyReject=null;return;
    }
    if(activeExecution && message.id===activeExecution.id){
      clearTimeout(sqlWorkerTimer);
      if(message.type==="result")activeExecution.resolve(message);
      else if(message.type==="error")activeExecution.reject(new Error(message.error));
      activeExecution=null;
    }
  });
  const initTimeout=setTimeout(()=>sqlWorkerReadyReject?.(new Error("Worker initialization exceeded the 10-second limit.")),10000);
  sqlWorker.addEventListener("message",event=>{if(event.data.type==="ready"||event.data.type==="init-error")clearTimeout(initTimeout)});
  sqlWorker.postMessage({ type: "init", mode, database: Array.from(getSourceBytes()) });
  return sqlWorker.ready;
}
let editorAssetsPromise;
function loadEditorAssets() {
  if (!editorAssetsPromise) {
    editorAssetsPromise = (async () => {
      const base = new URL("../vendor/codemirror/", import.meta.url);
      const stylesheet = document.querySelector('link[href="./styles.css"]');
      const load = (file, css=false) => new Promise((resolve,reject) => {
        const node = document.createElement(css ? "link" : "script");
        node.onload = resolve;
        node.onerror = () => { node.remove(); reject(new Error(`Unable to load ${file}`)); };
        if (css) { node.rel="stylesheet"; node.href=new URL(file,base).href; document.head.insertBefore(node,stylesheet); }
        else { node.src=new URL(file,base).href; document.head.append(node); }
      });
      const styles = Promise.all([load("codemirror.css",true),load("show-hint.css",true)]);
      const scripts = (async () => {
        for (const file of ["codemirror.js","sql.js","show-hint.js","sql-hint.js"]) await load(file);
      })();
      await Promise.all([styles,scripts]);
    })();
  }
  return editorAssetsPromise;
}
let labEditor=null;
function sqlEditorValue(){const editor=window.__nexoraSqlEditor||labEditor;return editor?editor.getValue():document.getElementById("sql-editor")?.value||""}
function setSqlEditorValue(value){const editor=window.__nexoraSqlEditor||labEditor;if(editor){editor.setValue(value);editor.focus()}else {const textarea=document.getElementById("sql-editor");if(textarea)textarea.value=value}}
async function lab(navigationId) {
  const page=document.getElementById("lab");
  const [, entries] = await Promise.all([loadEditorAssets(),fetchJson("./assets/catalogue.json")]);
  if (!page.classList.contains("active") || navigationId !== currentNavigation) return;
  catalogue=entries;
  page.innerHTML=`<div class="lab-layout"><div>
    ${panel("SQL editor",`<div class="mode-switch" role="radiogroup" aria-label="SQL execution mode"><label><input type="radio" name="sql-mode" value="analytics" checked> Read-only Analytics</label><label><input type="radio" name="sql-mode" value="practice"> Disposable Practice Sandbox</label></div><textarea id="sql-editor" class="sql-editor" aria-label="SQL editor" spellcheck="false">${escapeHtml(labPendingQuery||"SELECT * FROM customers LIMIT 20;")}</textarea><div class="lab-actions"><button id="execute-sql" class="primary-button">Execute</button><button id="execute-selected" class="secondary-button">Execute selected</button><button id="cancel-sql" class="secondary-button">Cancel</button><button id="format-sql" class="secondary-button">Format SQL</button><button id="clear-sql" class="secondary-button">Clear</button><button id="copy-sql" class="secondary-button">Copy SQL</button><button id="export-csv" class="secondary-button">Export CSV</button><button id="history-open" class="secondary-button">History</button><button id="reset-db" class="secondary-button">Reset practice database</button></div><div id="sql-status"></div><div id="sql-results"><p class="metric-note">Results will appear here after a query executes.</p></div>`)}
    </div><aside>${panel("Catalogue","<div class='toolbar'><input id='catalogue-search' placeholder='Search examples'><select id='module-filter' aria-label='Filter by SQL module'></select></div><div id='catalogue-list' class='catalogue'></div>")}
      ${panel("Schema reference","<input id='schema-search' type='search' placeholder='Search tables or columns'><div id='lab-schema'></div>")}
      ${panel("Query history","<button id='history-clear' class='secondary-button'>Clear history</button><div id='lab-history'></div>")}</aside></div>`;
  const textarea=document.getElementById("sql-editor");
  if(window.CodeMirror && textarea){
    labEditor=CodeMirror.fromTextArea(textarea,{mode:"text/x-sql",lineNumbers:true,lineWrapping:false,indentWithTabs:false,tabSize:2,matchBrackets:true,extraKeys:{"Ctrl-Space":"autocomplete","Ctrl-Enter":()=>executeSql()}});
    labEditor.getInputField().setAttribute("aria-label", "SQL editor");
    window.__nexoraSqlEditor=labEditor;
    labEditor.setOption("hintOptions",{tables:Object.fromEntries(["customers","products","orders","order_items","departments","employees"].map(table=>[table,[]]))});
  }
  const modules=[...new Set(catalogue.map(x=>x.module))].sort(); const select=document.getElementById("module-filter"); select.append(new Option("All modules","")); modules.forEach(x=>select.append(new Option(x,x)));
  function renderCatalogue() {
    const list=document.getElementById("catalogue-list"); list.replaceChildren(); const term=document.getElementById("catalogue-search").value.toLowerCase(); const module=select.value;
    catalogue.filter(x=>(!module||x.module===module)&&(`${x.title} ${x.id}`.toLowerCase().includes(term))).forEach(item=>{
      const node=el("div",{class:"catalogue-item",tabindex:"0"});
      node.append(el("h4",{},item.title),el("div",{class:"catalogue-meta"},`${item.id} · ${item.module} · ${item.difficulty}`));
      node.onclick=()=>{setSqlEditorValue(item.sql); toast(`${item.id} loaded`)};
      const execute=el("button",{class:"secondary-button"},"Execute");
      execute.onclick=e=>{e.stopPropagation();setSqlEditorValue(item.sql);executeSql()};
      node.append(execute);
      node.onkeydown=e=>{if(e.key==="Enter")node.click()};
      list.append(node);
    });
  }
  document.getElementById("catalogue-search").oninput=renderCatalogue; select.onchange=renderCatalogue; renderCatalogue();
  renderLabSchema();
  renderLabHistory();
  document.getElementById("history-clear").onclick=()=>{localStorage.removeItem("nexora-sql-history");renderLabHistory()};
  document.getElementById("clear-sql").onclick=()=>setSqlEditorValue("");
  document.getElementById("copy-sql").onclick=async()=>{await navigator.clipboard.writeText(sqlEditorValue());toast("SQL copied")};
  document.getElementById("reset-db").onclick=()=>{
    if(!confirm("Reset the practice database to its original synthetic data?"))return;
    clearTimeout(sqlWorkerTimer);
    activeExecution=null;
    sqlWorker?.terminate();
    sqlWorker=null;
    sqlWorkerMode=null;
    startSqlWorker("practice").then(()=>{
      toast("Practice database reset");
      const status=document.getElementById("sql-status");
      if(status){status.textContent="Practice database reset to the original synthetic dataset.";status.className="success"}
      currentResults=null;
      const results=document.getElementById("sql-results");
      if(results)results.innerHTML='<p class="metric-note">Practice database reset. Execute SQL to begin again.</p>';
      const exportButton=document.getElementById("export-csv");
      if(exportButton)exportButton.disabled=true;
    }).catch(error=>{
      const status=document.getElementById("sql-status");
      if(status){status.textContent=`Practice reset failed: ${error.message}`;status.className="error"}
    });
  };
  document.getElementById("execute-sql").onclick=()=>executeSql(false);
  document.getElementById("execute-selected").onclick=()=>executeSql(true);
  document.getElementById("cancel-sql").onclick=cancelSql;
  document.getElementById("export-csv").onclick=exportCurrentCsv;
  document.getElementById("format-sql").onclick=()=>{const source=sqlEditorValue();setSqlEditorValue(source.replace(/\s+(FROM|WHERE|JOIN|LEFT JOIN|RIGHT JOIN|GROUP BY|ORDER BY|HAVING|LIMIT)\s+/gi,"\n$1 ").replace(/;\s*/g,";\n").trim())};
  document.getElementById("history-open").onclick=()=>document.getElementById("lab-history")?.scrollIntoView({behavior:"smooth"});
}

let currentResults=null;
function renderLabSchema(){
  const db=getDatabase();
  const tables=db.exec("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")[0]?.values||[];
  const container=document.getElementById("lab-schema");if(!container)return;
  const render=()=>{const term=document.getElementById("schema-search")?.value.toLowerCase()||"";container.innerHTML=tables.filter(t=>t[0].toLowerCase().includes(term)||db.exec(`PRAGMA table_info("${t[0]}")`)[0]?.values.some(c=>String(c[1]).toLowerCase().includes(term))).map(t=>{
    const columns=db.exec(`PRAGMA table_info("${t[0]}")`)[0]?.values||[];
    return `<details><summary>${escapeHtml(t[0])}</summary>${columns.map(c=>`<button class="schema-insert" data-name="${escapeHtml(c[1])}">${escapeHtml(c[1])} <small>${escapeHtml(c[2])}</small></button>`).join("")}</details>`;
  }).join("");
  };
  document.getElementById("schema-search").oninput=render;render();
  container.addEventListener("click",event=>{const button=event.target.closest(".schema-insert");if(button&&labEditor){labEditor.replaceSelection(button.dataset.name)}});
}
function readHistory(){try{return JSON.parse(localStorage.getItem("nexora-sql-history")||"[]")}catch{return[]}}
function renderLabHistory(){
  const container=document.getElementById("lab-history");if(!container)return;
  container.innerHTML=readHistory().slice(0,20).map((h,i)=>`<div class="history-row"><button class="history-item" data-history="${i}"><small>${escapeHtml(h.mode)} · ${h.success?"success":"error"} · ${h.timestamp||""}</small><code>${escapeHtml(h.sql.slice(0,80))}</code></button><button class="history-delete" data-delete-history="${i}" aria-label="Delete history entry">×</button></div>`).join("")||"<p class='metric-note'>No query history.</p>";
  container.querySelectorAll("[data-history]").forEach(button=>button.onclick=()=>{const h=readHistory()[Number(button.dataset.history)];if(h)setSqlEditorValue(h.sql)});
  container.querySelectorAll("[data-delete-history]").forEach(button=>button.onclick=()=>{const history=readHistory();history.splice(Number(button.dataset.deleteHistory),1);try{localStorage.setItem("nexora-sql-history",JSON.stringify(history))}catch{}renderLabHistory()});
}
function addHistory(sql,mode,success,duration){
  try{
    const history=readHistory();
    history.unshift({sql,mode,success,duration,timestamp:new Date().toISOString()});
    localStorage.setItem("nexora-sql-history",JSON.stringify(history.slice(0,30)));
  }catch{}
  if(document.getElementById("lab-history"))renderLabHistory();
}
async function executeSql(selected=false) {
  let source=sqlEditorValue();
  if(selected&&labEditor){source=labEditor.getSelection().trim()}
  source=source.trim(); const status=document.getElementById("sql-status");
  const exportButton=document.getElementById("export-csv");
  if(!source){status.textContent="Enter SQL to execute.";status.className="error";addHistory(source,document.querySelector('input[name="sql-mode"]:checked')?.value||"analytics",false,undefined);return}
  if(forbidden.test(source)){status.textContent="Blocked for security: file-system, extension or attachment commands are not permitted.";status.className="error";addHistory(source,document.querySelector('input[name="sql-mode"]:checked')?.value||"analytics",false,undefined);return}
  const mode=document.querySelector('input[name="sql-mode"]:checked')?.value || "analytics";
  if(mode==="analytics" && mutation.test(source)){status.textContent="Mutation statements are only allowed in Disposable Practice Sandbox mode.";status.className="error";addHistory(source,mode,false,undefined);return}
  currentResults=null;
  const results=document.getElementById("sql-results");
  if(results) results.innerHTML='<p class="metric-note">Running query… previous results cleared.</p>';
  if(exportButton) exportButton.disabled=true;
  status.textContent="Executing…"; status.className="";
  try {
    await startSqlWorker(mode);
    const id=crypto.randomUUID?.() || String(Date.now());
    const promise=new Promise((resolve,reject)=>{
      sqlWorkerRequest={resolve,reject};
      activeExecution={id,resolve,reject};
      sqlWorker.postMessage({type:"execute",id,sql:source,mode});
      sqlWorkerTimer=setTimeout(()=>{
        reject(new Error("Query exceeded the 10-second execution limit."));
        activeExecution=null;sqlWorker?.terminate();sqlWorker=null;sqlWorkerMode=null;
      },10000);
    });
    const response=await promise;
    clearTimeout(sqlWorkerTimer);
    addHistory(source,mode,true,response.duration);
    if(!response.result.length){status.textContent=`Statement completed in ${response.duration.toFixed(1)} ms (no result set).`;status.className="success";currentResults=null;document.getElementById("sql-results").innerHTML='<p class="metric-note">Query completed successfully with no result set.</p>';if(exportButton)exportButton.disabled=true;return}
    const columns=response.result[0].columns; const values=response.result[0].values.slice(0,1000); currentResults={columns,values};
    if(exportButton)exportButton.disabled=false;
    status.textContent=`${values.length} rows · ${response.duration.toFixed(1)} ms · ${mode==="practice"?"disposable practice database":"analytics database copy"}`;status.className="success";
    renderSqlResults(columns,values);
  } catch(error){status.textContent=error.message;status.className="error";currentResults=null;document.getElementById("sql-results").innerHTML=`<p class="error">${escapeHtml(error.message)}</p>`;if(exportButton)exportButton.disabled=true;addHistory(source,document.querySelector('input[name="sql-mode"]:checked')?.value||"analytics",false,undefined)}
}
window.__executeSql=executeSql;

function cancelSql() {
  clearTimeout(sqlWorkerTimer);
  activeExecution=null;
  sqlWorker?.terminate();
  sqlWorker=null;
  sqlWorkerMode=null;
  sqlWorkerRequest?.reject(new Error("Query cancelled."));
  sqlWorkerRequest=undefined;
  const status=document.getElementById("sql-status");
  if(status) { status.textContent="Query cancelled."; status.className="error"; }
  const results=document.getElementById("sql-results");
  if(results) results.innerHTML='<p class="error">Query cancelled.</p>';
  const exportButton=document.getElementById("export-csv");
  if(exportButton) exportButton.disabled=true;
  currentResults=null;
}

function renderSqlResults(columns,values) {
  const container=document.getElementById("sql-results"); container.replaceChildren();
  const search=el("input",{type:"search","aria-label":"Search query results","placeholder":"Filter results"}); container.append(search);
  const wrap=el("div",{class:"table-wrap"}), table=el("table",{class:"data-table"}), head=el("thead"), hr=el("tr");
  columns.forEach(c=>hr.append(el("th",{},c))); head.append(hr); table.append(head); const body=el("tbody"); table.append(body); wrap.append(table); container.append(wrap);
  function render(term="") { body.replaceChildren(); values.filter(row=>JSON.stringify(row).toLowerCase().includes(term)).slice(0,500).forEach(row=>{const tr=el("tr");row.forEach(v=>tr.append(el("td",{},v===null?"NULL":String(v))));body.append(tr)}); }
  search.oninput=e=>render(e.target.value.toLowerCase()); render();
}

function exportCurrentCsv() {
  if(!currentResults){toast("Execute a query with results first");return}
  downloadCsv([currentResults.columns,...currentResults.values],"nexora-query.csv");
}

let currentNavigation=0;
async function navigate(section) {
  const navigationId=++currentNavigation;
  try {
    document.querySelectorAll(".page").forEach(page=>page.classList.toggle("active",page.id===section));
    document.querySelectorAll(".nav-item").forEach(button=>{button.classList.toggle("active",button.dataset.section===section);if(button.dataset.section===section)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current")});
    document.getElementById("section-title").textContent=titles[section][1];
    document.getElementById("section-kicker").textContent=titles[section][0];
    const descriptions={
      overview:"Real SQL analytics for sales, customers and operations",
      sales:"Commercial performance and transaction analysis",
      customers:"Customer value and purchasing behaviour",
      inventory:"Catalogue and stock position",
      workforce:"People and payroll analytics",
      explorer:"Relational schema and table records",
      lab:"Execute and explore SQL locally"
    };
    document.getElementById("section-description").textContent=descriptions[section];
    if(section==="overview")overview(); if(section==="sales")sales(); if(section==="customers")customers(); if(section==="inventory")inventory(); if(section==="workforce")workforce(); if(section==="explorer")explorer(); if(section==="lab")await lab(navigationId);
    if (navigationId === currentNavigation) document.getElementById("sidebar").classList.remove("open");
  } catch(error) {
    if (navigationId !== currentNavigation) return;
    console.error(`Navigation failed for ${section}:`,error);
    const activePage=document.getElementById(section);
    if(activePage) activePage.innerHTML=`<section class="page-error" role="alert"><h2>Unable to load ${titles[section]?.[1]||section}</h2><p>${escapeHtml(error.message||String(error))}</p><p>Refresh the page or return to Executive Overview.</p></section>`;
  }
}

async function start() {
  document.getElementById("loading").classList.add("show");
  try { await initialiseDatabase(); await navigate("overview"); }
  catch(error){document.getElementById("loading").textContent=`Database error: ${error.message}`;return}
  document.getElementById("loading").classList.remove("show");
  document.querySelectorAll(".nav-item").forEach(button=>button.onclick=()=>navigate(button.dataset.section));
  document.getElementById("mobile-menu").onclick=()=>document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("sidebar-toggle").onclick=()=>{
    const sidebar=document.getElementById("sidebar");
    sidebar.classList.toggle("collapsed");
    const collapsed=sidebar.classList.contains("collapsed");
    document.getElementById("sidebar-toggle").setAttribute("aria-expanded",String(!collapsed));
    document.getElementById("sidebar-toggle").textContent=collapsed?"›":"‹";
  };
}

start();
