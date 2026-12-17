import { Dropdown, Select } from "./Dropdown.jsx";
import React, { useRef, useEffect, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import {
  CalendarDays,
  ArrowLeft,
  ArrowRight,
  Mail,
  FileText,
  ChevronDown,
  X,
  CircleCheck,
  Search,
} from "lucide-react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { formatMonth, averageScore } from "../domain/reviews.js";
import { short } from "./Insights.jsx";
import { Avatar } from "./Identity.jsx";
import ReviewForm, { SavedReview } from "./ReviewForm.jsx";
import ReviewCard from "./ReviewCard.jsx";
import "../reviews.css";
function Selector({ team, person, select, disabled }) {
  return (
    <div className="reviewPicker">
      <Dropdown
        label="Choose employee"
        profile
        searchable
        value={person.id}
        options={team.map((p) => [p.id, p.name, p])}
        onChange={select}
        disabled={disabled}
      />
    </div>
  );
}
function Timeline({ history, close }) {
  const ref = useRef(null),
    reduced = useReducedMotion();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <motion.dialog
      className="staffDrawer"
      aria-label="Review history"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.22 }}
    >
      <motion.div
        className="sheet"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: reduced ? 0 : 0.3 }}
      >
        <div className="between">
          <h2>Review History</h2>
          <button aria-label="Close history" onClick={close}>
            <X />
          </button>
        </div>
        {history.map((r) => (
          <article key={r.month}>
            <div className="between">
              <h3>{formatMonth(r.month)}</h3>
              <b>{averageScore(r)} / 5</b>
            </div>
            <p className="reviewText">{r.feedback}</p>
          </article>
        ))}
      </motion.div>
    </motion.dialog>
  );
}
export default function ReviewWorkspace({
  person,
  team,
  rows,
  month,
  user,
  select,
  back,
  busy,
  save,
  dirty,
  regenerate,
  assistant,
}) {
  const [history, show] = useState(null),
    [saved, setSaved] = useState(false);
  const reduced = useReducedMotion();
  const all = rows
    .filter((r) => r.employee_id === person?.id)
    .sort((a, b) => b.month.localeCompare(a.month));
  const prior = all.filter((r) => r.month <= month),
    chart = prior
      .slice(0, 6)
      .reverse()
      .map((r) => ({ month: short(r.month), score: +averageScore(r) }));
  const reveal = (x, delay = 0) => ({
    initial: reduced ? false : { opacity: 0, x, y: 8 },
    animate: { opacity: 1, x: 0, y: 0 },
    transition: { duration: reduced ? 0 : 0.3, delay: reduced ? 0 : delay },
  });
  if (!person)
    return (
      <article>
        No employee record available. Check your team and refresh.
      </article>
    );
  const facts = [
    [
      "Joined",
      person.joining_date &&
        new Date(person.joining_date + "T12:00:00").toLocaleDateString(
          undefined,
          { dateStyle: "medium" },
        ),
    ],
    ["Designation", person.designation],
    ["Reports to", person.manager_id === user.id ? user.name : null],
  ].filter(([, v]) => v);
  return (
    <div className="reviewGrid">
      <motion.article {...reveal(-14)} className="personReview">
        <Selector {...{ team, person, select }} disabled={busy} />
        {!!facts.length && (
          <dl>
            {facts.map(([title, value]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <h3>
          Performance Trend{" "}
          <small>
            {chart.length === 1
              ? "Last review"
              : chart.length
                ? "Last " + chart.length + " reviews"
                : "Previous months"}
          </small>
        </h3>
        {chart.length ? (
          <div className="personPlot">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={chart}
                margin={{ top: 15, left: 0, right: 22, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="reviewBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#247aff" stopOpacity=".25" />
                    <stop offset="1" stopColor="#247aff" stopOpacity=".01" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  tickFormatter={(m) => m.slice(0, 3)}
                  dataKey="month"
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                />
                <YAxis
                  width={22}
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--paper)",
                    borderRadius: 10,
                  }}
                  formatter={(n) => [Number(n).toFixed(2) + " / 5", "Overall"]}
                />
                <Area
                  dataKey="score"
                  stroke="#2374ef"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "white" }}
                  fill="url(#reviewBlue)"
                  animationDuration={320}
                  animationBegin={0}
                  isAnimationActive={!reduced}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No earlier reviews for this employee.</p>
        )}
        <div className="between">
          <h3>Review History</h3>
          {all.length > 0 && (
            <button onClick={() => show(all)}>
              View Full History <ArrowRight />
            </button>
          )}
        </div>
        {prior.slice(0, 5).map((r) => (
          <button className="pastRow" key={r.month} onClick={() => show([r])}>
            {short(r.month)}
            <b>{averageScore(r)} / 5</b>
            <span className="done">Completed</span>
            <FileText />
          </button>
        ))}
        {!all.length && <p>No reviews submitted yet.</p>}
      </motion.article>
      <motion.div {...reveal(14, 0.05)} className="writePanel">
        <article>
          <div className="monthHeading">
            <CalendarDays />
            <h3>Review for {formatMonth(month)}</h3>
            <motion.span
              key={person.status}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduced ? 0 : 0.22 }}
              className={person.review ? "done" : "pending"}
            >
              {person.status}
            </motion.span>
          </div>
          {saved ? (
            <SavedReview
              month={month}
              name={person.name}
              finish={() => {
                setSaved(false);
                show(all);
              }}
            />
          ) : person.review ? (
            <ReviewCard review={person.review} {...{ busy, regenerate }} />
          ) : (
            <ReviewForm
              {...{ person, month, busy, dirty }}
              expanded={assistant}
              cancel={back}
              save={(r) =>
                save(r, () => {
                  dirty.current = false;
                  setSaved(true);
                })
              }
            />
          )}
        </article>
      </motion.div>
      <AnimatePresence>
        {history && <Timeline history={history} close={() => show(null)} />}
      </AnimatePresence>
    </div>
  );
}
