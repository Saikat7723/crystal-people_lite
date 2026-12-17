import {
  generateCoach,
  generateProfileCoach,
  polish,
} from "../server/gemini.js";
import { createClient } from "@supabase/supabase-js";
export default async function handler(req, res) {
  return handleCoach(req, res, process.env);
}
export async function handleCoach(req, res, env) {
  if (req.method !== "POST") return res.status(405).end();
  if (!env.GEMINI_API_KEY) return res.status(503).end();
  try {
    const db = createClient(
      env.VITE_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
    );
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const staff =
      token && (await db.auth.getUser(token)).data.user?.app_metadata?.staff_id;
    if (!staff) return res.status(403).end();
    if (req.body.action === "feedback") {
      if (staff !== "admin") return res.status(403).end();
      return res.json(await polish(req.body.text, env, fetch, req.body));
    }
    if (req.body.action === "profile") {
      if (staff !== "admin" && staff !== req.body.employeeId)
        return res.status(403).end();
      const { data: records, error } = await db
        .from("performance_reviews")
        .select("month,scores,feedback")
        .eq("employee_id", req.body.employeeId)
        .order("month", { ascending: false })
        .limit(24);
      if (error) throw error;
      if (!records.length) return res.status(422).end();
      const coach = await generateProfileCoach(
        {
          employeeId: staff === "admin" ? req.body.employeeId : "self",
          records,
        },
        env,
      );
      return res.json({ ...coach, sourceMonths: records.map((r) => r.month) });
    }
    const { data: r } = await db
      .from("performance_reviews")
      .select()
      .eq("id", req.body.id)
      .single();
    if (!r) return res.status(404).end();
    if (staff === "admin") {
      const { data: member } = await db
        .from("staff")
        .select("id")
        .eq("id", r.employee_id)
        .eq("manager_id", staff)
        .single();
      if (!member) return res.status(403).end();
    }
    if (staff !== "admin" && staff !== r.employee_id)
      return res.status(403).end();
    if (r.coach && !req.body.refresh) return res.json(r.coach);
    const { data: prior, error: historyError } = await db
      .from("performance_reviews")
      .select("month,scores")
      .eq("employee_id", r.employee_id)
      .lt("month", r.month)
      .order("month", { ascending: false })
      .limit(5);
    if (historyError) throw historyError;
    const coach = await generateCoach({ ...r, prior }, env);
    const { data, error } = await db
      .from("performance_reviews")
      .update({ coach })
      .eq("id", r.id)

      .select()
      .single();
    if (error) throw error;
    return res.json(data.coach);
  } catch (error) {
    if (error.status === 429) return res.status(429).end();
    if (error.name === "TimeoutError") return res.status(504).end();
    return res.status(502).end();
  }
}
