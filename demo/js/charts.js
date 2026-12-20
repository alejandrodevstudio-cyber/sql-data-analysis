const palette = ["#55e6e2","#a78bfa","#4e91e6","#e6ad50","#ef6b73","#61b58b","#d06caa"];
const charts = new Map();

export function emptyChart(canvasId, message="No data in the selected period.") {
  destroyChart(canvasId);
  const canvas=document.getElementById(canvasId);
  if(!canvas) return;
  const context=canvas.getContext("2d");
  context.clearRect(0,0,canvas.width,canvas.height);
  canvas.parentElement.dataset.empty=message;
}

export function destroyChart(id) {
  const canvas = typeof id === "string" ? document.getElementById(id) : id;
  if (canvas) {
    overviewObserver?.unobserve(canvas);
    pendingOverviewCharts.delete(canvas);
    Chart.getChart(canvas)?.destroy();
  }
  charts.get(id)?.destroy();
  charts.delete(id);
}

// Deferred overview charts: render only near the viewport.
const overviewChartIds = new Set(["monthly-chart", "status-chart", "category-chart", "country-chart", "best-chart"]);
const pendingOverviewCharts = new Map();
const overviewObserver = typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const canvas = entry.target;
    const args = pendingOverviewCharts.get(canvas);
    if (!args) continue;
    overviewObserver.unobserve(canvas);
    pendingOverviewCharts.delete(canvas);
    if (canvas.isConnected) renderChartNow(...args);
  }
}, {rootMargin:"150px 0px"}) : null;

export function renderChart(id, type, labels, values, options={}) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  if (overviewObserver && overviewChartIds.has(id) && !Chart.getChart(canvas)) {
    // Replace pending data on filter changes instead of queuing stale renders.
    pendingOverviewCharts.set(canvas, [id, type, labels, values, options]);
    overviewObserver.observe(canvas);
    return;
  }
  renderChartNow(id, type, labels, values, options);
}

function renderChartNow(id, type, labels, values, options={}) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  Chart.getChart(canvas)?.destroy();
  charts.delete(id);
  if (!values.length || (type==="doughnut" && values.every(value => Number(value) === 0))) {
    emptyChart(id, options.emptyMessage);
    return;
  }
  canvas.parentElement.dataset.empty="";
  let backgroundColor=options.colors || (type === "doughnut" ? palette : palette);
  if(type==="line" && options.area) {
    const context=canvas.getContext("2d");
    const gradient=context.createLinearGradient(0,0,0,canvas.height||300);
    gradient.addColorStop(0,"rgba(85,230,226,.28)");
    gradient.addColorStop(1,"rgba(85,230,226,.015)");
    backgroundColor=gradient;
  }
  const horizontal=options.indexAxis==="y";
  const categoryScale={
    ticks:{color:"#bbc9e7",autoSkip:false,maxRotation:options.maxRotation ?? 0},
    grid:{color:"rgba(52,65,96,.28)"}
  };
  const valueScale={
    beginAtZero:true,
    ticks:{color:"#bbc9e7",callback:options.yCallback},
    grid:{color:"rgba(52,65,96,.38)"}
  };
  charts.set(id, new Chart(canvas, {
    type,
    data: { labels, datasets: [{ label: options.label || "", data: values,
      backgroundColor,
      borderColor: type === "line" ? "#55e6e2" : "rgba(241,245,249,.18)",
      borderWidth: type === "doughnut" ? 2 : 1, fill: type === "line", tension:.32 }] },
    options: {
      responsive:true, maintainAspectRatio:false,
      animation:false,
      indexAxis: options.indexAxis || "x",
      cutout: type==="doughnut" ? "68%" : undefined,
      plugins:{
        legend:{display:options.legend !== false && type==="doughnut",position:"bottom",labels:{color:"#bbc9e7",usePointStyle:true,padding:16}},
        tooltip:{callbacks:options.tooltip || {}}
      },
      scales:type==="doughnut"?{}:(horizontal
        ? {x:valueScale,y:{...categoryScale,ticks:{...categoryScale.ticks,color:"#bbc9e7"}}}
        : {x:categoryScale,y:valueScale})
    },
    plugins: options.centerText ? [{
      id:"centerText",
      afterDraw(chart) {
        if(chart.config.type !== "doughnut") return;
        const {ctx,chartArea:{left,right,top,bottom}}=chart;
        ctx.save(); ctx.fillStyle="#f1f5f9"; ctx.font="700 24px Segoe UI"; ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.fillText(options.centerText, (left+right)/2, (top+bottom)/2-8);
        ctx.fillStyle="#8496ac"; ctx.font="12px Segoe UI"; ctx.fillText("TOTAL ORDERS",(left+right)/2,(top+bottom)/2+16); ctx.restore();
      }
    }] : []
  }));
}
