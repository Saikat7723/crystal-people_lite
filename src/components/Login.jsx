import { Dropdown, Select } from "./Dropdown.jsx";
import React, { useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Users,
  UserRound,
  Eye,
  EyeOff,
  LockKeyhole,
  ChartColumnIncreasing,
  Sparkles,
  LoaderCircle,
  CircleCheck,
  Star,
} from "lucide-react";
import { Brand } from "./Identity.jsx";
import { team, manager } from "../domain/team.js";
import { ease, useJourney } from "./TransitionProvider.jsx";

function Story() {
  const { reduced, exit } = useJourney();
  function reveal(delay) {
    return {
      initial: reduced ? false : { opacity: 0, y: 14 },
      animate: { opacity: 1, y: 0 },
      transition: {
        delay: reduced ? 0 : delay,
        duration: reduced ? 0 : 0.46,
        ease,
      },
    };
  }
  return (
    <section className="story">
      <svg
        className="wave"
        viewBox="0 0 720 220"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M-10 120 Q70 20 210 112 T520 140 Q680 118 740 42"
          stroke="#9777ff"
          fill="none"
          strokeWidth="2"
        />
        <path
          d="M-20 146 Q90 25 218 120 T502 155 Q650 108 730 157"
          fill="#635aff33"
          stroke="#6474fa"
        />
      </svg>
      <motion.div className="storyInner" animate={{ opacity: exit ? 0 : 1 }}>
        <motion.div className="wordmark" {...reveal(0)}>
          <Brand />
          <span>(Lite)</span>
        </motion.div>
        <div className="pitch">
          <motion.small {...reveal(0.06)}>
            Employee performance platform
          </motion.small>
          <motion.h1 {...reveal(0.12)}>
            Turn Reviews into
            <br />
            <em>Real Growth</em>
          </motion.h1>
          <motion.p {...reveal(0.18)}>
            Manage monthly check-ins, track progress, and get AI-powered
            insights for continuous improvement.
          </motion.p>
        </div>
        <div className="art" aria-hidden="true">
          <div className="glass">
            <b>
              <Star fill="white" />
              4.2 <span>+12%</span>
            </b>
            <svg viewBox="0 0 330 110">
              <path
                d="M18 88 Q190 108 296 16"
                stroke="#60c9ff"
                strokeWidth="5"
                fill="none"
              />
              <path d="M274 12 L310 4 L298 37Z" fill="#79dcff" />
            </svg>
            <div className="bars">
              {[26, 40, 45, 57, 70, 88].map((n, i) => (
                <motion.i
                  key={n}
                  style={{ height: n + "%" }}
                  initial={{ scaleY: reduced ? 1 : 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.65, delay: 0.18 + i * 0.075, ease }}
                />
              ))}
            </div>
          </div>
          <div className="floatCard">
            <Sparkles />
            <div>
              <b>AI Performance Coach</b>
              <br />
              Personalized insights and action plan
            </div>
          </div>
        </div>
        <div className="features">
          {[
            [ChartColumnIncreasing, "Monthly Reviews"],
            [Sparkles, "AI Insights"],
            [Users, "Team Management"],
          ].map(([Icon, label]) => (
            <div key={label}>
              <Icon />
              {label}
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
export default function Login({ busy, message, setMessage, onLogin, user }) {
  const [id, select] = useState(manager.id),
    [visible, show] = useState(false),
    [password, fill] = useState("");
  const [prior, setPrior] = useState(null);
  const lock = useRef(false);
  const { exit, reduced } = useJourney();
  const admin = id === manager.id,
    disabled = busy || !!user;
  function pick(next, quick = false) {
    if (disabled) return;
    if (!reduced && admin !== (next === manager.id))
      setPrior((admin ? [manager] : team).find((p) => p.id === id));
    select(next);
    show(false);
    fill(quick ? next + "123" : "");
    setMessage("");
  }
  async function submit(e) {
    e.preventDefault();
    if (lock.current || disabled) return;

    if (!password) {
      setMessage("Enter your password.");
      e.currentTarget.elements.password.focus();
      return;
    }
    lock.current = true;
    try {
      await onLogin(id, password);
    } finally {
      lock.current = false;
    }
  }
  return (
    <main className="access">
      <Story />
      <motion.section
        className="signin"
        animate={{ x: exit ? "100%" : 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <motion.form
          noValidate
          onSubmit={submit}
          aria-busy={busy}
          initial={reduced ? false : { x: 45, opacity: 0 }}
          animate={{ x: exit ? 35 : 0, opacity: exit ? 0 : 1 }}
          transition={{ duration: reduced ? 0 : exit ? 0.2 : 0.48, ease }}
        >
          <div className="intro">
            <span>
              <Users />
              Internal Tool &middot; Crystal Group
            </span>
            <h2>Welcome to Crystal People</h2>
            <p>Sign in to manage performance reviews</p>
          </div>
          <div className="roles" role="group" aria-label="Account type">
            {[manager, team[0]].map((p, i) => {
              const active = i ? !admin : admin;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => {
                    if (!active) pick(p.id);
                  }}
                >
                  {active && (
                    <motion.i
                      layoutId="role"
                      transition={{ duration: reduced ? 0 : 0.27, ease }}
                    />
                  )}
                  <span>
                    {i ? <UserRound /> : <Users />}
                    {i ? "Employee" : "Manager"}
                  </span>
                </button>
              );
            })}
          </div>
          <motion.div
            animate={{ x: message && !reduced ? [0, -5, 4, -3, 0] : 0 }}
            transition={{ duration: 0.26 }}
          >
            <label htmlFor="account">
              <UserRound />
              Account
            </label>
            <div className="accountBox">
              {prior && (
                <motion.div
                  aria-hidden="true"
                  className="ghostAccount"
                  key={prior.id}
                  initial={{ opacity: 1, x: 0 }}
                  animate={{ opacity: 0, x: admin ? 10 : -10 }}
                  transition={{ duration: 0.15, ease }}
                  onAnimationComplete={() => setPrior(null)}
                >
                  {prior.name} &middot; {prior.dept}
                </motion.div>
              )}

              <motion.div
                key={String(admin)}
                initial={reduced ? false : { opacity: 0, x: admin ? -10 : 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: reduced ? 0 : 0.26, ease }}
              >
                <Dropdown
                  label="Account"
                  id="account"
                  value={id}
                  disabled={disabled}
                  onChange={(v) => pick(v)}
                  options={(admin ? [manager] : team).map((p) => [
                    p.id,
                    p.name,
                    p,
                  ])}
                />
              </motion.div>
            </div>
            <label htmlFor="password">
              <LockKeyhole />
              Password
            </label>
            <div className="passBox">
              <input
                name="password"
                id="password"
                required
                autoComplete="current-password"
                type={visible ? "text" : "password"}
                placeholder="Enter demo password"
                disabled={disabled}
                value={password}
                aria-invalid={!!message}
                aria-describedby="hint"
                onChange={(e) => {
                  fill(e.target.value);
                  setMessage("");
                }}
              />
              <button
                disabled={disabled}
                type="button"
                onClick={() => show(!visible)}
                aria-label={visible ? "Hide password" : "Show password"}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <div id="hint">
              {message ? (
                <p role="alert">{message}</p>
              ) : (
                <>
                  Demo password <b>{id}123</b>
                </>
              )}
            </div>
          </motion.div>
          <button
            className="enter"
            data-state={user ? "success" : busy ? "loading" : "ready"}
            disabled={disabled}
            aria-live="polite"
          >
            {user ? (
              <motion.span
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: reduced ? 0 : 0.2, ease }}
              >
                <CircleCheck />
                Welcome back, {user.name}
              </motion.span>
            ) : busy ? (
              <>
                <LoaderCircle className="spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in <ArrowRight />
              </>
            )}
          </button>
          <div className="separator">Quick Demo Accounts</div>
          <div className="quick">
            {[manager, team[0]].map((p, i) => (
              <button
                key={p.id}
                disabled={disabled}
                type="button"
                onClick={() => pick(p.id, true)}
              >
                {i ? <UserRound /> : <Users />}
                <div>
                  <b>{i ? "Employee" : "Manager (Admin)"}</b>
                  <br />
                  {p.name}
                </div>
              </button>
            ))}
          </div>
        </motion.form>
      </motion.section>
    </main>
  );
}
