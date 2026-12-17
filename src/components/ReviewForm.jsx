import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  Target,
  CalendarCheck,
  Users,
  Star,
  Sparkles,
  Send,
  LoaderCircle,
  ChartColumn,
  ChevronDown,
} from "lucide-react";
import { Count } from "./Insights.jsx";
import { formatMonth } from "../domain/reviews.js";
import { reviews, connected } from "../services/index.js";
import { suggest } from "../services/supabase.js";
const dimensions = [
  [Target, "Output Quality", "Quality of work, accuracy and delivery."],
  [CalendarCheck, "Attendance", "Punctuality, availability and consistency."],
  [Users, "Teamwork", "Collaboration, communication and support for the team."],
];
const levels = [
  "",
  "Needs Support",
  "Needs Improvement",
  "Meets Expectations",
  "Exceeds Expectations",
  "Excellent",
];
const actions = [
  "Improve Feedback",
  "Make More Professional",
  "Make More Concise",
  "Check Rating and Feedback Consistency",
];
export function leaveReview(dirty) {
  return (
    !dirty.current ||
    window.confirm("Discard your unsaved ratings and feedback?")
  );
}
function Confirmation({
  person,
  month,
  scores,
  total,
  feedback,
  close,
  confirm,
  saving,
}) {
  const modal = useRef(null),
    reduced = useReducedMotion();
  useEffect(() => {
    const d = modal.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <motion.dialog
      ref={modal}
      className="reviewConfirm"
      aria-label="Confirm review"
      aria-busy={saving}
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) close();
      }}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: reduced ? 0 : 0.2 }}
    >
      <h2>Submit this review?</h2>
      <strong>
        {person.name} &middot; {formatMonth(month)}
      </strong>
      {dimensions.map(([, name], i) => (
        <div className="between" key={name}>
          {name}
          <b>{scores[i]} / 5</b>
        </div>
      ))}
      <div className="between">
        <strong>Overall performance</strong>
        <strong>{total.toFixed(2)} / 5</strong>
      </div>
      <p className="reviewText">{feedback}</p>
      <p>
        The employee will see this review immediately. Submitted reviews are
        final.
      </p>
      <div className="reviewActions">
        <button type="button" disabled={saving} onClick={close}>
          Keep editing
        </button>
        <button
          type="button"
          className="primary"
          disabled={saving}
          aria-live="polite"
          onClick={confirm}
        >
          {saving ? (
            <>
              <LoaderCircle className="spin" />
              Saving review...
            </>
          ) : (
            "Confirm submission"
          )}
        </button>
      </div>
    </motion.dialog>
  );
}
export default function ReviewForm({
  person,
  month,
  busy,
  save,
  cancel,
  dirty,
  expanded = false,
}) {
  const [scores, rate] = useState([0, 0, 0]),
    [text, write] = useState(""),
    [touched, touch] = useState(false),
    [check, setCheck] = useState(false),
    [checking, verify] = useState(false),
    [failure, error] = useState(""),
    [assist, expand] = useState(expanded),
    [waiting, wait] = useState(false),
    [draft, setDraft] = useState(null),
    [note, report] = useState(""),
    [problem, warn] = useState("");
  const lock = useRef(false),
    reduced = useReducedMotion();
  const ready = !scores.includes(0),
    total = scores.reduce((sum, n) => sum + n, 0) / 3;
  const disabled = busy || waiting || checking || check;
  const unsaved = !!text || scores.some(Boolean);
  useEffect(() => {
    dirty.current = unsaved;
    function guard(e) {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", guard);
    return () => {
      dirty.current = false;
      window.removeEventListener("beforeunload", guard);
    };
  }, [unsaved, dirty]);
  function resetSuggestion() {
    setDraft(null);
    report("");
    warn("");
  }
  async function improve(task) {
    wait(true);
    resetSuggestion();
    try {
      const result = await suggest(text, scores, task);
      setDraft(result.draft);
      report(result.note || "");
    } catch {
      warn(
        "The assistant could not generate a suggestion. Retry or submit your own feedback.",
      );
    } finally {
      wait(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    touch(true);
    if (disabled || lock.current || !ready || !text.trim() || draft !== null)
      return;
    verify(true);
    error("");
    try {
      await reviews.preflight(person.id, month);
      setCheck(true);
    } catch (e) {
      error(e.message);
    } finally {
      verify(false);
    }
  }
  async function persist() {
    if (lock.current) return;
    lock.current = true;
    try {
      const ok = await save({
        employee_id: person.id,
        month,
        scores,
        feedback: text.trim(),
      });
      if (!ok) setCheck(false);
    } finally {
      lock.current = false;
    }
  }
  return (
    <form className="reviewEditor" noValidate onSubmit={submit}>
      {dimensions.map(([Icon, name, description], i) => (
        <fieldset
          key={name}
          aria-label={name}
          disabled={disabled || draft !== null}
        >
          <div className="ratingTitle">
            <Icon />
            <div>
              <b>{name}</b>
              <p>{description}</p>
            </div>
          </div>
          <div className="stars">
            <div>
              {levels.slice(1).map((level, k) => (
                <motion.button
                  type="button"
                  key={level}
                  title={level}
                  aria-label={k + 1 + " - " + level}
                  aria-pressed={scores[i] === k + 1}
                  className={scores[i] > k ? "rated" : ""}
                  whileHover={reduced ? {} : { scale: 1.1 }}
                  whileTap={reduced ? {} : { scale: 0.92 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => {
                    rate(scores.map((v, j) => (j === i ? k + 1 : v)));
                    error("");
                  }}
                >
                  <Star />
                </motion.button>
              ))}
              <output>{scores[i] || "\u2014"} / 5</output>
            </div>
            <small>{levels[scores[i]] || "Select a rating"}</small>
          </div>
        </fieldset>
      ))}
      <div className="overall" aria-live="polite">
        <ChartColumn />
        Overall Performance
        <strong>
          {ready ? (
            <>
              <Count value={total} digits={2} /> / 5
            </>
          ) : (
            "Incomplete"
          )}
        </strong>
      </div>
      {!ready && (
        <p>Rate all three categories to calculate the overall score.</p>
      )}
      <label>
        Manager Feedback <span>*</span>
        <textarea
          required
          maxLength={1500}
          rows={4}
          placeholder="Describe an achievement, an area to improve and a specific next step."
          value={text}
          onChange={(e) => {
            write(e.target.value);
            error("");
          }}
          disabled={disabled || draft !== null}
          onBlur={() => touch(true)}
          aria-invalid={touched && !text.trim()}
        />
      </label>
      <div className="between">
        <p>
          {touched && !text.trim() ? (
            <span role="alert">Written feedback is required.</span>
          ) : (
            "Include a specific example and an actionable next step."
          )}
        </p>
        <small>{text.length} / 1500</small>
      </div>
      <section className="assistantBox">
        <button
          type="button"
          aria-expanded={assist}
          onClick={() => expand(!assist)}
        >
          <Sparkles />
          AI Feedback Assistant
          <ChevronDown />
        </button>
        <AnimatePresence>
          {assist && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
            >
              {connected || import.meta.env.VITE_LOCAL_COACH ? (
                <>
                  <p>
                    {!ready || !text.trim()
                      ? "Add all ratings and feedback to request a suggestion."
                      : "Review any suggestion before applying it."}
                  </p>
                  <div className="suggestActions">
                    {actions.map((a, i) => (
                      <button
                        type="button"
                        key={a}
                        disabled={
                          disabled || !ready || !text.trim() || draft !== null
                        }
                        onClick={() => improve(i)}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p>
                  Gemini is unavailable. You can still submit your written
                  feedback.
                </p>
              )}
              {waiting && (
                <div role="status" className="insightLoading">
                  Preparing a suggestion...
                  <i />
                  <i />
                </div>
              )}
              {problem && <p role="alert">{problem}</p>}
            </motion.div>
          )}
        </AnimatePresence>
        {draft !== null && (
          <>
            {note && <p>{note}</p>}
            <div className="compareText">
              <div>
                <b>Original feedback</b>
                <p className="reviewText">{text}</p>
              </div>
              <label>
                Suggested feedback
                <textarea
                  rows={5}
                  maxLength={1500}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </label>
            </div>
            <div className="reviewActions">
              <button type="button" onClick={resetSuggestion}>
                Discard
              </button>
              <button
                type="button"
                disabled={!draft.trim()}
                onClick={() => {
                  write(draft);
                  resetSuggestion();
                }}
              >
                Approve wording
              </button>
            </div>
          </>
        )}
      </section>
      {failure && <p role="alert">{failure}</p>}
      <div className="reviewActions">
        <button type="button" disabled={busy || checking} onClick={cancel}>
          Cancel
        </button>
        <button
          type="submit"
          className="primary"
          disabled={disabled || !ready || !text.trim() || draft !== null}
        >
          {busy || checking ? (
            <>
              <LoaderCircle className="spin" />
              {checking ? "Checking..." : "Saving..."}
            </>
          ) : (
            <>
              <Send />
              Submit Review
            </>
          )}
        </button>
      </div>
      {check && (
        <Confirmation
          {...{ person, month, scores, total, feedback: text }}
          close={() => setCheck(false)}
          confirm={persist}
          saving={busy}
        />
      )}
    </form>
  );
}

export function SavedReview({ name, month, finish }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="savedNotice"
      role="status"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.32 }}
      onAnimationComplete={finish}
    >
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="#08774f" />
        <motion.path
          d="M10 20l7 7 13-14"
          fill="none"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduced ? 0 : 0.25 }}
        />
      </svg>
      <div>
        <strong>Review submitted</strong>
        <p>
          {name} &middot; {formatMonth(month)}
        </p>
      </div>
    </motion.div>
  );
}
