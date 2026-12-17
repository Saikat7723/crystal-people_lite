import { createClient } from "@supabase/supabase-js";
import { email } from "../domain/team.js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
const db =
  url && key
    ? createClient(url, key, { auth: { persistSession: false } })
    : null;
export const connected = Boolean(db);
export async function signOut() {
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) throw error;
}
export async function signIn(id, password) {
  const { data, error } = await db.auth.signInWithPassword({
    email: email(id),
    password,
  });
  if (error || data.user.app_metadata.staff_id !== id)
    throw Error("Check your sign-in details or account setup.");
  return load(id, data.user);
}
export async function load(id, identity) {
  const account = identity ?? (await db.auth.getUser()).data.user;
  if (account?.app_metadata?.staff_id !== id)
    throw Error("Please sign in again.");
  const staff = await db.from("staff").select("*").order("id");
  if (staff.error)
    throw Error("Unable to load staff. Check the connection and retry.");
  const { data: record } = await db
    .from("staff")
    .select("*")
    .eq("id", id)
    .single();
  const profile = record && {
    ...record,
    email: account.email,
    avatar_url:
      record.avatar_url ||
      account.user_metadata?.avatar_url ||
      account.user_metadata?.picture,
  };
  if (!profile)
    throw Error("Profile unavailable. Check the staff migration and retry.");
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    const result = await db
      .from("performance_reviews")
      .select()
      .order("id")
      .range(offset, offset + 499);
    if (result.error)
      throw Error("Could not load reviews. Check database setup.");
    rows.push(...result.data);
    if (result.data.length < 500) break;
  }
  return { profile, team: staff.data.filter((p) => p.manager_id === id), rows };
}
export async function insert(review) {
  const { data, error } = await db
    .from("performance_reviews")
    .insert(review)
    .select()
    .single();
  if (error)
    throw Error(
      error.code === "23505"
        ? "Already reviewed. Sign in again to refresh."
        : error.message || "Save failed. Check your connection and retry.",
    );
  return data;
}
export async function requestCoach({ id }, refresh) {
  const token = (await db.auth.getSession()).data.session.access_token;
  const res = await fetch("/api/coach", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ id, refresh }),
  });
  if (!res.ok) throw Error();
  return res.json();
}

export async function requestCoachProfile(employeeId, filters) {
  const token = (await db.auth.getSession()).data.session?.access_token;
  const response = await fetch("/api/coach", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action: "profile", employeeId, filters }),
    signal: AbortSignal.timeout(24000),
  });
  if (!response.ok)
    throw Error(
      response.status === 429
        ? "Rate limit reached. Try again later."
        : "Coach unavailable. Try again or review the evidence manually.",
    );
  return response.json();
}

export async function suggest(text, scores, task) {
  const headers = { "Content-Type": "application/json" };
  if (db)
    headers.Authorization =
      "Bearer " + (await db.auth.getSession()).data.session.access_token;
  const r = await fetch("/api/coach", {
    method: "POST",
    headers,
    body: JSON.stringify({ action: "feedback", text, scores, task }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok)
    throw Error(
      r.status === 429
        ? "Rate limit reached. Retry later."
        : "Suggestion unavailable. Retry or continue manually.",
    );
  const result = await r.json();
  if (!result.draft) throw Error();
  return result;
}

export async function preflight(id, month) {
  const { data, error } = await db.auth.getUser();
  if (error || data.user?.app_metadata?.staff_id !== "admin")
    throw Error("Manager authorization failed. Sign in again.");
  const member = await db
    .from("staff")
    .select("id")
    .eq("id", id)
    .eq("manager_id", "admin")
    .maybeSingle();
  if (member.error || !member.data)
    throw Error("Employee unavailable. Refresh your team and retry.");
  const result = await db
    .from("performance_reviews")
    .select("id")
    .eq("employee_id", id)
    .eq("month", month)
    .maybeSingle();
  if (result.error)
    throw Error("Unable to verify review status. Check your connection.");
  if (result.data)
    throw Error("Already reviewed. Refresh the team to view the final review.");
}

export async function getReport(filters, action = "report", table, signal) {
  const token = (await db.auth.getSession()).data.session?.access_token;
  if (!token) throw Error("Sign in again to access reports.");
  const r = await fetch("/api/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ filters, action, table }),
    signal: signal || AbortSignal.timeout(24000),
  });
  if (!r.ok)
    throw Error(
      r.status === 403
        ? "Reporting access denied."
        : r.status === 429
          ? "Request limit reached. Retry later."
          : "Request failed. Check your connection and service configuration.",
    );
  return r.json();
}
