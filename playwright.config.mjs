import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./browser-tests", timeout: 45000, workers: 1,
  reporter: [["list"], ["html", {open:"never"}]],
  use: {baseURL:"http://127.0.0.1:8766", browserName:"chromium", trace:"retain-on-failure"},
  webServer: {command:"node scripts/serve.mjs", url:"http://127.0.0.1:8766/demo/", reuseExistingServer:false}
});
