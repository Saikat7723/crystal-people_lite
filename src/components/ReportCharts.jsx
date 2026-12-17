import React, { useState } from "react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  LabelList,
} from "recharts";
import { motion, useReducedMotion } from "motion/react";
import {
  ChartNoAxesCombined,
  TrendingUp,
  Star,
  Users,
  ChartColumn,
  Network,
  Table2,
  Grid2x2,
} from "lucide-react";
import { Count, short } from "./Insights.jsx";
import { areas, delta, fmt, pct } from "../domain/report.js";
const hues = ["#1374ed", "#0ca275", "#8446dd", "#284288"];
const bins = ["#f29899", "#fbb56b", "#ffcf67", "#639ff7", "#45c6a0"];
export function Title({ icon: Icon, title, children }) {
  return (
    <div className="rTitle">
      <Icon />
      <div>
        <h3>{title}</h3>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}
export function Difference({ n }) {
  return (
    <span className={n > 0 ? "good" : n < 0 ? "bad" : ""}>
      {n == null ? "N/A" : (n > 0 ? "↑ " : n < 0 ? "↓ " : "→ ") + delta(n)}
    </span>
  );
}
export function Summary({ r }) {
  const s = r.summary,
    i = r.filters.dim;
  return (
    <div className="rMetrics">
      {[
        [
          Star,
          "Period Average Performance",
          s.values[i],
          s.reviews + " reviews analyzed",
        ],
        [
          TrendingUp,
          "Performance Change",
          s.change[i],
          s.caution ? "Coverage differs" : "Previous average " + fmt(s.past[i]),
        ],
        [
          ChartNoAxesCombined,
          "Highest-Rated Dimension",
          r.top.map((k) => areas[k]).join(" / ") || "N/A",
          r.top.length ? fmt(s.values[r.top[0]]) + " / 5" : "No ratings",
        ],
        [
          Users,
          "Review Coverage",
          s.coverage,
          s.reviews + " of " + s.slots + " employee-months",
        ],
      ].map(([Icon, label, n, h], k) => (
        <article key={label} style={{ animationDelay: k * 0.05 + "s" }}>
          <Icon />
          <div>
            <p>{label}</p>
            <strong>
              {typeof n === "string" ? (
                n
              ) : n == null ? (
                "N/A"
              ) : (
                <>
                  {k === 1 && n > 0 ? "+" : ""}
                  <Count
                    value={k === 3 ? n * 100 : n}
                    digits={k === 3 ? 0 : 2}
                  />
                  {k === 3 ? "%" : k === 0 ? " / 5" : ""}
                </>
              )}
            </strong>
            <small>{h}</small>
          </div>
        </article>
      ))}
    </div>
  );
}
export function Graphs({ r, range }) {
  const [hide, set] = useState([]),
    reduced = useReducedMotion();
  const keys = r.filters.dim === 3 ? [0, 1, 2, 3] : [r.filters.dim];
  const style = {
    background: "var(--paper)",
    borderRadius: 10,
    border: "1px solid var(--line)",
    fontSize: 12,
  };
  const tick = { fontSize: 11, fill: "var(--muted)" };
  const anim = {
    isAnimationActive: !reduced,
    animationBegin: 0,
    animationDuration: 330,
  };
  return (
    <div className="rPair">
      <article>
        <div className="between">
          <Title icon={TrendingUp} title="Performance Trend">
            {r.summary.reviewed} employees reviewed
          </Title>
          <div className="seg">
            {[3, 6, 12].map((n) => (
              <button
                key={n}
                aria-pressed={r.months.length === n}
                onClick={() => range(n)}
              >
                {n}M
              </button>
            ))}
          </div>
        </div>
        <div className="rChart">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart
              data={r.monthly}
              margin={{ left: 0, right: 20, top: 16 }}
            >
              <defs>
                <linearGradient id="reportFill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#468dff" stopOpacity=".22" />
                  <stop offset="1" stopColor="#468dff" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis
                dataKey="month"
                tickFormatter={short}
                tick={tick}
                tickLine={false}
                axisLine={false}
                minTickGap={14}
              />
              <YAxis
                width={24}
                tick={tick}
                domain={[1, 5]}
                ticks={[1, 2, 3, 4, 5]}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={style}
                formatter={(v) => fmt(v)}
                labelFormatter={(m, p) =>
                  short(m) + " / " + (p[0]?.payload.count ?? 0) + " reviewed"
                }
              />
              {keys.map((k) => {
                const Tag = k === keys.at(-1) ? Area : Line;
                return (
                  <Tag
                    {...anim}
                    key={k}
                    hide={keys.length > 1 && hide.includes(k)}
                    dataKey={String(k)}
                    name={areas[k]}
                    stroke={hues[k]}
                    strokeWidth={2.3}
                    fill={Tag === Area ? "url(#reportFill)" : hues[k]}
                    dot={{ r: 3, fill: "var(--paper)" }}
                  />
                );
              })}
              {!r.summary.caution && r.summary.previousCount > 0 && (
                <Line
                  {...anim}
                  dataKey="previous"
                  name="Prior period"
                  stroke="#8393af"
                  strokeDasharray="4 5"
                  dot={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="rLegend">
          {keys.map((k) => (
            <button
              disabled={keys.length === 1}
              key={k}
              aria-pressed={keys.length === 1 || !hide.includes(k)}
              onClick={() =>
                set(
                  hide.includes(k)
                    ? hide.filter((v) => v !== k)
                    : hide.length === keys.length - 1
                      ? []
                      : [...hide, k],
                )
              }
            >
              <i style={{ background: hues[k] }} />
              {areas[k]}
            </button>
          ))}
          {!r.summary.caution && r.summary.previousCount > 0 && (
            <small>-- Prior period</small>
          )}
        </div>
      </article>
      <article>
        <Title icon={ChartColumn} title="Rating Distribution">
          {r.filters.dim === 3 ? "All dimensions" : areas[r.filters.dim]} ·{" "}
          {r.summary.reviews * r.dimensions.length} ratings
        </Title>
        <div className="rChart">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={r.distribution.map((d, k) => ({ ...d, fill: bins[k] }))}
              margin={{ top: 42, left: 0, right: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis
                tick={tick}
                axisLine={false}
                tickLine={false}
                dataKey="rating"
              />
              <YAxis hide allowDecimals={false} />
              <Tooltip
                contentStyle={style}
                labelFormatter={(v) => r.distribution[v - 1]?.name}
                formatter={(n, _, e) => [
                  n + " (" + pct(e.payload.share) + ")",
                  "Ratings",
                ]}
              />
              <Bar
                {...anim}
                dataKey="count"
                radius={[7, 7, 0, 0]}
                maxBarSize={70}
              >
                <LabelList
                  dataKey="count"
                  content={({ x, y, width, index }) => (
                    <text
                      x={+x + width / 2}
                      y={y - 22}
                      fill="var(--text)"
                      textAnchor="middle"
                      fontSize={11}
                    >
                      {r.distribution[index].count}
                      <tspan x={+x + width / 2} dy="13">
                        {pct(r.distribution[index].share)}
                      </tspan>
                    </text>
                  )}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="binLabels">
          {r.distribution.map((d) => (
            <span key={d.name}>
              {!d.count && <b>0 (0%)</b>}
              {d.name}
            </span>
          ))}
        </div>
      </article>
    </div>
  );
}
export function Comparison({ r, detail }) {
  const { summary: s, filters: f } = r,
    i = f.dim,
    reduced = useReducedMotion();
  return (
    <div className="rPair reverse">
      <article>
        <Title icon={Network} title="Department Performance">
          Reviewed / eligible employees · monthly coverage
        </Title>
        {r.departments.map((d) => (
          <button
            className="deptLine"
            key={d.name}
            onClick={() =>
              detail(
                d.name,
                r.records.filter((a) => a.dept === d.name),
                d,
              )
            }
          >
            <span>
              {d.name}
              <small>
                {d.reviewed} / {d.count} · {pct(d.coverage)}
              </small>
            </span>
            <span className="track">
              {d.values[i] != null && (
                <motion.i
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: d.values[i] / 5 }}
                  transition={{ duration: reduced ? 0 : 0.32 }}
                />
              )}
            </span>
            {fmt(d.values[i])}
            <Difference n={d.change[i]} />
          </button>
        ))}
      </article>
      <article>
        <Title icon={Table2} title="Period Comparison">
          {short(r.before)} – {short(r.until)} vs. {short(f.start)} –{" "}
          {short(f.end)}
        </Title>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {["Dimension", "Previous", "Current", "Change", "Reviews"].map(
                  (t) => (
                    <th key={t}>{t}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {[...r.dimensions, 3].map((k) => (
                <tr key={k}>
                  <td>{areas[k]}</td>
                  <td>{fmt(s.past[k])}</td>
                  <td>{fmt(s.values[k])}</td>
                  <td>
                    <Difference n={s.change[k]} />
                  </td>
                  <td>{s.reviews}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Coverage {pct(s.baseline)} → {pct(s.coverage)}. Changes are withheld
          for gaps above 20 percentage points or missing scores. Overall uses
          all three dimensions.
        </p>
      </article>
    </div>
  );
}
export function Heat({ r, detail }) {
  const [dept, set] = useState(false);
  const groups = dept ? r.departments : r.people;
  return (
    <article>
      <div className="between">
        <Title icon={Grid2x2} title="Performance Heatmap">
          {areas[r.filters.dim]} by month
        </Title>
        <div className="seg">
          {["Employee", "Department"].map((name, i) => (
            <button
              key={name}
              aria-pressed={dept === !!i}
              onClick={() => set(!!i)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="scroll heat">
        <table>
          <thead>
            <tr>
              <th>{dept ? "Department" : "Employee"}</th>
              {r.months.map((m) => (
                <th key={m}>{short(m)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.id || g.name}>
                <td>{g.name}</td>
                {r.months.map((m) => {
                  const list = r.records.filter(
                    (a) =>
                      a.month === m &&
                      (dept ? a.dept === g.name : a.id === g.id),
                  );
                  const n = list.length
                    ? list.reduce((a, b) => a + b.value, 0) / list.length
                    : null;
                  return (
                    <td key={m}>
                      <button
                        disabled={!list.length}
                        aria-label={g.name + " " + short(m) + " " + fmt(n)}
                        style={{
                          background:
                            n == null ? "var(--line)" : bins[Math.round(n) - 1],
                        }}
                        onClick={() => detail(g.name + " · " + short(m), list)}
                      >
                        {n == null ? "—" : fmt(n)}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rLegend">
        Nearest rating{" "}
        {bins.map((c, k) => (
          <span key={c}>
            <i style={{ background: c }} />
            {k + 1}
          </span>
        ))}
        <span>— No review</span>
      </div>
    </article>
  );
}
