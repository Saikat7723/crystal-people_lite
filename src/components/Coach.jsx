import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Sparkles,
  RefreshCw,
  MessageCircle,
  TrendingUp,
  Target,
  CheckCircle2,
} from "lucide-react";
import { requestCoachProfile, connected } from "../services/supabase.js";
import { avg, short } from "./Insights.jsx";
import { formatMonth } from "../domain/reviews.js";

const questions = [
  "How can I improve my performance?",
  "What are my strongest skills?",
  "How can I improve teamwork?",
  "What should I focus on next month?",
  "How has my performance changed?",
];
export default function Coach({ user, staff, rows }) {
  const reduce = useReducedMotion(),
    manager = user.id === "admin";
  const people = manager ? staff : [user];
  const [id, setId] = useState(people[0]?.id || user.id),
    [period, setPeriod] = useState("all"),
    [answer, setAnswer] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const person = people.find((p) => p.id === id) || people[0] || user;
  const all = rows
    .filter((r) => r.employee_id === person.id)
    .sort((a, b) => b.month.localeCompare(a.month));
  const selected =
    period === "3" ? all.slice(0, 3) : period === "6" ? all.slice(0, 6) : all;
  const metrics = useMemo(
    () => [0, 1, 2].map((i) => avg(selected, i)),
    [selected],
  );
  async function generate() {
    if (!connected) {
      fail(
        "AI Performance Coach requires a connected Supabase and Gemini configuration.",
      );
      return;
    }
    wait(true);
    fail("");
    try {
      setAnswer(
        await requestCoachProfile(person.id, {
          period,
          months: selected.map((r) => r.month),
        }),
      );
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <motion.section
      className="coachPage"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.3 }}
    >
      <div className="coachHead">
        <div>
          <span className="eyebrow">AI PERFORMANCE COACH</span>
          <h2>Personalized performance coaching</h2>
          <p>Evidence-based guidance grounded in submitted reviews.</p>
        </div>
        <button
          className="primary"
          disabled={busy || !selected.length}
          onClick={generate}
        >
          {busy ? (
            <>
              <RefreshCw className="spin" />
              Analyzing reviews...
            </>
          ) : (
            <>
              <Sparkles />
              {answer ? "Regenerate insights" : "Generate AI insights"}
            </>
          )}
        </button>
      </div>
      <div className="coachFilters">
        {manager && (
          <label>
            Employee
            <select
              aria-label="Coach employee"
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                setAnswer(null);
              }}
            >
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.dept}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Review period
          <select
            aria-label="Coach period"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setAnswer(null);
            }}
          >
            <option value="all">All available reviews</option>
            <option value="6">Last 6 reviews</option>
            <option value="3">Last 3 reviews</option>
          </select>
        </label>
        <span>
          {person.name} · {selected.length} reviews analyzed
        </span>
      </div>
      {!selected.length ? (
        <article className="coachEmpty">
          <Sparkles />
          <h3>No reviews available</h3>
          <p>Submit a performance review before generating coaching.</p>
        </article>
      ) : (
        <>
          <div className="coachStats">
            {[
              ["Output Quality", metrics[0]],
              ["Attendance", metrics[1]],
              ["Teamwork", metrics[2]],
            ].map(([name, n]) => (
              <article key={name}>
                <span>{name}</span>
                <strong>
                  {n?.toFixed(2) ?? "N/A"} <small>/ 5</small>
                </strong>
                <progress max="5" value={n || 0} />
              </article>
            ))}
          </div>
          <article className="coachEvidence">
            <div className="between">
              <div>
                <h3>Review evidence</h3>
                <p>Actual monthly scores and feedback used for coaching.</p>
              </div>
              <div className="coachMonths">
                {selected
                  .slice()
                  .reverse()
                  .map((r) => (
                    <span key={r.month}>
                      {short(r.month)} · {avg([r]).toFixed(2)}
                    </span>
                  ))}
              </div>
            </div>
          </article>
          {error && (
            <p role="alert" className="coachError">
              {error}
            </p>
          )}
          {answer ? (
            <div className="coachResults">
              <article className="coachSummary">
                <h3>
                  <Sparkles />
                  Executive summary
                </h3>
                <p>{answer.summary}</p>
                <small>Source reviews: {answer.sourceMonths?.join(", ")}</small>
              </article>
              <div className="coachColumns">
                <article>
                  <h3>Strengths</h3>
                  <ul>
                    {answer.strengths.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </article>
                <article>
                  <h3>Areas to improve</h3>
                  <ul>
                    {answer.improvements.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </article>
                <article>
                  <h3>Performance trend</h3>
                  <p>{answer.trend}</p>
                </article>
              </div>
              <article>
                <h3>
                  <Target />
                  30-day action plan
                </h3>
                <div className="actionGrid">
                  {answer.actions.map((a) => (
                    <div className="coachAction" key={a.title}>
                      <b>{a.title}</b>
                      <small>{a.category}</small>
                      <p>{a.reason}</p>
                      <ol>
                        {a.steps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                      <span>
                        <CheckCircle2 />
                        Success measure: {a.success}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          ) : (
            <article className="coachPrompt">
              <Sparkles />
              <div>
                <h3>Ready to coach {person.name}?</h3>
                <p>
                  Generate insights to identify strengths, development
                  opportunities and measurable next steps from the selected
                  reviews.
                </p>
              </div>
            </article>
          )}
          <article className="coachQuestions">
            <h3>
              <MessageCircle />
              Suggested coaching questions
            </h3>
            <div>
              {questions.map((q) => (
                <button key={q} disabled={!answer || busy} onClick={generate}>
                  {q}
                </button>
              ))}
            </div>
          </article>
        </>
      )}
    </motion.section>
  );
}
