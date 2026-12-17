import { team } from "../domain/team.js";
import { monthAt } from "../domain/reviews.js";
const samples = team.flatMap(({ id }, i) =>
  [1, 2, 3, ...(i % 3 === 1 ? [0] : [])].map((j) => ({
    employee_id: id,
    month: monthAt(j),
    scores: [4 + ((i + j) % 2), 5, 3 + ((i + j) % 3)],
    feedback: [
      "Your handover notes helped the team meet its deadline. Keep documenting decisions as you go.",
      "You caught two issues before delivery. Share your checklist during the next team meeting.",
      "Thanks for keeping the rollout on schedule. Flag dependencies earlier next time.",
      "Your weekly updates made priorities clear. Include a short risk summary next month.",
    ][j],
  })),
);
const local = () =>
  JSON.parse(localStorage.getItem("crystal-reviews") || "null") ?? samples;
export function signIn(id, password) {
  if (password !== id + "123") throw Error("Incorrect demo password.");
  return local().filter((row) => id === "admin" || row.employee_id === id);
}
export function insert(review) {
  const rows = local();
  if (
    rows.some(
      (row) =>
        row.month === review.month && row.employee_id === review.employee_id,
    )
  )
    throw Error("Already reviewed. Sign in again to refresh.");
  localStorage.setItem("crystal-reviews", JSON.stringify([...rows, review]));
  return review;
}

export async function requestCoach({ employee_id, month, scores, feedback }) {
  const prior = local()
    .filter((r) => r.employee_id === employee_id && r.month < month)
    .sort((a, b) => b.month.localeCompare(a.month))
    .slice(0, 5)
    .map(({ month, scores }) => ({ month, scores }));
  const res = await fetch("/api/coach", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ month, scores, feedback, prior }),
  });
  if (!res.ok) throw Error();
  const coach = await res.json();
  localStorage.setItem(
    "crystal-reviews",
    JSON.stringify(
      local().map((r) =>
        r.employee_id === employee_id && r.month === month
          ? { ...r, coach }
          : r,
      ),
    ),
  );
  return coach;
}

export function preflight(id, month) {
  if (!team.some((p) => p.id === id)) throw Error("Employee unavailable.");
  if (local().some((r) => r.employee_id === id && r.month === month))
    throw Error("Already reviewed. Sign in again to refresh.");
}
