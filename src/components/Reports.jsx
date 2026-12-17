import { Dropdown, Select } from "./Dropdown.jsx";
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Download,
  RefreshCw,
  SlidersHorizontal,
  X,
  ChevronDown,
  Sparkles,
  Files,
  ArrowUpDown,
  Table2,
  LoaderCircle,
  Copy,
  Check,
} from "lucide-react";
import { connected, getReport } from "../services/supabase.js";
import {
  analyze,
  areas,
  shift,
  period,
  sections,
  evidence,
  tablePage,
  fields,
  fmt,
  delta,
  pct,
} from "../domain/report.js";
import { monthAt } from "../domain/reviews.js";
import { short } from "./Insights.jsx";
import {
  Title,
  Graphs,
  Summary,
  Comparison,
  Heat,
  Difference,
} from "./ReportCharts.jsx";
import { download } from "../services/reportExport.js";
import "../reports.css";
const periods = [
  ["current", "Current month"],
  ["previous", "Previous month"],
  ...["3", "6", "12"].map((n) => [n, "Last " + n + " months"]),
  ["custom", "Custom range"],
];
const defaults = { range: "6", dept: "", employee: "", dim: 3 };
function resolve(o, m) {
  const end = o.range === "previous" ? shift(m, -1) : m;
  return {
    ...o,
    ...(o.range === "custom"
      ? {}
      : { end, start: shift(end, 1 - (Number(o.range) || 1)) }),
  };
}
function Picker({ name, value, options, change }) {
  return (
    <div className="rPick">
      <Dropdown
        label={name}
        value={value}
        options={options}
        onChange={change}
        searchable
      />
    </div>
  );
}
function Filters({ options, team, set, apply, month }) {
  const [draft, edit] = useState(options),
    [error, fail] = useState("");
  useEffect(() => {
    edit(options);
    fail("");
  }, [options]);
  const choices = [
    ["range", "Reporting period", periods],
    [
      "dept",
      "Department",
      [
        ["", "All departments"],
        ...[...new Set(team.map((p) => p.dept))].sort().map((d) => [d, d]),
      ],
    ],
    [
      "employee",
      "Employee",
      [
        ["", "All employees"],
        ...team
          .filter((p) => !draft.dept || p.dept === draft.dept)
          .map((p) => [p.id, p.name]),
      ],
    ],
    [
      "dim",
      "Performance dimension",
      [[3, "All dimensions"], ...areas.slice(0, 3).map((v, k) => [k, v])],
    ],
  ];
  function update(o, k, v) {
    return {
      ...o,
      [k]: v,
      ...(k === "dept" ? { employee: "" } : {}),
      ...(k === "range" && v === "custom"
        ? { start: o.start || month, end: o.end || month }
        : {}),
    };
  }
  function submit(next) {
    try {
      const f = resolve(next, month);
      period(f);
      if (f.end > monthAt(0)) throw Error("Future reviews are unavailable.");
      fail("");
      set(next);
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <>
      <div className="rFilters">
        {choices.map(([k, label, opts]) => (
          <Picker
            key={k}
            name={label}
            options={opts}
            value={draft[k]}
            change={(v) => edit(update(draft, k, v))}
          />
        ))}
        {draft.range === "custom" &&
          ["start", "end"].map((k) => (
            <Dropdown
              month
              key={k}
              label={k}
              max={monthAt(0)}
              value={draft[k] || ""}
              onChange={(v) => edit({ ...draft, [k]: v })}
            />
          ))}
        <button
          onClick={() => {
            edit(defaults);
            fail("");
            set({ ...defaults });
          }}
        >
          Reset Filters
        </button>
        <button className="primary" onClick={() => submit(draft)}>
          <SlidersHorizontal />
          Apply Filters
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="rChips">
        <AnimatePresence>
          {choices
            .filter(([k]) => options[k] !== defaults[k])
            .map(([k, label, opts]) => (
              <motion.button
                key={k}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                onClick={() => submit(update(options, k, defaults[k]))}
              >
                {k === "employee"
                  ? team.find((p) => p.id === options.employee)?.name || label
                  : opts.find(([id]) => id === options[k])?.[1] || options[k]}
                <X />
              </motion.button>
            ))}
        </AnimatePresence>
      </div>
    </>
  );
}
function Panel({ close, children, title, drawer = false }) {
  const ref = useRef(null),
    reduce = useReducedMotion();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <motion.dialog
      aria-label={title}
      ref={ref}
      className={drawer ? "staffDrawer" : "reviewConfirm exportModal"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (drawer && e.target === ref.current) close();
      }}
      initial={{ opacity: 0, scale: drawer ? 1 : 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.2 }}
    >
      <motion.div
        className={drawer ? "sheet" : ""}
        initial={{ x: drawer ? "100%" : 0 }}
        animate={{ x: 0 }}
        exit={{ x: drawer ? "100%" : 0 }}
        transition={{ duration: reduce ? 0 : 0.28 }}
      >
        <div className="between">
          <h2>{title}</h2>
          <button aria-label="Close report panel" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.dialog>
  );
}
function Export({ r, close }) {
  const [type, format] = useState("pdf"),
    [scope, set] = useState("All"),
    [id, choose] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const subset = r.people.filter(
    (p) => scope === "All" || (scope === "Department" ? p.dept : p.id) === id,
  );
  async function run() {
    wait(true);
    fail("");
    try {
      const f = {
        ...r.filters,
        ...(scope === "Department"
          ? { dept: id }
          : scope === "Employee"
            ? { employee: id }
            : {}),
      };
      const report = scope === "All" ? r : analyze(subset, r.source, f);
      if (!report.records.length) throw Error("No reviews in this selection.");
      await download(report, type);
      close();
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Panel
      title="Export Report"
      close={() => {
        if (!busy) close();
      }}
    >
      <p>
        {r.filters.start} – {r.filters.end} · {areas[r.filters.dim]}
      </p>
      <label>
        File format
        <Select
          label="File format"
          value={type}
          onChange={(e) => format(e.target.value)}
        >
          <option value="pdf">PDF Report</option>
          <option value="csv">CSV Report</option>
        </Select>
      </label>
      <label>
        Scope
        <Select
          label="Scope"
          value={scope}
          onChange={(e) => {
            set(e.target.value);
            choose("");
          }}
        >
          <option value="All">Complete filtered report</option>
          <option>Department</option>
          <option>Employee</option>
        </Select>
      </label>
      {scope !== "All" && (
        <label>
          {scope}
          <Select
            label={scope}
            value={id}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Choose {scope}</option>
            {(scope === "Employee"
              ? r.people.map((p) => [p.id, p.name])
              : r.departments.map((d) => [d.name, d.name])
            ).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        disabled={!subset.length || busy}
        onClick={run}
      >
        {busy ? (
          <>
            <LoaderCircle className="spin" />
            Preparing report...
          </>
        ) : (
          <>
            <Download />
            Download
          </>
        )}
      </button>
    </Panel>
  );
}
function TeamAI({ r }) {
  const [insight, set] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [copied, copy] = useState(false);
  const stale = insight && insight.version !== r.version;
  async function run() {
    wait(true);
    fail("");
    copy(false);
    try {
      const result = await getReport(r.filters, "insights");
      if (result.version !== r.version)
        throw Error("Review data changed. Refresh the report and try again.");
      const facts = evidence(r);
      set({
        ...result,
        period: r.filters.start + " – " + r.filters.end,
        lines: result.items.map(({ text, fact }, k) => [
          sections[k],
          text,
          facts[fact].replace(
            /^Group (\d+)/,
            (_, n) => r.departments[n - 1].name,
          ),
        ]),
      });
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  async function clipboard() {
    try {
      await navigator.clipboard.writeText(
        [insight.period, ...insight.lines.map((a) => a.join(" — "))].join("\n"),
      );
      copy(true);
    } catch {
      fail(
        "Clipboard unavailable. Select the summary text to copy it manually.",
      );
    }
  }
  return (
    <article className="teamAI">
      <div className="between">
        <Title title="AI Team Insights" icon={Sparkles}>
          Only anonymous aggregate metrics are shared with Gemini.
        </Title>
        {connected ? (
          <button disabled={busy || !r.records.length} onClick={run}>
            <Sparkles />
            {insight ? "Regenerate Insights" : "Generate Insights"}
          </button>
        ) : (
          <p>Available with Supabase and Gemini connected.</p>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {busy ? (
        <div role="status" className="insightLoading">
          Analyzing report...
          <i />
          <i />
        </div>
      ) : (
        insight && (
          <>
            <p>
              {stale ? "Outdated · Refresh insights for these records. " : ""}
              {insight.period} · {new Date(insight.created).toLocaleString()}
            </p>
            <div className="aiLines">
              {insight.lines.map(([title, text, fact], i) => (
                <section style={{ animationDelay: i * 0.04 + "s" }} key={title}>
                  <b>{title}</b>
                  <p>{text}</p>
                  <small>{fact}</small>
                </section>
              ))}
            </div>
            <button onClick={clipboard} disabled={stale}>
              <Copy />
              {copied ? "Copied" : "Copy Summary"}
            </button>
          </>
        )
      )}
    </article>
  );
}
const columns = [
  "Employee",
  "Department",
  "Review period",
  "Output quality",
  "Attendance",
  "Teamwork",
  "Overall",
  "Previous",
  "Change",
];
function Records({ r, detail }) {
  const [state, set] = useState({
      page: 0,
      size: 10,
      query: "",
      sort: "month",
      desc: true,
      column: "",
    }),
    [data, update] = useState(() => tablePage(r.records)),
    [error, fail] = useState(""),
    [pending, wait] = useState(false);
  const patch = (o) => set((s) => ({ ...s, page: 0, ...o }));
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      fail("");
      wait(true);
      try {
        const result = connected
          ? await getReport(r.filters, "table", state, controller.signal)
          : tablePage(r.records, state);
        if (result.version && result.version !== r.version)
          throw Error("Data changed. Refresh the report.");
        if (!controller.signal.aborted) update(result);
      } catch (e) {
        if (!controller.signal.aborted) fail(e.message);
      } finally {
        if (!controller.signal.aborted) wait(false);
      }
    };
    const tid = setTimeout(load, state.query ? 180 : 0);
    return () => {
      clearTimeout(tid);
      controller.abort();
    };
  }, [r, state]);
  return (
    <article>
      <div className="between">
        <Title icon={Files} title="Detailed Report">
          Previous and change use the prior calendar month for{" "}
          {areas[r.filters.dim]}.
        </Title>
        <div className="rControls">
          <Select
            aria-label="Search column"
            value={state.column}
            onChange={(e) => patch({ column: e.target.value })}
          >
            <option value="">All columns</option>
            {fields.map((k, i) => (
              <option value={k} key={k}>
                {columns[i]}
              </option>
            ))}
          </Select>
          <input
            type="search"
            placeholder="Search report rows"
            aria-label="Search report rows"
            value={state.query}
            onChange={(e) => patch({ query: e.target.value })}
          />
        </div>
      </div>
      {error && (
        <p role="alert">
          {error}
          <button onClick={() => set({ ...state })}>Retry</button>
        </p>
      )}
      <div className="scroll" aria-busy={pending}>
        <table>
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th
                  key={c}
                  aria-sort={
                    fields[i] === state.sort
                      ? state.desc
                        ? "descending"
                        : "ascending"
                      : "none"
                  }
                >
                  <button
                    onClick={() =>
                      patch({
                        sort: fields[i],
                        desc: state.sort === fields[i] ? !state.desc : false,
                      })
                    }
                  >
                    {c}
                    <ArrowUpDown />
                  </button>
                </th>
              ))}
              <th>Review</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((a) => (
              <tr key={a.id + a.month}>
                {fields.map((k) => (
                  <td key={k}>
                    {k === "month" ? (
                      short(a.month)
                    ) : k === "change" ? (
                      <Difference n={a.change} />
                    ) : ["previous", "overall"].includes(k) ? (
                      fmt(a[k])
                    ) : (
                      a[k]
                    )}
                  </td>
                ))}
                <td>
                  <button
                    onClick={() =>
                      detail(
                        a.name,
                        r.records.filter((x) => x.id === a.id),
                        null,
                        a.month,
                      )
                    }
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <span>{data.total} reviews</span>
        <Select
          aria-label="Report rows per page"
          value={state.size}
          onChange={(e) => patch({ size: +e.target.value })}
        >
          {[5, 10, 20, 50].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Select>
        <button
          disabled={!data.index || pending}
          onClick={() => patch({ page: data.index - 1 })}
        >
          Previous
        </button>
        {data.index + 1} / {Math.max(1, Math.ceil(data.total / state.size))}
        <button
          disabled={pending || (data.index + 1) * state.size >= data.total}
          onClick={() => patch({ page: data.index + 1 })}
        >
          Next
        </button>
      </div>
    </article>
  );
}
export default function Reports({ month, staff, rows }) {
  const [opts, set] = useState(defaults),
    [report, save] = useState(null),
    [version, reload] = useState(0),
    [loading, wait] = useState(true),
    [error, fail] = useState(""),
    [panel, open] = useState(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const ctrl = new AbortController();
    async function fetchData() {
      wait(true);
      fail("");
      open(null);
      try {
        const f = resolve(opts, month);
        const data = connected
          ? await getReport(f, "report", null, ctrl.signal)
          : analyze(staff, rows, f);
        if (!ctrl.signal.aborted)
          save({ ...data, source: connected ? data.source : rows });
      } catch (e) {
        if (!ctrl.signal.aborted) fail(e.message);
      } finally {
        if (!ctrl.signal.aborted) wait(false);
      }
    }
    fetchData();
    return () => ctrl.abort();
  }, [month, opts, version, staff, rows]);
  function detail(title, records, d, focus) {
    open({
      title,
      records: [...records].sort(
        (a, b) =>
          Number(b.month === focus) - Number(a.month === focus) ||
          b.month.localeCompare(a.month),
      ),
      d,
    });
  }
  const r = report;
  return (
    <motion.section
      className="reports"
      initial={reduced ? false : { opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="between rHead">
        <div>
          <h2>Reports & Insights</h2>
          <p>
            Understand performance trends, compare results and make informed
            decisions.
          </p>
        </div>
        <div className="rControls">
          <button
            disabled={loading}
            aria-label="Refresh report"
            onClick={() => reload((n) => n + 1)}
          >
            {r && (
              <small>Last updated {new Date(r.updated).toLocaleString()}</small>
            )}
            <RefreshCw />
          </button>
          <button
            className="primary"
            disabled={loading || !!error || !r?.records.length}
            onClick={() => open("export")}
          >
            <Download />
            Export Report
          </button>
        </div>
      </div>
      <Filters
        options={opts}
        team={r?.roster || staff}
        set={set}
        month={month}
      />
      {loading && (
        <div className="skeleton" aria-label="Loading report">
          <div />
          <div />
          <div />
        </div>
      )}
      {error && (
        <article role="alert">
          {error}
          <button onClick={() => reload((n) => n + 1)}>Retry</button>
        </article>
      )}
      {r && (
        <div hidden={loading || !!error}>
          <div className="rPeriod">
            {short(r.filters.start)} – {short(r.filters.end)} ·{" "}
            {connected ? "Authorized team" : "Local demo · Fictional team"} ·
            Coverage uses the current roster for all months.
          </div>
          <Summary r={r} />
          {!r.records.length ? (
            <article>
              <h3>No reviews in this period.</h3>
              <p>Choose another period or reset your filters.</p>
            </article>
          ) : (
            <>
              <Graphs
                key={r.filters.dim}
                r={r}
                range={(n) => set({ ...opts, range: String(n) })}
              />
              <Comparison r={r} detail={detail} />
              <Heat r={r} detail={detail} />
            </>
          )}
          <TeamAI r={r} />
          {r.records.length > 0 && <Records r={r} detail={detail} />}
          <AnimatePresence>
            {panel === "export" ? (
              <Export r={r} close={() => open(null)} />
            ) : (
              panel && (
                <Panel drawer title={panel.title} close={() => open(null)}>
                  {panel.d && (
                    <p>
                      {panel.d.reviewed} of {panel.d.count} employees reviewed ·{" "}
                      {pct(panel.d.coverage)} coverage · Average{" "}
                      {fmt(panel.d.values[r.filters.dim])}
                    </p>
                  )}
                  {!panel.records.length && <p>Insufficient data.</p>}
                  {panel.records.map((a) => (
                    <article key={a.id + a.month}>
                      <strong>
                        {a.name} · {short(a.month)}
                      </strong>
                      <p>
                        {a.dept} · Overall {fmt(a.overall)} / 5
                      </p>
                      <p>
                        Output quality {a.quality} · Attendance {a.attendance} ·
                        Teamwork {a.teamwork}
                      </p>
                      <p className="reviewText">{a.feedback}</p>
                    </article>
                  ))}
                </Panel>
              )
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.section>
  );
}
