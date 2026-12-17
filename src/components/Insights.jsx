import { Dropdown, Select } from "./Dropdown.jsx";
import React, { useEffect, useState } from "react";
import {
  ComposedChart,
  Area,
  Line,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Legend,
  PieChart,
  Pie,
} from "recharts";
import { animate, useReducedMotion } from "motion/react";
import { labels } from "../domain/team.js";
import { formatMonth } from "../domain/reviews.js";
export const short = (m) => formatMonth(m).slice(0, 3) + " " + m.slice(0, 4);
export const avg = (rows, i) =>
  rows.length
    ? rows.reduce(
        (a, r) =>
          a +
          (i == null ? r.scores.reduce((s, n) => s + n, 0) / 3 : r.scores[i]),
        0,
      ) / rows.length
    : null;
export function back(m, n) {
  const d = new Date(m + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() - n);
  return d.toISOString().slice(0, 7);
}
export function Count({ value, digits = 0 }) {
  const [current, set] = useState(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || value == null || current == null) {
      set(value);
      return;
    }
    const ctrl = animate(current, value, { duration: 0.3, onUpdate: set });
    return () => ctrl.stop();
  }, [value, reduced]);
  return value == null ? "N/A" : (current ?? value).toFixed(digits);
}
const colors = ["#1673e5", "#0c9964", "#d68312", "#5744ec"];
export function Insights({ month, rows, total, done, filter }) {
  const [range, set] = useState(6);
  const reduced = useReducedMotion();
  const data = Array.from({ length: range }, (_, i) => {
    const key = back(month, range - i - 1),
      list = rows.filter((r) => r.month === key);
    return {
      month: short(key),
      overall: avg(list),
      ...Object.fromEntries(labels.map((l, k) => [l, avg(list, k)])),
    };
  });
  const slices = [
    { name: "Completed", value: done, fill: "#2bac78" },
    { name: "Pending", value: total - done, fill: "#ffd16a" },
  ];
  return (
    <div className="insights">
      <article>
        <div className="between">
          <h3>Team Performance Trend</h3>
          <Select
            aria-label="Trend range"
            value={range}
            onChange={(e) => set(+e.target.value)}
          >
            {[3, 6, 12].map((n) => (
              <option key={n} value={n}>
                {n} months
              </option>
            ))}
          </Select>
        </div>
        <div className="graph">
          {data.some((r) => r.overall != null) ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ComposedChart
                data={data}
                margin={{ top: 10, right: 18, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#675cff" stopOpacity=".22" />
                    <stop offset="1" stopColor="#675cff" stopOpacity=".01" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  dataKey="month"
                  tickFormatter={(m) => m.slice(0, 3)}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  width={24}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--paper)",
                    borderRadius: 10,
                    border: "1px solid var(--line)",
                  }}
                  formatter={(v) => Number(v).toFixed(2) + " / 5"}
                />
                <Legend
                  iconType="circle"
                  iconSize={7}
                  wrapperStyle={{ fontSize: 11 }}
                />
                <Area
                  dataKey="overall"
                  name="Overall Performance"
                  fill="url(#shade)"
                  stroke={colors[3]}
                  strokeWidth={3}
                  dot={{ r: 3, fill: "white" }}
                  animationDuration={450}
                  isAnimationActive={!reduced}
                />
                {labels.map((l, i) => (
                  <Line
                    key={l}
                    dataKey={l}
                    stroke={colors[i]}
                    strokeWidth={1.6}
                    dot={{ r: 2 }}
                    animationDuration={450}
                    isAnimationActive={!reduced}
                  />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <p>No reviews in this period.</p>
          )}
        </div>
      </article>
      <article>
        <h3>
          Review Status <small>{short(month)}</small>
        </h3>
        {total ? (
          <div className="donut">
            <div>
              <PieChart width={154} height={154}>
                <Pie
                  data={slices}
                  dataKey="value"
                  innerRadius={52}
                  outerRadius={74}
                  startAngle={90}
                  endAngle={-270}
                  animationDuration={420}
                  isAnimationActive={!reduced}
                  onClick={(_, i) => filter(slices[i].name)}
                  style={{ cursor: "pointer" }}
                />
              </PieChart>
              <b>
                {total}
                <small>Employees</small>
              </b>
            </div>
            <section>
              {slices.map((s) => (
                <button key={s.name} onClick={() => filter(s.name)}>
                  <i style={{ background: s.fill }} />
                  {s.name}
                  <b>
                    {s.value} ({Math.round((100 * s.value) / total)}%)
                  </b>
                </button>
              ))}
            </section>
          </div>
        ) : (
          <p>No eligible employees.</p>
        )}
      </article>
    </div>
  );
}
export function Departments({ groups, staff, filter }) {
  return (
    <article>
      <h3>Department Performance</h3>
      <div className="departments">
        {groups.map((d) => {
          const records = staff
            .filter((p) => p.dept === d && p.review)
            .map((p) => p.review);
          const n = avg(records);
          return (
            <button key={d} onClick={() => filter(d)}>
              <span>
                {d}
                <small>{records.length} reviewed</small>
              </span>
              <progress value={n ?? 0} max="5" />
              {n?.toFixed(2) ?? "N/A"}
            </button>
          );
        })}
      </div>
    </article>
  );
}
