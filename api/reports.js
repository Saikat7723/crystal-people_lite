import { createClient } from "@supabase/supabase-js";
import { analyze, period, tablePage } from "../src/domain/report.js";
import { teamInsights } from "../server/gemini.js";
export async function authorizedReport(db, token, f) {
  if (!token) throw Error("Unauthorized");
  const { data, error } = await db.auth.getUser(token);
  if (error || data.user?.app_metadata?.staff_id !== "admin")
    throw Error("Unauthorized");
  const { before } = period(f);
  const staff = await db
    .from("staff")
    .select("id,name,dept")
    .eq("manager_id", "admin")
    .order("id");
  if (staff.error) throw staff.error;
  const roster = staff.data;
  const ids = roster
    .filter(
      (p) =>
        (!f.employee || p.id === f.employee) && (!f.dept || p.dept === f.dept),
    )
    .map((p) => p.id);
  const rows = [];
  if (ids.length)
    for (let offset = 0; ; offset += 500) {
      const result = await db
        .from("performance_reviews")
        .select("employee_id,month,scores,feedback")
        .in("employee_id", ids)
        .gte("month", before)
        .lte("month", f.end)
        .order("month")
        .order("employee_id")
        .range(offset, offset + 499);
      if (result.error) throw result.error;
      rows.push(...result.data);
      if (result.data.length < 500) break;
    }
  return {
    ...analyze(roster, rows, f),
    roster,
    source: rows.map(({ employee_id, month, scores }) => ({
      employee_id,
      month,
      scores,
    })),
  };
}
export default function handler(req, res) {
  return handleReports(req, res, process.env);
}
export async function handleReports(req, res, env) {
  if (req.method !== "POST") return res.status(405).end();
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(403).end();
  try {
    const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false },
    });
    const { filters, action, table } = req.body;
    const report = await authorizedReport(db, token, filters);
    if (action === "insights")
      return res.json({
        ...(await teamInsights(report, env)),
        version: report.version,
      });
    if (action === "table")
      return res.json({
        ...tablePage(report.records, table),
        version: report.version,
      });
    return res.json(report);
  } catch (e) {
    return res
      .status(e.message === "Unauthorized" ? 403 : e.status === 429 ? 429 : 502)
      .end();
  }
}
