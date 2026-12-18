const targets = await (await fetch("http://127.0.0.1:9223/json/list")).json();
const target = targets.find(item => item.url.includes("/demo/"));
const socket = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const events = [];

socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
  if (message.method === "Runtime.exceptionThrown") {
    events.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  }
};

await new Promise(resolve => socket.onopen = resolve);
const send = (method, params = {}) => new Promise(resolve => {
  const requestId = ++id;
  pending.set(requestId, resolve);
  socket.send(JSON.stringify({ id: requestId, method, params }));
});

await send("Runtime.enable");
await send("Page.reload", { ignoreCache: true });
await new Promise(resolve => setTimeout(resolve, 5000));
await send("Runtime.evaluate", { expression: `document.querySelector('[data-section="sales"]')?.click()` });
await new Promise(resolve => setTimeout(resolve, 5000));
const expression = `({
  charts:[...document.querySelectorAll('#sales canvas')].map(c=>({id:c.id,chart:!!Chart.getChart(c),size:[c.width,c.height],data:Chart.getChart(c)?.data.datasets[0]?.data?.length||0})),
  duplicates:{
    category:[...document.querySelectorAll('[id="sales-category"]')].map(x=>x.tagName),
    country:[...document.querySelectorAll('[id="sales-country"]')].map(x=>x.tagName),
    categoryChart:[...document.querySelectorAll('[id="sales-category-chart"]')].map(x=>x.tagName),
    countryChart:[...document.querySelectorAll('[id="sales-country-chart"]')].map(x=>x.tagName)
  },
  legends:{payment:document.querySelector('#sales-payment-legend')?.children.length,status:document.querySelector('#sales-status-legend')?.children.length},
  error:document.querySelector('#sales .page-error')?.textContent||null
})`;
const response = await send("Runtime.evaluate", { expression, returnByValue: true });
console.log(JSON.stringify({ result: response.result.result.value, events }, null, 2));
socket.close();
