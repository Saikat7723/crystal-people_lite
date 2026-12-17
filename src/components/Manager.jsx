import { Dropdown, Select } from "./Dropdown.jsx";
import {
  ArrowUp,
  ArrowDown,
  TrendingUp,
  TrendingDown,
  Minus,
  Eye,
  ChevronLeft,
  ChevronRight,
  History,
  UserRound as ProfileIcon,
} from "lucide-react";
import { AccountButton, useAccount } from "./Account.jsx";
import React, { useState, useEffect } from "react";
import {
  EmployeeDrawer,
  Menu,
  Choice,
  Selection,
  ExportRows,
} from "./EmployeeMotion.jsx";
import { X, LoaderCircle } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  House,
  Users,
  ClipboardPenLine,
  ChartColumn,
  Sparkles,
  Pencil,
  PanelLeft,
  Sun,
  Moon,
  ChevronDown,
  LogOut,
  Settings,
  UserRound,
  Search,
  Clock,
  Star,
  CircleCheck,
  Plus,
  Ellipsis,
  RefreshCw,
  ArrowUpDown,
} from "lucide-react";
import { Entrance } from "./TransitionProvider.jsx";
import { Brand, Avatar } from "./Identity.jsx";
import { connected } from "../services/index.js";
import { formatMonth, monthAt } from "../domain/reviews.js";
import { avg, back, short, Count, Insights, Departments } from "./Insights.jsx";
import Reports from "./Reports.jsx";
import ReviewWorkspace from "./ReviewWorkspace.jsx";
import { leaveReview } from "./ReviewForm.jsx";
import { ArrowLeft } from "lucide-react";
import ReviewCard from "./ReviewCard.jsx";
import Coach from "./Coach.jsx";
import "../manager.css";
const pages = [
  ["Dashboard", House],
  ["Employees", Users],
  ["Reviews", ClipboardPenLine],
  ["Reports & Insights", ChartColumn],
  ["AI Performance Coach", Sparkles],
  ["Feedback Assistant", Pencil],
];
const statuses = ["All Employees", "Pending", "Completed"];
function Greeting({ name, month }) {
  const [hour, set] = useState(new Date().getHours());
  useEffect(() => {
    const timer = setInterval(() => set(new Date().getHours()), 10000);
    return () => clearInterval(timer);
  }, []);
  const greeting =
    hour < 5 || hour >= 21
      ? "Welcome back"
      : hour < 12
        ? "Good morning"
        : hour < 17
          ? "Good afternoon"
          : "Good evening";
  const first = name?.trim().split(/\s+/)[0];
  return (
    <>
      <h2 tabIndex={-1}>
        {greeting}
        {first ? ", " + first : ""}! <span aria-hidden="true">&#128075;</span>
      </h2>
      <p>
        Here&rsquo;s your team performance overview for {formatMonth(month)}.
      </p>
    </>
  );
}
const change = (n) =>
  n == null ? "\u2014" : (n > 0 ? "+" : "") + n.toFixed(2);
export default function Manager({
  staff,
  user,
  rows,
  message,
  setMessage,
  busy,
  logout,
  save,
  regenerate,
  reload,
  fetching,
}) {
  const [page, setPage] = useState("Dashboard"),
    [month, setMonth] = useState(() => monthAt(0)),
    [collapsed, collapse] = useState(false),
    [status, setStatus] = useState(statuses[0]),
    [dept, department] = useState(""),
    [query, search] = useState(""),
    [pageNo, jump] = useState(0),
    [limit, size] = useState(5),
    [sort, order] = useState(["", 1]),
    [person, choose] = useState("");
  const reduced = useReducedMotion();
  const [drawer, slide] = useState(null),
    [marked, mark] = useState([]),
    [term, debounce] = useState("");
  const dirty = React.useRef(false);
  const [listing, list] = useState(false);
  const writing =
    (page === "Reviews" || page === "Feedback Assistant") && !listing;
  function allow() {
    return !busy && leaveReview(dirty);
  }
  function backToList() {
    if (allow()) {
      list(true);
      setPage("Reviews");
      setMessage("");
    }
  }
  const employees = page === "Employees";
  useEffect(() => {
    if (!query) {
      debounce("");
      return;
    }
    const timer = setTimeout(() => debounce(query), 150);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    mark([]);
  }, [page, month]);
  const team = staff.map((p) => {
    const history = rows
      .filter((r) => r.employee_id === p.id && r.month <= month)
      .sort((a, b) => b.month.localeCompare(a.month));
    const review = history.find((r) => r.month === month);
    return {
      ...p,
      history,
      review,
      last: history[0]?.month,
      score: review ? avg([review]) : null,
      trend: review && history[1] ? avg([review]) - avg([history[1]]) : null,
      status: review ? "Completed" : "Pending",
    };
  });
  const selected =
    team.find((p) => p.id === person) || (writing && person ? null : team[0]);
  const groups = [...new Set(team.map((p) => p.dept))].sort();
  const total = team.length,
    monthly = team.filter((p) => p.review).map((p) => p.review),
    done = monthly.length;
  const previous = rows.filter(
    (r) =>
      r.month === back(month, 1) && team.some((p) => p.id === r.employee_id),
  );
  const diff = previous.length ? done - previous.length : null;
  const dashboard = page === "Dashboard",
    reports = page === "Reports & Insights",
    directory = dashboard || page === "Employees",
    coach = page === "AI Performance Coach";
  const filtered = team.filter(
    (p) =>
      (!dept || p.dept === dept) &&
      (p.name + " " + p.id + " " + p.dept)
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  );
  const shown = filtered.filter(
    (p) => status === statuses[0] || p.status === status,
  );
  const [key, dir] = sort;
  if (key)
    shown.sort((a, b) =>
      a[key] == null
        ? b[key] == null
          ? 0
          : 1
        : b[key] == null
          ? -1
          : typeof a[key] === "number"
            ? dir * (a[key] - b[key])
            : dir *
              String(a[key]).localeCompare(String(b[key]), "en", {
                numeric: true,
              }),
    );
  const last = Math.max(0, Math.ceil(shown.length / limit) - 1),
    index = Math.min(last, pageNo);
  const visible = shown.slice(index * limit, (index + 1) * limit);
  function go(next) {
    list(false);
    debounce("");
    setPage(next);
    order(["", 1]);
    setMessage("");
    jump(0);
    search("");
    department("");
    setStatus(statuses[0]);
    window.scrollTo(0, 0);
  }
  function filter(s, d = "") {
    go("Employees");
    setStatus(s);
    department(d);
  }
  function open(p, next = "Reviews") {
    if (directory && next !== "AI Performance Coach") {
      setMessage("");
      slide({
        person: p,
        view: next === "Employee Profile" ? "profile" : "review",
      });
      return;
    }
    choose(p?.id || "");
    go(next);
  }
  const pending = team.find((p) => !p.review);
  const cards = [
    [Users, total, "Total Employees", 0],
    [CircleCheck, done, "Reviews Completed", 2, diff],
    [Clock, total - done, "Pending Reviews", 1, diff == null ? null : -diff],
    [
      Star,
      avg(monthly),
      "Average Performance",
      2,
      previous.length && done ? avg(monthly) - avg(previous) : null,
    ],
  ];
  const { night, setMode } = useAccount();
  const toggle = (
    <button
      title="Toggle theme"
      aria-label="Toggle theme"
      onClick={() => setMode(night ? "Light" : "Dark")}
    >
      {night ? <Sun /> : <Moon />}
    </button>
  );
  return (
    <div
      className={
        "manager shell " + (collapsed ? "mini " : "") + (night ? "night" : "")
      }
    >
      <Entrance as="aside" from="left">
        <div className="mark">
          <Brand />
          <span>Performance Management</span>
        </div>
        <nav>
          {pages.map(([n, Icon], i) => (
            <React.Fragment key={n}>
              {i === 4 && <small>AI Tools</small>}
              <button
                title={n}
                aria-label={n}
                aria-current={page === n ? "page" : undefined}
                onClick={() => {
                  if (!allow()) return;
                  if (n === "Feedback Assistant" || n === "Reviews")
                    choose(pending?.id || "");
                  go(n);
                }}
              >
                {page === n && (
                  <motion.i
                    layoutId="nav"
                    transition={{ duration: reduced ? 0 : 0.2 }}
                  />
                )}
                <Icon />
                <span>{n}</span>
              </button>
            </React.Fragment>
          ))}
        </nav>
        <footer>
          <AccountButton />
        </footer>
      </Entrance>
      <div className="workspace">
        <Entrance className="topnav" from="top">
          <button
            aria-label="Toggle sidebar"
            aria-expanded={!collapsed}
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft />
          </button>
          <span>
            Manager /{" "}
            <b>
              {page}
              {writing
                ? selected?.review
                  ? " / View Review"
                  : " / Write Review"
                : ""}
            </b>
          </span>
          <label className="lookup">
            <Search />
            <input
              aria-label="Search employees"
              type="search"
              placeholder="Search name, ID or department"
              value={query}
              onChange={(e) => {
                if (!directory) {
                  if (!allow()) return;
                  go("Employees");
                }
                search(e.target.value);
                jump(0);
              }}
            />
          </label>
          {reload && !reports && (
            <button
              title="Refresh data"
              disabled={busy}
              onClick={() => {
                if (allow()) reload();
              }}
            >
              <RefreshCw />
            </button>
          )}
          {toggle}
          <Dropdown
            month
            label="Review month"
            max={monthAt(0)}
            value={month}
            onChange={(m) => {
              if (!allow()) return;
              setMonth(m);
              jump(0);
              setMessage("");
            }}
          />
          <AccountButton compact />
        </Entrance>
        <main
          key={page}
          className={"content " + (employees ? "employeesPage" : "")}
          aria-busy={fetching}
        >
          {reports ? (
            <Reports {...{ staff, rows, month }} />
          ) : (
            <Entrance className="greet">
              <div>
                {dashboard ? (
                  <Greeting name={user.name} month={month} />
                ) : (
                  <>
                    <h2>
                      {writing
                        ? selected?.review
                          ? "Performance Review"
                          : "Write Performance Review"
                        : page}
                    </h2>
                    {writing && (
                      <p>
                        {selected?.review
                          ? "Submitted ratings and manager feedback are final."
                          : "Provide monthly performance ratings and constructive feedback."}
                      </p>
                    )}
                    {employees && (
                      <p>
                        Manage your team, track review status and write monthly
                        performance reviews.
                      </p>
                    )}
                  </>
                )}
              </div>
              {writing ? (
                <button
                  className="reviewBack"
                  disabled={busy}
                  onClick={backToList}
                >
                  <ArrowLeft />
                  Back to Reviews
                </button>
              ) : (
                <small>
                  {connected ? "Connected" : "Local"} demo &middot; Fictional
                  team
                </small>
              )}
            </Entrance>
          )}
          {message && <p role="status">{message}</p>}
          {fetching && (
            <p role="status">
              <LoaderCircle className="spin" />
              Refreshing team...
            </p>
          )}
          {
            <>
              {directory && (
                <>
                  <div className="tiles">
                    {cards.map(([Icon, n, label, s, delta], i) => (
                      <Entrance as="article" key={label} delay={i * 0.06}>
                        <button
                          title={
                            delta != null
                              ? "Change from " + short(back(month, 1))
                              : label
                          }
                          onClick={() => filter(statuses[s])}
                        >
                          <Icon />
                          {i > 0 && total > 0 && n != null && (
                            <motion.i
                              className="kpiProgress"
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: i === 3 ? n / 5 : n / total }}
                              transition={{ duration: reduced ? 0 : 0.35 }}
                            />
                          )}
                          <div>
                            <h3>
                              <Count value={n} digits={i === 3 ? 2 : 0} />
                              {i === 3 && n != null ? " / 5" : ""}
                            </h3>
                            <p>{label}</p>
                          </div>
                          {delta != null && (
                            <small
                              className={
                                (i === 2 ? -delta : delta) < 0 ? "bad" : "good"
                              }
                            >
                              {delta > 0 ? "+" : ""}
                              {i === 3 ? delta.toFixed(2) : delta}
                            </small>
                          )}
                        </button>
                      </Entrance>
                    ))}
                  </div>
                  {!employees && (
                    <Entrance delay={0.24}>
                      <Insights {...{ month, rows, total, done, filter }} />
                    </Entrance>
                  )}
                </>
              )}
              {directory && (
                <Entrance as="article" className="directory" delay={0.3}>
                  <div className="tools">
                    {statuses.map((s, i) => (
                      <button
                        key={s}
                        aria-pressed={status === s}
                        onClick={() => {
                          setStatus(s);
                          jump(0);
                        }}
                      >
                        {i === 1 ? "Pending Reviews" : s}{" "}
                        <span className="countBadge">
                          (
                          {i
                            ? filtered.filter((p) => p.status === s).length
                            : filtered.length}
                          )
                        </span>
                        {status === s && (
                          <motion.i
                            layoutId="tab"
                            transition={{ duration: reduced ? 0 : 0.25 }}
                          />
                        )}
                      </button>
                    ))}
                    <Choice
                      label="Department"
                      value={dept}
                      options={[
                        ["", "All Departments"],
                        ...groups.map((d) => [d, d]),
                      ]}
                      onChange={(d) => {
                        department(d);
                        jump(0);
                      }}
                    />
                    <button
                      className="primary"
                      disabled={!pending}
                      onClick={() =>
                        open(shown.find((p) => !p.review) || pending)
                      }
                    >
                      <Plus />
                      Write Review
                    </button>
                  </div>
                  {employees && (
                    <div className="selectionTools">
                      <Selection
                        label="Select visible employees"
                        rows={visible}
                        selected={marked}
                        setSelected={mark}
                      />
                      <span>
                        {marked.length
                          ? marked.length + " selected"
                          : "Select page"}
                      </span>
                      {marked.length > 0 && (
                        <button onClick={() => mark([])}>
                          Clear selection
                        </button>
                      )}
                      <ExportRows
                        rows={
                          marked.length
                            ? team.filter((p) => marked.includes(p.id))
                            : shown
                        }
                        month={month}
                      />
                    </div>
                  )}
                  <div className="filterChips">
                    <AnimatePresence>
                      {[
                        [dept, () => department("")],
                        [term, () => search("")],
                        [
                          status === statuses[0] ? "" : status,
                          () => setStatus(statuses[0]),
                        ],
                      ].map(([text, clear], i) =>
                        text ? (
                          <motion.button
                            key={i}
                            initial={{ opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.94 }}
                            onClick={() => {
                              clear();
                              jump(0);
                            }}
                          >
                            {text}
                            <X />
                          </motion.button>
                        ) : null,
                      )}
                    </AnimatePresence>
                  </div>
                  <div
                    className="scroll"
                    style={{ "--rowCount": Math.min(limit, team.length) }}
                  >
                    <table>
                      <thead>
                        <tr>
                          {[
                            ["Employee", "name"],
                            ["Department", "dept"],
                            ["Last Review", "last"],
                            ["Overall Score", "score"],
                            ["Trend", "trend"],
                            ["Status", "status"],
                          ].map(([l, k]) => (
                            <th
                              key={k}
                              aria-sort={
                                key === k
                                  ? dir === 1
                                    ? "ascending"
                                    : "descending"
                                  : "none"
                              }
                            >
                              <button
                                onClick={() => {
                                  order([k, key === k ? -dir : 1]);
                                  jump(0);
                                }}
                              >
                                {l}
                                {key === k ? (
                                  <motion.span
                                    animate={{ rotate: dir === 1 ? 0 : 180 }}
                                  >
                                    <ArrowUp />
                                  </motion.span>
                                ) : (
                                  <ArrowUpDown />
                                )}
                              </button>
                            </th>
                          ))}
                          <th>Action</th>
                        </tr>
                      </thead>
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.tbody
                          key={JSON.stringify([
                            index,
                            limit,
                            dept,
                            status,
                            term,
                            key,
                            dir,
                            month,
                          ])}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: reduced ? 0 : 0.1 }}
                        >
                          {visible.map((p, rowIndex) => (
                            <motion.tr
                              initial={reduced ? false : { opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                delay: Math.min(rowIndex, 5) * 0.024,
                                duration: 0.16,
                              }}
                              key={p.id}
                              data-tone={
                                Array.from(p.id).reduce(
                                  (n, c) => n + c.charCodeAt(0),
                                  0,
                                ) % 6
                              }
                            >
                              <td>
                                <div className="identity">
                                  {employees && (
                                    <Selection
                                      rows={[p]}
                                      label={"Select " + p.name}
                                      selected={marked}
                                      setSelected={mark}
                                    />
                                  )}
                                  <Avatar p={p} />
                                  <b>
                                    <button
                                      className="staffName"
                                      onClick={() =>
                                        open(p, "Employee Profile")
                                      }
                                    >
                                      {p.name}
                                    </button>
                                    <small>ID &middot; {p.id}</small>
                                  </b>
                                </div>
                              </td>
                              <td>{p.dept}</td>
                              <td>{p.last ? short(p.last) : "\u2014"}</td>
                              <td>
                                {p.review ? (
                                  <span className="rating">
                                    <strong>
                                      {p.score.toFixed(2)} <small>/ 5</small>
                                    </strong>
                                    <span>
                                      <i
                                        style={{ width: p.score * 20 + "%" }}
                                      />
                                    </span>
                                  </span>
                                ) : (
                                  <span
                                    className="noScore"
                                    title="No review for the selected month"
                                  >
                                    &mdash;
                                  </span>
                                )}
                              </td>
                              <td
                                title={
                                  p.trend != null
                                    ? "Compared with " +
                                      short(p.history[1].month)
                                    : ""
                                }
                                className={
                                  p.trend > 0
                                    ? "good"
                                    : p.trend < 0
                                      ? "bad"
                                      : ""
                                }
                              >
                                <span className="delta">
                                  {p.trend == null ? null : p.trend > 0 ? (
                                    <TrendingUp />
                                  ) : p.trend < 0 ? (
                                    <TrendingDown />
                                  ) : (
                                    <Minus />
                                  )}
                                  {p.trend === 0 ? "Stable" : change(p.trend)}
                                </span>
                              </td>
                              <td>
                                <motion.span
                                  key={p.status}
                                  initial={{ opacity: 0, scale: 0.94 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  className={p.review ? "done" : "pending"}
                                >
                                  {p.review ? <CircleCheck /> : <Clock />}
                                  {p.status}
                                </motion.span>
                              </td>
                              <td>
                                <div className="identity">
                                  <button onClick={() => open(p)}>
                                    {p.review ? <Eye /> : <Pencil />}
                                    {p.review ? "View Review" : "Review"}
                                  </button>
                                  <Menu
                                    label={"Actions for " + p.name}
                                    icon={<Ellipsis />}
                                  >
                                    <button
                                      onClick={() =>
                                        open(p, "Employee Profile")
                                      }
                                    >
                                      <ProfileIcon /> View Profile
                                    </button>
                                    <button
                                      onClick={() =>
                                        open(p, "Employee Profile")
                                      }
                                    >
                                      <History /> View History
                                    </button>
                                    <button
                                      onClick={() =>
                                        open(p, "AI Performance Coach")
                                      }
                                    >
                                      <Sparkles /> AI Performance Coach
                                    </button>
                                  </Menu>
                                </div>
                              </td>
                            </motion.tr>
                          ))}
                        </motion.tbody>
                      </AnimatePresence>
                    </table>
                  </div>
                  {!shown.length && (
                    <p>
                      {total
                        ? "No matching employees."
                        : "No employees assigned."}
                    </p>
                  )}
                  <div className="pager">
                    <span>
                      {shown.length ? (
                        <>
                          <b>
                            {index * limit + 1}&ndash;
                            {Math.min((index + 1) * limit, shown.length)}
                          </b>{" "}
                          of {shown.length} employees
                        </>
                      ) : (
                        "0 employees"
                      )}
                    </span>
                    <Choice
                      label="Rows per page"
                      value={limit}
                      options={[5, 10, 20].map((n) => [n, n + " per page"])}
                      onChange={(n) => {
                        size(n);
                        jump(0);
                      }}
                    />
                    <button disabled={!index} onClick={() => jump(index - 1)}>
                      <ChevronLeft />
                      Previous
                    </button>
                    <div className="pageLinks">
                      {Array.from({ length: last + 1 }, (_, i) => i)
                        .filter((i) => Math.abs(index - i) <= 2)
                        .map((i) => (
                          <button
                            key={i}
                            aria-label={"Page " + (i + 1)}
                            aria-current={i === index ? "page" : undefined}
                            onClick={() => jump(i)}
                          >
                            {index === i && <motion.i layoutId="currentPage" />}
                            {i + 1}
                          </button>
                        ))}
                    </div>
                    <button
                      disabled={index === last}
                      onClick={() => jump(index + 1)}
                    >
                      Next
                      <ChevronRight />
                    </button>
                  </div>
                </Entrance>
              )}
              {dashboard && (
                <Departments
                  groups={groups}
                  staff={team}
                  filter={(d) => filter(statuses[0], d)}
                />
              )}
              {writing && (
                <ReviewWorkspace
                  key={selected?.id + month}
                  {...{
                    team,
                    month,
                    user,
                    rows,
                    busy,
                    save,
                    dirty,
                    regenerate,
                  }}
                  assistant={page === "Feedback Assistant"}
                  person={selected}
                  select={(id) => {
                    if (allow()) {
                      choose(id);
                      setMessage("");
                    }
                  }}
                  back={backToList}
                />
              )}
              {listing && page === "Reviews" && (
                <article className="reviewIndex">
                  <h3>{formatMonth(month)}</h3>
                  {!team.length && <p>No employees assigned.</p>}
                  {team.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        choose(p.id);
                        list(false);
                      }}
                    >
                      <Avatar p={p} />
                      {p.name}
                      <span className={p.review ? "done" : "pending"}>
                        {p.status}
                      </span>
                      {p.review ? "View Review" : "Write Review"}
                    </button>
                  ))}
                </article>
              )}
              {coach && <Coach {...{ user, staff, rows }} />}
              {false &&
                coach &&
                (selected ? (
                  <motion.div
                    className="split"
                    key={page}
                    initial={reduced ? false : { opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    <article>
                      <label>
                        Employee
                        <Dropdown
                          label="Employee"
                          disabled={busy}
                          value={selected.id}
                          options={team.map((p) => [p.id, p.name, p])}
                          onChange={(id) => {
                            choose(id);
                            setMessage("");
                          }}
                        />
                      </label>
                      <p>
                        {selected.dept} &middot; {selected.id}
                      </p>
                      <h3 className="mt-6">Review history</h3>
                      {!selected.history.length && (
                        <p>No reviews through {short(month)}.</p>
                      )}
                      {rows
                        .filter((r) => r.employee_id === selected.id)
                        .sort((a, b) => b.month.localeCompare(a.month))
                        .map((r) => (
                          <button
                            key={r.month}
                            disabled={busy}
                            onClick={() => {
                              setMonth(r.month);
                              setMessage("");
                              if (!coach) setPage("Reviews");
                            }}
                          >
                            {short(r.month)} &middot; {avg([r]).toFixed(2)} / 5
                          </button>
                        ))}
                    </article>
                    <div>
                      {selected.history.length ? (
                        <>
                          <article>
                            <h3>Review evidence</h3>
                            {selected.history.length < 2 ? (
                              "One review available. More reviews are needed for a trend."
                            ) : (
                              <p>
                                {selected.history
                                  .slice(0, 6)
                                  .reverse()
                                  .map(
                                    (r) =>
                                      short(r.month) +
                                      " (" +
                                      avg([r]).toFixed(2) +
                                      ")",
                                  )
                                  .join(" / ")}
                              </p>
                            )}
                          </article>
                          <ReviewCard
                            review={selected.history[0]}
                            {...{ busy, regenerate }}
                          />
                        </>
                      ) : (
                        <article>
                          A submitted review is required for coaching.
                        </article>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  <article>No employees assigned.</article>
                ))}
            </>
          }
        </main>
        <AnimatePresence>
          {drawer && (
            <EmployeeDrawer
              data={drawer}
              close={() => slide(null)}
              {...{ rows, month, busy, message, save, regenerate }}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
