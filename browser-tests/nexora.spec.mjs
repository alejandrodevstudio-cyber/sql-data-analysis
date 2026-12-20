import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function open(page){await page.goto("/demo/");await expect(page.locator("#overview .kpi-card").first()).toBeVisible();}
for(const section of ["overview","sales","customers","inventory","workforce","explorer","lab"]){
 test(`workspace: ${section}`,async({page})=>{await open(page);await page.locator(`[data-section="${section}"]`).click();await expect(page.locator(`#${section}`)).toBeVisible();await expect(page.locator(`#${section}`)).not.toBeEmpty();if(section==="lab")await expect(page.locator("#lab .CodeMirror")).toBeVisible();});
}
async function workerProbe(page){return page.evaluate(async()=>{
 const bytes=Array.from(new Uint8Array(await (await fetch("./assets/nexora.sqlite")).arrayBuffer()));
 async function session(mode,commands){
  const worker=new Worker("./js/sql-worker.js");
  const send=message=>new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(new Error("Worker response timeout")),10000);
   worker.onmessage=e=>{clearTimeout(timeout);resolve(e.data)};
   worker.onerror=e=>{clearTimeout(timeout);reject(new Error(e.message))};worker.postMessage(message);
  });
  try {const ready=await send({type:"init",mode,database:bytes});if(ready.type!=="ready")throw new Error(JSON.stringify(ready));
   const results=[];for(const [sql,override] of commands)results.push(await send({type:"execute",id:results.length+1,mode:override||mode,sql}));return results;
  }finally{worker.terminate()}
 }
 return {analytics:await session("analytics",[["SELECT COUNT(*) FROM customers"],["DELETE FROM customers"],["PRAGMA query_only=OFF"],["DELETE FROM customers","practice"],["SELECT COUNT(*) FROM customers"]]),practice:await session("practice",[["CREATE TABLE audit_probe (id INTEGER)"],["INSERT INTO audit_probe VALUES (1)"],["SELECT COUNT(*) FROM audit_probe"]]),fresh:await session("analytics",[["SELECT COUNT(*) FROM sqlite_master WHERE name='audit_probe'"]])};
});}
test("worker read-only policy and disposable practice isolation",async({page})=>{await open(page);const r=await workerProbe(page);expect(r.analytics.map(x=>x.type)).toEqual(["result","error","error","error","result"]);expect(r.analytics[0].result[0].values[0][0]).toBe(100);expect(r.analytics[4].result[0].values[0][0]).toBe(100);expect(r.practice.map(x=>x.type)).toEqual(["result","result","result"]);expect(r.practice[2].result[0].values[0][0]).toBe(1);expect(r.fresh[0].result[0].values[0][0]).toBe(0);});
test("SQL Lab executes a customer count",async({page})=>{await open(page);await page.locator('[data-section="lab"]').click();await page.locator("#lab .CodeMirror").evaluate(el=>el.CodeMirror.setValue("SELECT COUNT(*) AS total_customers FROM customers;"));await page.locator("#execute-sql").click();await expect(page.locator("#sql-status")).toHaveClass("success");await expect(page.locator("#sql-results")).toContainText("100");});
for(const section of ["overview","lab"]){test(`accessibility: ${section}`,async({page})=>{await open(page);await page.locator(`[data-section="${section}"]`).click();if(section==="lab")await expect(page.locator("#lab .CodeMirror")).toBeVisible();const result=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();expect(result.violations).toEqual([]);});}
test("mobile viewport",async({page})=>{await page.setViewportSize({width:375,height:812});await open(page);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);});

test("CodeMirror loads only when SQL Lab opens",async({page})=>{
 await open(page);
 expect(await page.evaluate(()=>typeof window.CodeMirror)).toBe("undefined");
 await page.locator('[data-section="lab"]').click();
 await expect(page.locator("#lab .CodeMirror")).toBeVisible();
 await page.locator('[data-section="overview"]').click();
 await page.locator('[data-section="lab"]').click();
 await expect(page.locator("#lab .CodeMirror")).toBeVisible();
 expect(await page.locator('script[src$="/codemirror.js"]').count()).toBe(1);
});
