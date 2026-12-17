import { Dropdown, Select } from "./Dropdown.jsx";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { X, ChevronDown, Check, CircleCheck, Download } from "lucide-react";
import { Avatar } from "./Identity.jsx";
import { avg, short } from "./Insights.jsx";
import { ease } from "./TransitionProvider.jsx";
import ReviewForm, { leaveReview, SavedReview } from "./ReviewForm.jsx";
import ReviewCard from "./ReviewCard.jsx";
import { formatMonth } from "../domain/reviews.js";

export function Menu({ label, children, icon, filter = false }) {
  const anchor = useRef(null),
    box = useRef(null);
  const [open, set] = useState(false),
    reduced = useReducedMotion();
  const [night, setNight] = useState(false);
  function close(focus = true) {
    set(false);
    if (focus) anchor.current?.focus({ preventScroll: true });
  }
  function items() {
    return [...box.current.querySelectorAll("button")];
  }
  useLayoutEffect(() => {
    if (!open) return;
    const a = anchor.current,
      b = box.current;
    function place() {
      const r = a.getBoundingClientRect(),
        w = b.offsetWidth,
        h = b.offsetHeight;
      const y =
        innerHeight - r.bottom < h + 12 && r.top > h + 10
          ? r.top - h - 6
          : r.bottom + 6;
      b.style.top = Math.max(6, Math.min(innerHeight - h - 6, y)) + "px";
      b.style.left =
        Math.max(6, Math.min(innerWidth - w - 6, r.right - w)) + "px";
    }
    function outside(e) {
      if (!a.contains(e.target) && !b.contains(e.target)) close(false);
    }
    place();
    (b.querySelector("[aria-pressed=true]") || items()[0])?.focus({
      preventScroll: true,
    });
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  function keys(e) {
    if (["Tab", "Escape"].includes(e.key)) {
      e.preventDefault();
      close();
      return;
    }
    const all = items(),
      i = all.indexOf(document.activeElement);
    const n = {
      ArrowDown: i + 1,
      ArrowUp: i - 1,
      Home: 0,
      End: all.length - 1,
    }[e.key];
    if (n != null) {
      e.preventDefault();
      all[(n + all.length) % all.length].focus();
    }
  }
  return (
    <>
      <button
        type="button"
        className={filter ? "choiceTrigger" : "moreTrigger"}
        ref={anchor}
        aria-expanded={open}
        aria-label={label}
        onClick={() => {
          setNight(!!anchor.current.closest(".night"));
          set(!open);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            anchor.current.click();
          }
        }}
      >
        {icon}
        {filter && <ChevronDown />}
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              className={"rowPopup " + (night ? "night" : "")}
              role="group"
              aria-label={label}
              ref={box}
              initial={{ opacity: 0, scale: 0.97, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -3, pointerEvents: "none" }}
              transition={{ duration: reduced ? 0 : 0.16, ease }}
              onKeyDown={keys}
              onClick={(e) => {
                if (e.target.closest("button")) close();
              }}
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
export function Choice(props) {
  return <Dropdown {...props} customClass="choiceTrigger" />;
}
export function Selection({ rows, selected, setSelected, label }) {
  const ids = rows.map((p) => p.id);
  const on = ids.length > 0 && ids.every((id) => selected.includes(id)),
    some = !on && ids.some((id) => selected.includes(id));
  return (
    <input
      type="checkbox"
      className="pickRow"
      aria-label={label}
      checked={on}
      ref={(el) => {
        if (el) el.indeterminate = some;
      }}
      disabled={!ids.length}
      onChange={() =>
        setSelected((prev) =>
          on
            ? prev.filter((id) => !ids.includes(id))
            : [...new Set([...prev, ...ids])],
        )
      }
    />
  );
}
export function ExportRows({ rows, month }) {
  function download() {
    const csv = [
      ["Employee", "ID", "Department", "Month", "Status", "Overall score"],
      ...rows.map((p) => [
        p.name,
        p.id,
        p.dept,
        month,
        p.status,
        p.score?.toFixed(2) ?? "",
      ]),
    ]
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^[=+@\-\t\r]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "reviews-" + month + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <button className="exportRows" disabled={!rows.length} onClick={download}>
      <Download />
      Export ({rows.length})
    </button>
  );
}
export function EmployeeDrawer({
  data,
  rows,
  close,
  save,
  busy,
  message,
  regenerate,
  month,
}) {
  const { person: p, view } = data;
  const dirty = useRef(false);
  const dialog = useRef(null);
  const reduced = useReducedMotion();
  const [record, pick] = useState(view === "profile" ? null : p.review);
  const [profile, show] = useState(view === "profile");
  const [saved, confirm] = useState(false);
  useLayoutEffect(() => {
    const d = dialog.current;
    d.showModal();
    return () => d.close();
  }, []);
  function exit() {
    if (!busy && leaveReview(dirty)) close();
  }
  return (
    <motion.dialog
      ref={dialog}
      aria-labelledby="staffTitle"
      className="staffDrawer"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.25 }}
      onCancel={(e) => {
        e.preventDefault();
        exit();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) exit();
      }}
    >
      <motion.div
        className="sheet"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: reduced ? 0 : 0.32, ease }}
      >
        <div className="between">
          <h2 id="staffTitle">
            {profile
              ? "Employee Profile"
              : record
                ? "Monthly Review"
                : "Write Review"}
          </h2>
          <button aria-label="Close drawer" onClick={exit} disabled={busy}>
            <X />
          </button>
        </div>
        <div className="staffHeader">
          <Avatar p={p} />
          <div>
            <strong>{p.name}</strong>
            <p>
              {p.dept} &middot; {p.id}
            </p>
          </div>
        </div>
        {saved ? (
          <SavedReview month={month} name={p.name} finish={close} />
        ) : profile ? (
          <div className="profileEvidence">
            <div className="staffStats">
              <article>
                Reviews<h3>{p.history.length}</h3>
              </article>
              <article>
                Average<h3>{avg(p.history)?.toFixed(2) ?? "N/A"}</h3>
              </article>
              <article>
                {short(month)}
                <h3>{p.status}</h3>
              </article>
            </div>
            <h3>Review history</h3>
            <p>Through {formatMonth(month)}</p>
            {p.history.length ? (
              p.history.map((r) => (
                <button
                  key={r.month}
                  onClick={() => {
                    pick(r);
                    show(false);
                  }}
                >
                  {formatMonth(r.month)}
                  <b>{avg([r]).toFixed(2)} / 5</b>
                </button>
              ))
            ) : (
              <p>No reviews available.</p>
            )}
            <button
              className="primary"
              onClick={() => {
                pick(p.review);
                show(false);
              }}
            >
              Open reviews
            </button>
          </div>
        ) : record ? (
          <>
            <ReviewCard
              review={
                rows.find(
                  (r) => r.month === record.month && r.employee_id === p.id,
                ) || record
              }
              {...{ busy, regenerate }}
            />
            {message && <p role="status">{message}</p>}
            <button onClick={() => show(true)}>View history</button>
          </>
        ) : (
          <>
            <p>{formatMonth(month)}</p>
            <ReviewForm
              dirty={dirty}
              person={p}
              month={month}
              busy={busy}
              cancel={exit}
              save={(review) =>
                save(review, () => (reduced ? close() : confirm(true)))
              }
            />
            {message && <p role="alert">{message}</p>}
          </>
        )}
      </motion.div>
    </motion.dialog>
  );
}
