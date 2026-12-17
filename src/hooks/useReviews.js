import { useState } from "react";
import { reviews, connected } from "../services/index.js";
import { users, team } from "../domain/team.js";
import { formatMonth } from "../domain/reviews.js";
export function useReviews() {
  const [staff, setStaff] = useState(team),
    [fetching, loading] = useState(false);
  const [user, setUser] = useState(null),
    [rows, setRows] = useState([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function run(operation) {
    setBusy(true);
    setMessage("");
    try {
      await operation();
      return true;
    } catch (error) {
      setMessage(error.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  const login = (id, password) =>
    run(async () => {
      const data = await reviews.signIn(id, password);
      if (connected) {
        setStaff(data.team);
        setRows(data.rows);
        setUser(data.profile);
      } else {
        setStaff(team);
        setRows(data);
        setUser(users.find((p) => p.id === id));
      }
    });
  const logout = () =>
    run(async () => {
      await reviews.signOut?.();
      setStaff([]);
      setUser(null);
      setRows([]);
    });

  const canCoach = connected || import.meta.env.VITE_LOCAL_COACH;
  async function analyze(row, refresh) {
    setMessage(
      refresh ? "Preparing coaching..." : "Review saved. Preparing coaching...",
    );
    try {
      const coach = await reviews.requestCoach(row, refresh);
      setRows((prev) =>
        prev.map((r) =>
          r.employee_id === row.employee_id && r.month === row.month
            ? { ...r, coach }
            : r,
        ),
      );
      setMessage(refresh ? "Coaching updated." : "Review and coaching saved.");
    } catch {
      setMessage(
        (refresh ? "" : "Review saved. ") +
          "AI unavailable. " +
          (row.coach
            ? "Previous coaching retained."
            : "Showing score-based tips."),
      );
    }
  }
  const regenerate = canCoach ? (row) => run(() => analyze(row, true)) : null;
  const save = (review, onSaved) =>
    run(async () => {
      const saved = await reviews.insert(review);
      setRows((prev) => [...prev, saved]);
      onSaved?.(saved);
      if (canCoach) await analyze(saved, false);
      else setMessage("Review saved for " + formatMonth(saved.month));
    });
  const reload = connected
    ? () =>
        run(async () => {
          loading(true);
          try {
            const data = await reviews.load(user.id);
            setRows(data.rows);
            setStaff(data.team);
            setUser(data.profile);
          } finally {
            loading(false);
          }
        })
    : null;
  return {
    staff,
    fetching,
    reload,
    user,
    rows,
    busy,
    message,
    setMessage,
    login,
    logout,
    save,
    regenerate,
  };
}
