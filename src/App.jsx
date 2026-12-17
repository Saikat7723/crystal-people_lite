import { Dropdown, Select } from "./components/Dropdown.jsx";
import {
  AccountProvider,
  AccountButton,
  useAccount,
} from "./components/Account.jsx";
import React, { useState } from "react";
import {
  LogOut,
  House,
  Users,
  ClipboardPenLine,
  ChartColumn,
  Sparkles,
  Clock,
  Star,
  CircleCheck,
  TrendingUp,
  CalendarDays,
  Plus,
} from "lucide-react";
import { manager, labels } from "./domain/team.js";
import { currentMonth, formatMonth, averageScore } from "./domain/reviews.js";
import { connected } from "./services/index.js";
import { useReviews } from "./hooks/useReviews.js";
import { Avatar, Brand } from "./components/Identity.jsx";

import ReviewCard from "./components/ReviewCard.jsx";
import Manager from "./components/Manager.jsx";
import Login from "./components/Login.jsx";

import TransitionProvider, {
  Entrance,
} from "./components/TransitionProvider.jsx";
export default function App() {
  const s = useReviews();
  return (
    <TransitionProvider
      session={s}
      dashboard={
        s.user && (
          <AccountProvider session={s}>
            {s.user.id === manager.id ? <Manager {...s} /> : <Portal {...s} />}
          </AccountProvider>
        )
      }
      login={<Login {...s} onLogin={s.login} />}
    />
  );
}
const mean = (rows) =>
  rows.length
    ? (
        rows.flatMap((r) => r.scores).reduce((a, b) => a + b, 0) /
        (rows.length * 3)
      ).toFixed(2)
    : "—";
const short = (m) => formatMonth(m).slice(0, 3) + " " + m.slice(0, 4);
function Stats({ items }) {
  return (
    <div className="tiles">
      {items.map(([Icon, value, label], index) => (
        <Entrance as="article" delay={index * 0.06} key={label}>
          <Icon />
          <div>
            <h3>{value}</h3>
            <p>{label}</p>
          </div>
        </Entrance>
      ))}
    </div>
  );
}
const colors = ["#106afa", "#0ca465", "#8539df"];
function Trend({ rows }) {
  const data = rows.slice(0, 6).reverse();
  const x = (i) =>
    data.length === 1 ? 250 : 42 + (i * 424) / (data.length - 1);
  const y = (n) => 222 - 40 * n;
  return (
    <Entrance as="article" delay={0.24}>
      <h3>Performance Trend</h3>
      <svg
        className="plot"
        viewBox="0 0 510 230"
        role="img"
        aria-label="Last six available reviews by category"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <g key={n}>
            <text x="8" y={y(n) + 5}>
              {n}
            </text>
            <path d={`M32 ${y(n)}H485`} stroke="#e4eaf4" />
          </g>
        ))}
        {data.map((r, i) => (
          <text key={r.month} x={x(i)} y="211" textAnchor="middle">
            {short(r.month).slice(0, 3)} ’{r.month.slice(2, 4)}
          </text>
        ))}
        {labels.map((l, k) => (
          <g key={l} fill={colors[k]}>
            <polyline
              points={data.map((r, i) => x(i) + "," + y(r.scores[k])).join(" ")}
              fill="none"
              stroke={colors[k]}
              strokeWidth="3"
            />
            {data.map((r, i) => (
              <circle key={r.month} cx={x(i)} cy={y(r.scores[k])} r="5">
                <title>
                  {short(r.month)} · {l} {r.scores[k]}
                </title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
      <div className="flex justify-center gap-3 flex-wrap text-xs">
        {labels.map((l, i) => (
          <b key={l} style={{ color: colors[i] }}>
            ● {l}
          </b>
        ))}
      </div>
    </Entrance>
  );
}
function Portal({
  user,
  rows,
  busy,
  message,
  setMessage,
  logout,
  save,
  regenerate,
}) {
  const [page, setPage] = useState("Dashboard"),
    [month, setMonth] = useState(currentMonth);
  const person = user;
  const nav = [
    [House, "Dashboard"],
    [ClipboardPenLine, "My Reviews"],
    [Sparkles, "AI Insights"],
  ];
  const monthly = rows.filter((r) => r.month === month);
  const at = (p) => monthly.find((r) => r.employee_id === p.id);
  const history = (p) =>
    rows
      .filter((r) => r.employee_id === p.id)
      .sort((a, b) => b.month.localeCompare(a.month));
  const mine = history(person),
    latest = mine[0],
    selected = at(person);
  function go(name) {
    window.scrollTo(0, 0);
    setPage(name);
    setMessage("");
  }
  function open(p, m = month) {
    setMonth(m);
    go("AI Insights");
  }
  const title =
    page === "Dashboard"
      ? "My Performance Dashboard"
      : {
          Reviews: "Monthly Performance Review",
          "My Reviews": "My Performance History",
          "AI Insights": "AI Performance Coach",
          Reports: "Team Reports",
        }[page] || page;
  const delta =
    mine.length > 1
      ? (
          latest.scores.reduce((sum, n, i) => sum + n - mine[1].scores[i], 0) /
          3
        ).toFixed(2)
      : null;

  return (
    <div className={"shell employee " + (useAccount().night ? "night" : "")}>
      <Entrance as="aside" from="left">
        <Brand />
        <small>Employee Portal</small>
        <nav>
          {nav.map(([Icon, name]) => (
            <button
              key={name}
              disabled={busy}
              aria-current={page === name ? "page" : undefined}
              onClick={() => go(name)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <footer>
          <AccountButton />
        </footer>
      </Entrance>
      <main className="content">
        <Entrance className="bar" from="top">
          <div>
            <h2 tabIndex={-1} className="outline-none">
              {title}
            </h2>
            <p>Your monthly ratings, feedback and progress over time.</p>
          </div>
          {page === "AI Insights" && latest ? (
            <Select
              disabled={busy}
              aria-label="Review"
              value={selected?.month || latest.month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {mine.map((r) => (
                <option key={r.month} value={r.month}>
                  {formatMonth(r.month)}
                </option>
              ))}
            </Select>
          ) : null}
        </Entrance>
        {message && <p role="status">{message}</p>}
        {!latest ? (
          <article>No reviews yet.</article>
        ) : page === "Dashboard" ? (
          <>
            <Stats
              items={[
                [
                  Star,
                  averageScore(latest) + " / 5",
                  "Latest · " + short(latest.month),
                ],
                [
                  TrendingUp,
                  delta > 0 ? "+" + delta : (delta ?? "—"),
                  delta ? "vs. " + short(mine[1].month) : "Previous review",
                ],
                [
                  ChartColumn,
                  mean(mine.slice(0, 3)) + " / 5",
                  "Recent average (" + Math.min(3, mine.length) + ")",
                ],
                [CalendarDays, mine.length, "Reviews Completed"],
              ]}
            />
            <div className="split personal">
              <Trend rows={mine} />
              <Entrance as="article" delay={0.3}>
                <h3>Latest Feedback</h3>
                <p>{formatMonth(latest.month)}</p>
                <div className="my-6 whitespace-pre-wrap">
                  {latest.feedback}
                </div>
                <p>— {manager.name} (Manager)</p>
                <button
                  className="primary"
                  onClick={() => open(user, latest.month)}
                >
                  <Sparkles />
                  AI Performance Coach
                </button>
              </Entrance>
            </div>
          </>
        ) : page === "My Reviews" ? (
          <article>
            <h3>Overall average · {mean(mine)} / 5</h3>
            <div className="scroll mt-5">
              <table>
                <thead>
                  <tr>
                    {["Month", ...labels, "Overall", "Feedback"].map((l) => (
                      <th key={l}>{l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {mine.map((r) => (
                    <tr key={r.month}>
                      <td>{short(r.month)}</td>
                      {r.scores.map((n, i) => (
                        <td key={i}>{n}</td>
                      ))}
                      <td>{averageScore(r)}</td>
                      <td>
                        <button onClick={() => open(user, r.month)}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ) : (
          <div className="split">
            <article>
              <Avatar p={user} />
              <h3>{user.name}</h3>
              <p>{user.dept}</p>
              <h3 className="mt-6">{mine.length} reviews</h3>
              <p>Overall average · {mean(mine)} / 5</p>
            </article>
            <ReviewCard review={selected || latest} {...{ busy, regenerate }} />
          </div>
        )}
        <p>
          {connected ? "Connected demo" : "Local demo · Saved in this browser"}
        </p>
      </main>
    </div>
  );
}
