import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<style>body{font:15px/1.55 Arial;color:#183348;margin:60px}h1{font-size:38px;letter-spacing:-1px;margin:12px 0}h2{font-size:19px;color:#087665;margin:24px 0 5px}small{letter-spacing:3px}aside{padding:22px;background:#e7f8f1;margin:25px 0}</style>
<small>CRYSTAL GROUP &nbsp; / &nbsp; ENGINEERING OVERVIEW</small>
<h1>Crystal People Lite</h1>
A monthly performance review tool for one manager and twenty employees.
<aside>React + Tailwind &nbsp; → &nbsp; Supabase Auth + PostgreSQL<br>Saved review ID &nbsp; → &nbsp; Vercel function &nbsp; → &nbsp; Gemini &nbsp; → &nbsp; PostgreSQL</aside>
<h2>01 &nbsp; Review workflow</h2>
The manager filters pending reviews by month, chooses a team member and scores output quality, attendance and teamwork. Employees see their own timeline, newest first. The team average includes only submitted reviews.
<h2>02 &nbsp; Storage and access</h2>
A unique employee and month pair prevents duplicate submissions. PostgreSQL validates three integer ratings from 1 to 5 and requires feedback. Each row carries a UUID, creation time and optional coaching JSON. Supabase policies use a staff ID assigned through administrator-controlled account metadata. Employees can read their own rows. The manager can read all rows and insert reviews.
<h2>03 &nbsp; Coaching and failure handling</h2>
After saving, the client sends a review ID and session token to a Vercel function. The function verifies the manager, loads the saved ratings and feedback, and requests a summary, strength, focus and two actions. It checks the response structure before storing it. The private keys stay on the server. If generation fails, the dashboard displays rule-based tips.
<h2>04 &nbsp; Demo boundaries</h2>
Shared logins are for fictional data only. The offline preview uses browser storage and score-based tips. Cloud persistence, database isolation and Gemini require a configured deployment.`);
await page.pdf({
  path: "Technical-Overview.pdf",
  format: "A4",
  printBackground: true,
});
const asset = (ext) =>
  fs.readFileSync(
    "dist/assets/" + fs.readdirSync("dist/assets").find((x) => x.endsWith(ext)),
    "utf8",
  );
const html =
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Crystal People</title><style>' +
  asset(".css") +
  '</style><div id="root"></div><script type="module">' +
  asset(".js").replaceAll("</script", "<\\/script") +
  "</script>";
fs.writeFileSync("Demo.html", html);
await page.goto(new URL("../Demo.html", import.meta.url).href);
page.setDefaultTimeout(8000);
await page.locator(".quick button").last().click();
await page.getByRole("button", { name: "Sign in", exact: true }).click();
await page.getByText("My Performance Dashboard").waitFor();
await page.locator(".wipe").waitFor({ state: "detached" });
await page.locator("footer .acctTrigger").click();
await page.locator(".accountPopup .danger").click();
await page.locator(".confirmLogout").click();
await page.locator(".quick button").first().click();
await page.getByRole("button", { name: "Sign in", exact: true }).click();
await page.locator(".manager tbody").waitFor();
await browser.close();
