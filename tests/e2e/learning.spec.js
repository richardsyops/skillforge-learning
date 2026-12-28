import {test,expect} from "@playwright/test";
const seededState={completedModules:[1,2],activeModule:3,solvedChallenges:[],xp:220,streak:2,lastActiveDate:"2026-12-13",unlockedAchievements:["first-variable","loop-architect"],theme:"dark",bannerDismissed:false,attempts:{},track:"javascript"};
test.beforeEach(async({page})=>{await page.addInitScript(state=>{if(!localStorage.getItem("skillforge-state-v2"))localStorage.setItem("skillforge-state-v2",JSON.stringify(state));},seededState)});
test("passing module 03 unlocks module 04 and updates progress",async({page})=>{
 await page.goto("/#/path");await page.locator('[data-module="3"]').click();
 await expect(page.locator("#lesson-title")).toHaveText("Functions & Scope");
 await page.locator("#lesson-code").fill("function calculateTotal(price, quantity) { return price * quantity; }");
 await page.locator("#lesson-run").click();
 await expect(page.locator("#lesson-complete-slot .success-note")).toContainText("ready to complete");
 await page.getByRole("button",{name:/Complete Module & Unlock Next/}).click();
 await expect(page.locator("#lesson-title")).toHaveText("Arrays & Objects");
 await expect(page.locator(".progress-copy strong")).toHaveText("3 of 6 modules complete");
 await expect(page.locator(".progress-value")).toHaveText("50%");
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("skillforge-state-v2")));
 expect(saved.completedModules).toEqual([1,2,3]);expect(saved.activeModule).toBe(4);expect(saved.xp).toBe(360);
});
test("module runner reports a failing submission without unlocking",async({page})=>{
 await page.goto("/#/path");await page.locator('[data-module="3"]').click();
 await page.locator("#lesson-code").fill("function calculateTotal(price, quantity) { return price + quantity; }");
 await page.locator("#lesson-run").click();
 await expect(page.locator("#lesson-test-count")).toContainText("0/3 PASSED");
 await expect(page.locator("#lesson-complete-slot")).toBeEmpty();
});
test("arena runner awards XP for a passing solution",async({page})=>{
 await page.goto("/#/arena");
 await page.locator("#challenge-code").fill("function keepLarge(numbers) { return numbers.filter(number => number > 10); }");
 await page.locator("#challenge-run").click();
 await expect(page.locator("#challenge-success .success-note")).toContainText("35 XP earned");
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("skillforge-state-v2")));
 expect(saved.solvedChallenges).toContain("array-filter");expect(saved.xp).toBe(255);
});
test("arena runner shows failing test cases and gives no reward",async({page})=>{
 await page.goto("/#/arena");
 await page.locator("#challenge-code").fill("function keepLarge(numbers) { return numbers; }");
 await page.locator("#challenge-run").click();
 await expect(page.locator("#challenge-test-count")).toContainText("0/3 PASSED");
 await expect(page.locator("#challenge-success")).toBeEmpty();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("skillforge-state-v2")));
 expect(saved.solvedChallenges).toEqual([]);expect(saved.xp).toBe(220);
});
test("tabs, theme and banner dismissal persist across reload",async({page})=>{
 await page.goto("/#/path");
 await page.locator("#banner-dismiss").click();
 await page.locator("#theme-toggle").click();
 await expect(page.locator("html")).toHaveAttribute("data-theme","light");
 await page.locator('[data-rail="stats"]').click();
 await expect(page).toHaveURL(/stats$/);
 await page.reload();
 await expect(page.locator("#product-banner")).toBeHidden();
 await expect(page.locator("html")).toHaveAttribute("data-theme","light");
 await expect(page.locator('[data-rail="stats"]')).toHaveAttribute("aria-current","page");
});

test("preview tracks are selectable and persist without changing core progress",async({page})=>{
 await page.goto("/#/path");
 await page.locator("#track-select").selectOption("dom");
 await expect(page.getByRole("heading",{name:"DOM Mastery curriculum preview"})).toBeVisible();
 await page.reload();
 await expect(page.locator("#track-select")).toHaveValue("dom");
 await expect(page.getByRole("heading",{name:"DOM Mastery curriculum preview"})).toBeVisible();
 await page.locator("#track-select").selectOption("javascript");
 await expect(page.getByRole("heading",{name:"Functions & Scope"})).toBeVisible();
});

test("curriculum lesson deep links open the intended workspace",async({page})=>{
 await page.goto("/#/lesson/3");
 await expect(page.locator("#lesson-modal")).toBeVisible();
 await expect(page.locator("#lesson-dialog-title")).toHaveText("Functions & Scope");
 await page.locator("#lesson-code").fill("function calculateTotal(price, quantity) { return price * quantity; }");
 await page.locator("#lesson-run").click();
 await expect(page.locator("#lesson-complete-slot .success-note")).toContainText("140 XP earned");
});

test("developer cockpit keyboard shortcuts navigate and launch the active module",async({page})=>{
 await page.goto("/#/path");
 await page.locator("#lesson-code").fill("function calculateTotal(price, quantity) { return price * quantity; }");
 await page.locator("#lesson-code").press("Control+Enter");
 await expect(page.locator("#lesson-test-count")).toHaveText("3/3 PASSED");
 await expect(page.locator("#hud-level")).toHaveText("LVL 1");
 await expect(page.locator("#hud-xp")).toHaveText("220 XP");
 await page.keyboard.press("Enter");
 await expect(page.locator("#lesson-workbench")).toBeVisible();
 await page.keyboard.press("3");
 await expect(page).toHaveURL(/stats$/);
 await page.keyboard.press("2");
 await expect(page).toHaveURL(/arena$/);
 await expect(page.locator("#challenge-run")).toContainText("⌘↵");
});

test("bento layout adapts from desktop rail to mobile tabs without horizontal overflow",async({page})=>{
 await page.goto("/#/path");
 await page.setViewportSize({width:1440,height:1000});
 await expect(page.locator(".icon-rail")).toBeVisible();
 const desktopColumns=await page.locator(".workbench-grid").evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(" ").length);
 expect(desktopColumns).toBe(3);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 await page.setViewportSize({width:390,height:844});
 await expect(page.locator(".icon-rail")).toBeHidden();
 await expect(page.locator(".tabs")).toBeVisible();
 await expect(page.locator("#theme-toggle-mobile")).toBeVisible();
 const mobileColumns=await page.locator(".workbench-grid").evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(" ").length);
 expect(mobileColumns).toBe(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
});


test("starter preview syntax tokens render as markup without leaking class attributes",async({page})=>{
 await page.goto("/#/path");
 await page.locator('[data-module="1"]').click();
 const preview=page.locator(".active-snippet");
 await expect(preview.locator(".syntax-key")).toHaveText(["const","const"]);
 await expect(preview.locator(".syntax-key").first()).toHaveAttribute("class","syntax-key");
 await expect(preview.locator(".syntax-string")).toHaveText('"Coder"');
 await expect(preview.locator(".syntax-number")).toHaveText("1");
 await expect(preview.locator(".syntax-comment")).toContainText("// Ready to compile...");
 const previewText=await preview.innerText();
 expect(previewText).not.toContain("syntax-key");
 expect(previewText).not.toContain('class="');
 expect(await preview.locator("code").first().evaluate(node=>node.innerHTML)).not.toContain("&gt;const");
});

test("track picker and document remain unclipped across desktop tablet and mobile widths",async({page})=>{
 await page.goto("/#/path");
 for(const width of [1440,1024,768,620,390,320]){
  await page.setViewportSize({width,height:900});
  await expect(page.locator("#track-select")).toBeVisible();
  const layout=await page.evaluate(()=>({
   htmlOverflow:getComputedStyle(document.documentElement).overflowX,
   bodyOverflow:getComputedStyle(document.body).overflowX,
   documentWidth:document.documentElement.scrollWidth,
   viewport:window.innerWidth,
   selectMinWidth:getComputedStyle(document.querySelector("#track-select")).minWidth,
   selectMaxWidth:getComputedStyle(document.querySelector("#track-select")).maxWidth,
   optionText:document.querySelector("#track-select").selectedOptions[0].textContent
  }));
  expect(layout.htmlOverflow).toBe("clip");
  expect(layout.bodyOverflow).toBe("clip");
  expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewport);
  expect(layout.selectMinWidth).toBe("0px");
  expect(layout.selectMaxWidth).toBe("100%");
  expect(layout.optionText).toBe("JavaScript Core · Active");
 }
});

test("sandbox terminates an infinite loop and reports a timeout",async({page})=>{
 await page.goto("/");
 const result=await page.evaluate(async()=>{
  const {runSandboxed}=await import("/js/runner.js");
  return runSandboxed("function spinForever() { while (true) {} }",[
   {name:"never completes",args:[],expected:true}
  ],{timeout:1000});
 });
 expect(result.kind).toBe("skillforge-timeout");
 expect(result.error).toContain("timed out");
});
