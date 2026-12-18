// Run with the demo served at http://127.0.0.1:8000/demo/ and Chrome remote debugging enabled.
const port = process.env.CHROME_DEBUG_PORT || "9223";
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target=targets.find(t=>t.url.includes("/demo/"));
if(!target) throw new Error("No NEXORA demo Chrome target found.");
const socket=new WebSocket(target.webSocketDebuggerUrl);
let id=0;const pending=new Map();
socket.onmessage=event=>{const message=JSON.parse(event.data);if(message.id&&pending.has(message.id)){pending.get(message.id)(message);pending.delete(message.id)}};
await new Promise(resolve=>socket.onopen=resolve);
const send=(method,params={})=>new Promise(resolve=>{const requestId=++id;pending.set(requestId,resolve);socket.send(JSON.stringify({id:requestId,method,params}))});
await send("Runtime.enable");
await send("Runtime.evaluate",{expression:`document.querySelector('[data-section="lab"]')?.click()`});
await new Promise(resolve=>setTimeout(resolve,3000));
const response=await send("Runtime.evaluate",{expression:`({editor:!!document.querySelector('#lab .CodeMirror'),catalogue:document.querySelectorAll('#lab .catalogue-item').length})`,returnByValue:true});
console.log(JSON.stringify(response.result.result.value,null,2));
socket.close();
