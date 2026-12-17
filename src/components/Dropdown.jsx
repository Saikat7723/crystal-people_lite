import React, {
  useId,
  useRef,
  useState,
  useLayoutEffect,
  useEffect,
} from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Search,
  Building2,
  Layers3,
  CalendarDays,
  Users,
  Columns3,
  FileText,
  ChartNoAxesCombined,
  Rows3,
} from "lucide-react";
const icons = {
  Department: Building2,
  Employee: Users,
  "Reporting period": CalendarDays,
  "Trend range": CalendarDays,
  "Performance dimension": ChartNoAxesCombined,
  Review: CalendarDays,
  "Search column": Columns3,
  "File format": FileText,
  Scope: Layers3,
  Account: Users,
};
function Badge({ p, value }) {
  const [broken, set] = useState(false);
  return (
    <span className="dpBadge" data-tone={String(value).charCodeAt(0) % 4}>
      {!broken && /^https:\/\//i.test(p.avatar_url || "") ? (
        <img
          src={p.avatar_url}
          referrerPolicy="no-referrer"
          alt=""
          onError={() => set(true)}
        />
      ) : (
        p.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((n) => n[0])
          .join("")
          .toUpperCase()
      )}
    </span>
  );
}
export function Dropdown({
  id,
  label,
  value,
  options,
  onChange,
  disabled,
  searchable = false,
  profile = false,
  month = false,
  max,
  customClass = "",
}) {
  const button = useRef(null),
    panel = useRef(null),
    listId = useId(),
    reduced = useReducedMotion();
  const [open, show] = useState(false),
    [q, search] = useState(""),
    [host, mount] = useState(null),
    [night, theme] = useState(false),
    [year, setYear] = useState(0);
  const current = options?.find((o) => String(o[0]) === String(value));
  const Icon = month ? CalendarDays : icons[label] || Rows3;
  const canSearch = !month && (searchable || options.length >= 6);
  const entries = month
    ? Array.from({ length: 12 }, (_, i) => [
        String(year).padStart(4, "0") + "-" + String(i + 1).padStart(2, "0"),
        new Date(2020, i).toLocaleString("en", { month: "short" }),
      ])
    : options.filter(([k, v, p]) =>
        [k, v, p?.dept]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
      );
  const selected = month
    ? value
      ? new Date(value + "-01T12:00").toLocaleString("en", {
          month: "short",
          year: "numeric",
        })
      : label
    : current?.[1] || label;
  function close(focus = true) {
    show(false);
    if (focus) button.current?.focus({ preventScroll: true });
  }
  function launch() {
    const a = button.current;
    mount(a.closest("dialog") || document.body);
    theme(!!a.closest(".night"));
    search("");
    setYear(+(value || max || "").slice?.(0, 4) || new Date().getFullYear());
    show(true);
  }
  const items = () => [
    ...panel.current.querySelectorAll("[role=option]:enabled"),
  ];
  useLayoutEffect(() => {
    if (!open) return;
    const a = button.current,
      b = panel.current;
    function place() {
      const r = a.getBoundingClientRect(),
        screen = window.visualViewport,
        w = screen?.width || innerWidth,
        h = screen?.height || innerHeight,
        top = screen?.offsetTop || 0,
        left = screen?.offsetLeft || 0;
      const width = Math.min(
        w - 20,
        Math.max(
          r.width,
          month ? 284 : current?.[2] ? 298 : canSearch ? 250 : 204,
        ),
      );
      const below = h + top - r.bottom - 16,
        above = r.top - top - 16;
      const flip = below < Math.min(360, b.scrollHeight + 14) && above > below;
      const origin =
        host === document.body
          ? { left: 0, top: 0 }
          : host.getBoundingClientRect();
      Object.assign(b.style, {
        width: width + "px",
        maxHeight: Math.max(108, Math.min(384, flip ? above : below)) + "px",
        left:
          Math.max(left + 10, Math.min(r.left, w + left - width - 10)) -
          origin.left +
          "px",
        transformOrigin: flip ? "bottom" : "top",
      });
      b.style.top =
        Math.max(
          top + 6,
          Math.min(
            top + h - b.offsetHeight - 6,
            flip ? r.top - b.offsetHeight - 6 : r.bottom + 6,
          ),
        ) -
        origin.top +
        "px";
    }
    function outside(e) {
      if (!a.contains(e.target) && !b.contains(e.target)) close(false);
    }
    function escape(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    }
    place();
    const target =
      b.querySelector("input[type=search]") ||
      b.querySelector("[aria-selected=true]") ||
      items()[0];
    target?.focus({ preventScroll: true });
    b.querySelector("[aria-selected=true]")?.scrollIntoView({
      block: "nearest",
    });
    const resize = new ResizeObserver(place);
    resize.observe(b);
    resize.observe(a);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.visualViewport?.addEventListener("resize", place);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.visualViewport?.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open, host]);
  useEffect(() => {
    if (disabled) show(false);
  }, [disabled]);
  function keydown(e) {
    const all = items(),
      index = all.indexOf(e.target);
    if (e.key === "Tab") {
      close();
      return;
    }
    if (e.target.type === "number") return;
    if (e.target.type === "search" && e.key === "Enter") {
      e.preventDefault();
      all[0]?.click();
      return;
    }
    if (e.target.type === "search" && !["ArrowDown", "ArrowUp"].includes(e.key))
      return;
    const step = month ? 3 : 1;
    const n = {
      ArrowDown: index < 0 ? 0 : index + step,
      ArrowUp: index < 0 ? all.length - 1 : index - step,
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: all.length - 1,
    }[e.key];
    if (n != null && all.length) {
      e.preventDefault();
      all[(n + all.length) % all.length]?.focus();
    } else if (
      e.key.length === 1 &&
      e.key !== " " &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      const input = panel.current.querySelector("input[type=search]");
      if (input) {
        e.preventDefault();
        search(e.key);
        input.focus();
      } else
        all
          .find((x) =>
            x.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()),
          )
          ?.focus();
    }
  }
  return (
    <>
      <button
        type="button"
        id={id}
        ref={button}
        disabled={disabled}
        className={"dpTrigger " + customClass}
        aria-label={label}
        aria-describedby={listId + "-value"}
        aria-haspopup={month ? "dialog" : "listbox"}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        data-value={value}
        onClick={() => (open ? close() : launch())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            launch();
          }
        }}
      >
        {profile || current?.[2] ? (
          <Badge key={value} p={current[2]} value={value} />
        ) : (
          <Icon />
        )}
        <span id={listId + "-value"}>
          {selected}
          {current?.[2] && (
            <small>
              {profile ? current[2].id + " · " : ""}
              {current[2].dept}
              {profile && current[2].email && <span>{current[2].email}</span>}
            </small>
          )}
        </span>
        <ChevronDown />
      </button>
      {host &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={panel}
                className={
                  "dpPanel " +
                  (night ? "dpNight " : "") +
                  (month ? "dpCalendar" : "")
                }
                initial={{ opacity: 0, scale: 0.98, y: 3 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.99, pointerEvents: "none" }}
                transition={{
                  duration: reduced ? 0 : 0.16,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onKeyDown={keydown}
                onClick={(e) => e.stopPropagation()}
              >
                {month ? (
                  <div className="dpYear">
                    <button
                      type="button"
                      aria-label="Previous year"
                      disabled={year <= 1000}
                      onClick={() => setYear(year - 1)}
                    >
                      <ChevronLeft />
                    </button>
                    <input
                      type="number"
                      aria-label="Year"
                      min="1000"
                      max={max ? +max.slice(0, 4) : 9999}
                      value={year || ""}
                      onChange={(e) => setYear(+e.target.value)}
                    />
                    <button
                      type="button"
                      aria-label="Next year"
                      disabled={year >= (max ? +max.slice(0, 4) : 9999)}
                      onClick={() => setYear(year + 1)}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                ) : canSearch ? (
                  <div className="dpFind">
                    <Search />
                    <input
                      type="search"
                      value={q}
                      placeholder={
                        "Find " + label.replace("Choose ", "").toLowerCase()
                      }
                      aria-label={
                        "Find " + label.replace("Choose ", "").toLowerCase()
                      }
                      onChange={(e) => search(e.target.value)}
                    />
                  </div>
                ) : (
                  <div className="dpCaption">{label}</div>
                )}
                <div
                  className="dpList"
                  id={listId}
                  role="listbox"
                  aria-label={label}
                >
                  {entries.map(([k, text, p]) => {
                    const active = String(k) === String(value);
                    return (
                      <button
                        role="option"
                        type="button"
                        key={k}
                        data-value={k}
                        aria-selected={active}
                        disabled={
                          month &&
                          (year < 1000 || year > 9999 || (!!max && k > max))
                        }
                        onClick={() => {
                          close();
                          if (!active) onChange(k);
                        }}
                      >
                        {!month &&
                          (p ? (
                            <Badge p={p} value={k} />
                          ) : label === "Department" && k ? (
                            <span
                              className="dpDot"
                              data-tone={text.charCodeAt(0) % 5}
                            />
                          ) : (
                            <Icon />
                          ))}
                        <span>
                          {text}
                          {p && (
                            <small>
                              {p.dept} · {p.id}
                            </small>
                          )}
                        </span>
                        {active && !month && <Check className="dpCheck" />}
                      </button>
                    );
                  })}
                  {!entries.length && <p role="status">No matches found</p>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          host,
        )}
    </>
  );
}
export function Select({
  children,
  value,
  onChange,
  id,
  disabled,
  label,
  ...rest
}) {
  const options = React.Children.toArray(children).map(({ props: p }) => {
    const text = React.Children.toArray(p.children).join("");
    return [p.value ?? text, text];
  });
  return (
    <Dropdown
      id={id}
      label={label || rest["aria-label"]}
      value={value}
      disabled={disabled}
      options={options}
      onChange={(v) => onChange({ target: { value: String(v) } })}
    />
  );
}
