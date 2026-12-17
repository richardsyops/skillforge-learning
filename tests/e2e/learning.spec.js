import {test,expect} from "@playwright/test";
const seededState={completedModules:[1,2],activeModule:3,solvedChallenges:[],xp:220,streak:2,lastActiveDate:"2026-12-13",unlockedAchievements:["first-variable","loop-architect"],theme:"dark",bannerDismissed:false,attempts:{},track:"javascript"};
test.beforeEach(async({page})=>{await page.addInitScript(state=>{if(!localStorage.getItem("skillforge-state-v2"))localStorage.setItem("skillforge-state-v2",JSON.stringify(state));},seededState)});
test("passing module 03 unlocks module 04 and updates progress",async({page})=>{
 await page.goto("/#/path");await page.locator('[data-module="3"]').click();
 await expect(page.locator("#lesson-title")).toHaveText("Functions & Scope");
 await page.locator("#lesson-code").fill("function calculateTotal(price, quantity) { return price * quantity; }");
 await page.locator("#lesson-run").click();
 await expect(page.locator("#lesson-complete-slot .success-note")).toContainText("140 XP earned");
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
 await page.locator('[data-tab="stats"]').click();
 await expect(page).toHaveURL(/stats$/);
 await page.reload();
 await expect(page.locator("#product-banner")).toBeHidden();
 await expect(page.locator("html")).toHaveAttribute("data-theme","light");
 await expect(page.locator('[data-tab="stats"]')).toHaveAttribute("aria-current","page");
});

test("preview tracks are selectable and persist without changing core progress",async({page})=>{
 await page.goto("/#/path");
 await page.locator("#track-select").selectOption("dom");
 await expect(page.getByRole("heading",{name:"DOM Mastery curriculum preview"})).toBeVisible();
 await page.reload();
 await expect(page.locator("#track-select")).toHaveValue("dom");
 await expect(page.getByRole("heading",{name:"DOM Mastery curriculum preview"})).toBeVisible();
 await page.locator("#track-select").selectOption("javascript");
 await expect(page.getByRole("heading",{name:"Pick up where you left off"})).toBeVisible();
});

test("curriculum lesson deep links open the intended workspace",async({page})=>{
 await page.goto("/#/lesson/3");
 await expect(page.locator("#lesson-modal")).toBeVisible();
 await expect(page.locator("#lesson-title")).toHaveText("Functions & Scope");
 await page.locator("#lesson-code").fill("function calculateTotal(price, quantity) { return price * quantity; }");
 await page.locator("#lesson-run").click();
 await expect(page.locator("#lesson-complete-slot .success-note")).toContainText("140 XP earned");
});

test("developer cockpit keyboard shortcuts navigate and run challenge tests",async({page})=>{
 await page.goto("/#/path");
 await expect(page.locator("#hud-level")).toHaveText("LVL 1");
 await expect(page.locator("#hud-xp")).toHaveText("220 XP");
 await page.keyboard.press("3");
 await expect(page).toHaveURL(/stats$/);
 await page.keyboard.press("2");
 await expect(page).toHaveURL(/arena$/);
 await page.locator("#challenge-code").fill("function keepLarge(numbers) { return numbers.filter(number => number > 10); }");
 await page.locator("#challenge-code").focus();
 await page.keyboard.down("Control");
 await page.keyboard.press("Enter");
 await page.keyboard.up("Control");
 await expect(page.locator("html")).toHaveAttribute("data-last-editor-key","challenge-code|Enter|Enter|true|false");
 await expect(page.locator("html")).toHaveAttribute("data-last-editor-run","true|true|true");
 await expect(page.locator("#challenge-test-count")).toContainText("3/3 PASSED");
});
