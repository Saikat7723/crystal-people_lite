import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, period, tablePage } from "../src/domain/report.js";
import { authorizedReport } from "../api/reports.js";
import { teamInsights } from "../server/gemini.js";
import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import fs from "node:fs";
const people = [
  { id: "a", name: "Private Person", dept: "Engineering" },
  { id: "b", name: "Other Person", dept: "Design" },
];
const row = (id, m, n) => ({
  employee_id: id,
  month: "2025-0" + m,
  scores: [n, n, 3],
  feedback: "Confidential text",
});
const rows = [row("a", 1, 2), row("a", 3, 5), row("b", 3, 4), row("z", 4, 1)];
const f = { start: "2025-03", end: "2025-04", employee: "", dept: "", dim: 3 };
const r = analyze(people, rows, f);
test("filtered report, coverage, gaps, period boundaries and pagination", () => {
  assert.equal(r.before, "2025-01");
  assert.equal(r.summary.reviews, 2);
  assert.equal(r.summary.values[3], 4);
  assert.equal(r.summary.coverage, 0.5);
  assert.equal(r.summary.change[3], null);
  assert.equal(r.monthly[1][3], null);
  assert.deepEqual(
    r.distribution.map((d) => d.count),
    [0, 0, 2, 2, 2],
  );
  const scoped = analyze(people, rows, { ...f, dim: 0, dept: "Engineering" });
  assert.equal(scoped.summary.change[0], 3);
  assert.equal(scoped.distribution[4].share, 1);
  assert.equal(tablePage(r.records, { query: "Design" }).total, 1);
  assert.throws(() => period({ ...f, end: "2024-01" }));
});
test("rejects a non-manager before any report queries", async () => {
  await assert.rejects(
    authorizedReport(
      {
        auth: {
          getUser: async () => ({
            data: { user: { app_metadata: { staff_id: "a" } } },
          }),
        },
      },
      "employee",
      f,
    ),
    /Unauthorized/,
  );
});
test("team insights omit names, department names and feedback, and reject invented numbers", async () => {
  const call = (text) =>
    teamInsights(r, { GEMINI_API_KEY: "test" }, async (_, opts) => {
      assert(!/Private Person|Engineering|Confidential/.test(opts.body));
      return Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    items: Array.from({ length: 7 }, () => ({ fact: 0, text })),
                  }),
                },
              ],
            },
          },
        ],
      });
    });
  await assert.rejects(call("An unsupported 40%"));
  assert.equal((await call("Discuss the review.")).items.length, 7);
});
test("report controls, heatmap, drawer, filters, real CSV and PDF downloads", async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 1536, height: 1000 },
      deviceScaleFactor: 0.65,
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.setDefaultTimeout(7000);
    await p.goto(new URL("../Demo.html", import.meta.url).href);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.locator(".quick button").first().click();
    await click("Sign in");
    await click("Reports & Insights");
    await p.locator(".heat").waitFor();
    await p.waitForTimeout(600);
    await p.screenshot({ path: "reports-desktop.png", fullPage: true });
    const exportStyle = await p
      .getByRole("button", { name: "Export Report" })
      .evaluate((e) => getComputedStyle(e).backgroundColor);
    assert.notEqual(exportStyle, "rgb(255, 255, 255)");
    await click("Reporting period");
    await p.getByRole("option", { name: "Custom range" }).click();
    await p.locator('.rPick').first().getByRole('button').click();
    await p.getByRole('option').first().waitFor();
    await p.keyboard.press('Escape');
    await click("Reset Filters");
    await click("Performance dimension");
    await p.locator(".dpList").getByText("Attendance").click();
    await click("Apply Filters");
    await p.locator(".rChips").getByText("Attendance").waitFor();
    await click("Reset Filters");
    await p.locator(".reports .seg").last().getByText("Department").click();
    await p.locator(".reports .seg").last().getByText("Employee").click();
    await p.locator(".reports .pager").getByText("Next").click();
    await p.locator(".reports .pager").getByText("Previous").click();
    await p.locator(".reports").getByText("View Details").first().click();
    await click("Close report panel");
    await p.locator(".staffDrawer").waitFor({ state: "detached" });
    await click("3M");
    await p.locator(".rPick [aria-label=Department]").click();
    await p
      .locator(".dpList button")
      .filter({ hasText: "Engineering" })
      .click();
    await click("Apply Filters");
    await p.locator(".deptLine").first().click();
    await click("Close report panel");
    await p.locator(".staffDrawer").waitFor({ state: "detached" });
    await p.locator(".heat button:enabled").first().click();
    await click("Close report panel");
    await p.locator(".staffDrawer").waitFor({ state: "detached" });
    for (const ext of ["csv", "pdf"]) {
      await click("Export Report");
      async function option(name, v) {
        await p
          .locator('.exportModal button[aria-label="' + name + '"]')
          .click();
        await p.locator('.dpList [data-value="' + v + '"]').click();
        await p.locator(".dpPanel").waitFor({ state: "detached" });
      }
      await option("File format", ext);
      if (ext === "csv") {
        await option("Scope", "Employee");
        await option("Employee", "rahul");
      }
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        click("Download"),
      ]);
      const bytes = fs.readFileSync(await d.path());
      if (ext === "csv") {
        assert.match(bytes.toString(), /Rahul Sharma/);
        assert(!bytes.toString().includes("Priya"));
        assert.equal(bytes.toString().split("\n").length, 3);
      } else assert((await PDFDocument.load(bytes)).getPageCount() >= 1);
      await p.locator("dialog").waitFor({ state: "detached" });
    }
    await click("Reset Filters");
    await p.setViewportSize({ width: 375, height: 800 });
    await p.waitForTimeout(500);
    await p.screenshot({ path: "reports-mobile.png", fullPage: true });
    assert(
      await p.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          getComputedStyle(document.querySelector(".heat tbody tr")).display ===
            "table-row",
      ),
    );
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
});
