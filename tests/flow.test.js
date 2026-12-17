import { test } from "node:test";
import tailwindcss from "@tailwindcss/vite";
import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { coachPlugin } from "../server/devCoach.js";
for (const ai of [false, true])
  test("manager to employee handoff, simulated AI " + ai, async () => {
    let calls = 0;
    const inputs = [];
    const server = await createServer({
      configFile: false,
      envDir: false,
      define: {
        "import.meta.env.VITE_LOCAL_COACH": JSON.stringify(ai),
        "import.meta.env.VITE_SUPABASE_URL": '""',
        "import.meta.env.VITE_SUPABASE_ANON_KEY": '""',
      },
      plugins: [
        tailwindcss(),
        {
          name: "review-test-gate",
          transform(code, id) {
            if (!id.endsWith("/services/local.js")) return;
            return code.replace(
              "export function insert(review) {",
              "export async function insert(review) { if(window.saveGate) await window.saveGate;",
            );
          },
        },
        coachPlugin(
          { GEMINI_API_KEY: "test" },
          async (row) => {
            inputs.push(row);
            calls++;
            if (calls === 4) throw Error();
            return {
              summary: "Generated summary " + calls,
              strength: "Quality",
              focus: "Attendance",
              actions: ["Weekly check", "Monthly check"],
            };
          },
          async (text) => ({ draft: text + " revised" }),
        ),
      ],
      server: { host: "127.0.0.1", port: 0, watch: null, hmr: false },
    });
    await server.listen();
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      page.setDefaultTimeout(12000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(server.resolvedUrls.local[0]);
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).click();

      async function signOut() {
        const trigger = page.locator("footer .acctTrigger");
        await trigger.click();
        await page.keyboard.press("End");
        assert.equal(
          await page.evaluate(() => document.activeElement.textContent),
          "Sign Out",
        );
        await page.keyboard.press("Escape");
        await page.locator(".accountPopup").waitFor({ state: "detached" });
        await trigger.click();
        await click("View Profile");
        await page
          .getByText(/@demo.crystal.example/)
          .last()
          .waitFor();
        await page.keyboard.press("Escape");
        await trigger.click();
        await click("Account Settings");
        await page.locator("dialog").getByText("Dark", { exact: true }).click();
        await page.locator(".shell.night").waitFor();
        await page
          .locator("dialog")
          .getByText("System", { exact: true })
          .click();
        await click("Close");
        await trigger.click();
        await click("Help & Support");
        await page.locator("dialog summary").last().click();
        await click("Close");
        await trigger.click();
        await click("Sign Out");
        await page.locator("dialog").getByText("Cancel").click();
        await trigger.click();
        await click("Sign Out");
        await click("Confirm sign out");
        await page.waitForSelector(".access");
      }

      async function pick(label, value) {
        await page
          .locator('button.dpTrigger[aria-label="' + label + '"]')
          .click();
        await page.locator('.dpList [data-value="' + value + '"]').click();
        await page.locator(".dpPanel").waitFor({ state: "detached" });
      }
      async function login(id) {
        if (id !== "admin") {
          await click("Employee");
          await pick("Account", id);
        }
        await page.fill("[name=password]", id + "123");
        await click("Sign in");
      }

      await click("Sign in");
      await page.getByRole("alert").waitFor();
      await click("Employee");
      assert.equal(await page.getByRole("alert").count(), 0);
      assert.equal(
        await page.locator("#account").getAttribute("data-value"),
        "rahul",
      );
      await pick("Account", "priya");
      await page.locator(".quick button").first().click();
      assert.equal(
        await page.locator("#account").getAttribute("data-value"),
        "admin",
      );
      assert.equal(await page.locator("#password").inputValue(), "admin123");
      await page.fill("[name=password]", "wrong");
      await click("Show password");
      await click("Hide password");
      await click("Sign in");
      await page.getByText("Incorrect demo password.").waitFor();

      assert.equal(await page.locator(".wipe,aside").count(), 0);
      await login("admin");
      await page.getByText("Welcome back, Ananya Iyer").waitFor();
      await page.locator(".centerBrand").waitFor();
      await page.locator(".wipe").waitFor({ state: "detached" });

      await page.waitForSelector("aside");

      assert.equal(await page.locator("tbody tr").count(), 5);
      await page.locator(".tiles button").nth(2).click();
      await page.getByText("Pending Reviews (13)").waitFor();
      await click("Dashboard");
      await page.locator("th button").first().click();
      await page.locator("tbody tr").first().getByText("Aisha Khan").waitFor();
      assert(
        (await page.locator("tbody tr").first().innerText()).includes("Aisha"),
      );
      await page.locator("th button").first().click();
      await page.locator("th button").nth(1).click();
      await click("Next");
      await click("Previous");
      await click("Rows per page");
      await page.getByRole("option", { name: "20 per page" }).click();
      await page.locator("tbody tr").nth(19).waitFor();
      assert.equal(await page.locator("tbody tr").count(), 20);
      await pick("Trend range", "12");
      await page.locator(".donut button").first().click();
      assert.equal(await page.locator("tbody tr").count(), 7);
      await click("Dashboard");
      await page
        .locator(".departments button")
        .filter({ hasText: "Engineering" })
        .click();
      assert.equal(await page.locator("tbody tr").count(), 4);
      await page
        .locator("button[aria-label='Actions for Rahul Sharma']")
        .click();
      await click("View Profile");
      await click("Open reviews");
      await page.keyboard.press("Escape");
      await page.locator(".staffDrawer").waitFor({ state: "detached" });
      await click("Employees");

      await click("Rahul Sharma");
      await page.getByRole("dialog").waitFor();
      await click("Close drawer");
      await page.locator(".staffDrawer").waitFor({ state: "detached" });
      await page.getByLabel("Select Rahul Sharma").check();
      await page.getByText("1 selected").waitFor();
      await click("Clear selection");
      await page.locator(".tools .choiceTrigger").click();
      await page.getByRole("option", { name: "Engineering" }).click();
      await page.locator(".filterChips button").first().click();
      await page.fill("input[type=search]", "Rahul");
      await page.locator(".filterChips").getByText("Rahul").waitFor();
      await page.locator(".tools button").nth(2).click();
      await page.getByText("No matching employees.").waitFor();
      await page.locator(".tools button").nth(1).click();
      await page
        .locator("tbody .identity>button:not(.moreTrigger)")
        .first()
        .click();
      assert(
        await page.getByRole("button", { name: "Submit Review" }).isDisabled(),
      );
      await click("Cancel");
      await click("Reviews");

      await click("Choose employee");
      await page.fill('[aria-label="Find employee"]', "Priya");
      await page.locator(".dpList button").first().click();

      await page.getByText("Manager feedback", { exact: true }).waitFor();
      await click("Reports & Insights");
      const starter = await page
        .getByLabel("Review month", { exact: true })
        .getAttribute("data-value");
      await click("Review month");
      await page.getByLabel("Year", { exact: true }).fill("2020");
      await page.locator('[data-value="2020-01"]').click();
      await page.getByText("No reviews in this period.").waitFor();
      await click("Dashboard");
      await click("Review month");
      await page.getByLabel("Year", { exact: true }).fill(starter.slice(0, 4));
      await page.locator('.dpList [data-value="' + starter + '"]').click();
      await click("Toggle theme");
      await click("Toggle theme");
      await click("Toggle sidebar");
      await click("Toggle sidebar");
      await click("AI Performance Coach");
      await page.getByText("Review evidence").waitFor();

      await click("Reviews");
      await click("View Full History");
      await click("Close history");
      await click("Back to Reviews");
      await page.locator(".reviewIndex button").first().click();
      await page.getByText("Incomplete", { exact: true }).waitFor();
      await page
        .locator("fieldset")
        .first()
        .getByRole("button", { name: /^5 -/ })
        .click();
      page.once("dialog", (d) => d.dismiss());
      await click("Employees");
      await page.waitForSelector(".reviewEditor");
      page.once("dialog", (d) => d.accept());
      await click("Feedback Assistant");
      await page.waitForSelector("textarea");
      await click("Dashboard");
      await click("Employees");
      await click("Write Review");
      await page.waitForSelector("fieldset");
      for (const f of await page.locator("fieldset").all())
        await f.getByRole("button", { name: /^4 -/ }).click();
      await page.fill("textarea", "Unique handoff feedback");
      if (ai) {
        await click("AI Feedback Assistant");
        await click("Improve Feedback");
        await page.getByText("Approve wording").waitFor();
        assert(
          await page
            .getByRole("button", { name: "Submit Review" })
            .isDisabled(),
        );
        assert.equal(
          await page.locator("textarea").last().inputValue(),
          "Unique handoff feedback revised",
        );
        await page.locator("textarea").last().fill("Unique handoff feedback");
        await click("Approve wording");
      }

      if (!ai) {
        await page.evaluate(() => {
          window.originalSet = Storage.prototype.setItem;
          Storage.prototype.setItem = function () {
            throw Error("Storage unavailable");
          };
        });
        await click("Submit Review");
        await click("Confirm submission");
        await page
          .locator(".staffDrawer")
          .getByText("Storage unavailable")
          .waitFor();
        assert.equal(
          await page.locator("textarea").inputValue(),
          "Unique handoff feedback",
        );
        await page.evaluate(() => {
          Storage.prototype.setItem = window.originalSet;
        });
      }
      await click("Submit Review");
      await click("Confirm submission");

      await page.locator(".staffDrawer").waitFor({ state: "detached" });
      await page
        .locator("tbody tr")
        .filter({ hasText: "Rahul Sharma" })
        .getByText("Completed")
        .waitFor();
      await page
        .locator("tbody tr")
        .filter({ hasText: "Rahul Sharma" })
        .getByText("View Review")
        .click();
      if (ai) {
        await page.getByText("Generated summary 1").waitFor();
        assert.equal(inputs[0].prior.length, 3);
      }
      assert.equal(await page.locator("textarea").count(), 0);
      await click("Close drawer");
      await page.locator(".staffDrawer").waitFor({ state: "detached" });

      await click("Reviews");
      await page.locator(".reviewEditor").waitFor();
      for (const f of await page.locator(".reviewEditor fieldset").all())
        await f.getByRole("button", { name: /^4 -/ }).click();
      await page
        .locator("fieldset")
        .last()
        .getByRole("button", { name: /^5 -/ })
        .click();
      await page.getByText("4.33 / 5", { exact: true }).last().waitFor();
      await page.fill(".reviewEditor textarea", "Timeline check");
      await click("Submit Review");
      await click("Keep editing");
      await page.evaluate(() => {
        window.saveGate = new Promise(
          (resolve) => (window.releaseSave = resolve),
        );
      });
      await click("Submit Review");
      await click("Confirm submission");

      await page.locator(".reviewConfirm .spin").waitFor();
      assert.equal(await page.locator(".savedNotice").count(), 0);
      assert.equal(await page.locator(".monthHeading .pending").count(), 1);
      assert(await page.locator(".reviewConfirm .primary").isDisabled());
      await page.keyboard.press("Escape");
      await page.locator(".reviewConfirm").waitFor();
      await page.evaluate(() => {
        window.releaseSave();
        window.saveGate = null;
      });
      await page.locator(".staffDrawer").getByText("Timeline check").waitFor();
      await page.locator(".monthHeading .done").waitFor();
      assert(
        (await page.locator(".pastRow").first().innerText()).includes("4.33"),
      );
      await click("Close history");
      await page.locator(".staffDrawer").waitFor({ state: "detached" });
      await signOut();
      await page.reload();
      await page.setViewportSize({ width: 375, height: 800 });

      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await page.locator(".quick button").last().click();
      assert.equal(await page.locator("#password").inputValue(), "rahul123");
      await click("Sign in");
      await page.getByText("Welcome back, Rahul Sharma").waitFor();

      await page.getByText("Unique handoff feedback").waitFor();
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await click("My Reviews");
      await page.locator("tbody button").first().click();
      if (ai) {
        await page.getByText("Generated summary 1").waitFor();
        await click("Regenerate Insights");
        await page.getByText("Generated summary 3").waitFor();
        await click("Regenerate Insights");
        await page.getByText(/Previous coaching retained/).waitFor();
        await page.getByText("Generated summary 3").waitFor();
      } else await page.getByText(/Score-based tips/).waitFor();
      await page.locator("button[aria-label=Review]").click();
      await page.locator(".dpList button").nth(1).click();
      await page.getByText(/Score-based tips/).waitFor();
      if (ai) {
        await click("Generate Insights");
        await page.getByText("Generated summary 5").waitFor();
      }
      await click("Dashboard");
      await click("AI Performance Coach");
      await click("AI Insights");
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await signOut();

      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      await login("priya");
      await page.waitForSelector("aside");
      assert.equal(await page.locator(".wipe").count(), 0);

      await page.waitForSelector("article");
      assert.equal(await page.getByText("Unique handoff feedback").count(), 0);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
      await server.close();
    }
  });
