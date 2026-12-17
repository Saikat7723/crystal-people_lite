import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  UserRound,
  Settings,
  Palette,
  CircleHelp,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  Monitor,
  X,
} from "lucide-react";
import { manager, email } from "../domain/team.js";
import { connected } from "../services/index.js";
import { ease } from "./TransitionProvider.jsx";
const Context = createContext(null);
export const useAccount = () => useContext(Context);
const modes = [
  ["Light", Sun],
  ["Dark", Moon],
  ["System", Monitor],
];
function Portrait({ user }) {
  const [failed, set] = useState(null);
  const src = user.avatar_url;
  const names = user.name.trim().split(/\s+/);
  return (
    <span className="portrait">
      {src && failed !== src && /^https:\/\//i.test(src) ? (
        <img
          alt=""
          referrerPolicy="no-referrer"
          src={src}
          onError={() => set(src)}
        />
      ) : (
        Array.from(new Set([0, names.length - 1]))
          .map((i) => names[i][0])
          .join("")
          .toUpperCase()
      )}
    </span>
  );
}
function Identity({ user, detail }) {
  return (
    <>
      <Portrait user={user} />
      <span className="acctText">
        <strong>{user.name}</strong>
        <span>{detail}</span>
      </span>
    </>
  );
}
export function AccountProvider({ session, children }) {
  const { user, busy, logout } = session;
  const role = user.id === manager.id ? "Manager" : "Employee";
  const address = connected ? user.email : email(user.id);
  const pref = "crystal.appearance." + user.id;
  const [mode, change] = useState(() => {
    try {
      return (
        modes.find(([m]) => m === localStorage.getItem(pref))?.[0] || "System"
      );
    } catch {
      return "System";
    }
  });
  const [system, setSystem] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystem(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  function setMode(m) {
    change(m);
    try {
      localStorage.setItem(pref, m);
    } catch {}
  }
  const night = mode === "System" ? system : mode === "Dark";
  const [anchor, open] = useState(null),
    [panel, show] = useState(""),
    [error, fail] = useState("");
  const origin = useRef(null),
    menu = useRef(null),
    dialog = useRef(null);
  const reduced = useReducedMotion();
  function close(focus = true) {
    open(null);
    if (focus) origin.current?.focus({ preventScroll: true });
  }
  function dismiss() {
    show("");
    fail("");
    close();
  }
  function launch(name) {
    close();
    show(name);
  }
  useLayoutEffect(() => {
    if (!anchor) return;
    const box = menu.current;
    function place() {
      const r = anchor.getBoundingClientRect(),
        side = anchor.closest(".mini") && innerWidth > 850;
      const below = r.top < box.offsetHeight + 12 && !side;
      box.style.left =
        Math.max(
          10,
          Math.min(
            innerWidth - box.offsetWidth - 10,
            side ? r.right + 20 : r.left,
          ),
        ) + "px";
      box.style.top =
        Math.max(
          10,
          Math.min(
            innerHeight - box.offsetHeight - 10,
            below
              ? r.bottom + 9
              : side
                ? r.bottom - box.offsetHeight
                : r.top - box.offsetHeight - 10,
          ),
        ) + "px";
    }
    function outside(e) {
      if (!box.contains(e.target) && !anchor.contains(e.target)) close(false);
    }
    function escape(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    }
    place();
    box.querySelector("button").focus({ preventScroll: true });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [anchor]);
  useLayoutEffect(() => {
    if (panel) {
      const d = dialog.current;
      d.showModal();
      return () => d.close();
    }
  }, [panel]);
  function move(e) {
    const list = [...e.currentTarget.querySelectorAll("button:not(:disabled)")],
      i = list.indexOf(document.activeElement);
    const n = {
      ArrowDown: i + 1,
      ArrowUp: i - 1,
      Home: 0,
      End: list.length - 1,
    }[e.key];
    if (n != null) {
      e.preventDefault();
      list[(n + list.length) % list.length].focus();
    }
    if (e.key === "Tab") {
      e.preventDefault();
      close();
    }
  }
  const appearance = (
    <div className="modes" role="group" aria-label="Appearance">
      {modes.map(([name, Icon]) => (
        <button
          key={name}
          aria-pressed={mode === name}
          onClick={() => setMode(name)}
        >
          <Icon />
          {name}
        </button>
      ))}
    </div>
  );
  const signing = panel === "Sign Out";
  const profile = panel === "View Profile";
  const choices = [
    ["View Profile", UserRound],
    ["Account Settings", Settings],
    ["Help & Support", CircleHelp],
  ];
  const info = [
    ["Full name", user.name],
    ["Employee ID", user.id],
    ["Email address", address],
    ["Department", user.dept],
    ["Designation", user.designation],
    ["Account role", role],
    [
      "Joining date",
      user.joining_date &&
        new Date(user.joining_date + "T12:00:00").toLocaleDateString(
          undefined,
          { dateStyle: "long" },
        ),
    ],
  ];
  return (
    <Context.Provider
      value={{
        user,
        role,
        night,
        setMode,
        anchor,
        toggle(el) {
          if (anchor === el) close();
          else {
            origin.current = el;
            open(el);
          }
        },
      }}
    >
      {children}
      {createPortal(
        <div className={"accountUI " + (night ? "dim" : "")}>
          <AnimatePresence>
            {anchor && (
              <motion.div
                className="accountPopup"
                role="group"
                aria-label="Account options"
                id="account-options"
                ref={menu}
                onKeyDown={move}
                initial={{ opacity: 0, y: reduced ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduced ? 0 : 8 }}
                transition={{ duration: reduced ? 0 : 0.2, ease }}
              >
                <div className="accountHeading">
                  <Identity user={user} detail={address} />
                </div>
                {choices.map(([label, Icon], i) => (
                  <React.Fragment key={label}>
                    {i === 2 && (
                      <section>
                        <div>
                          <Palette />
                          Appearance
                        </div>
                        {appearance}
                      </section>
                    )}
                    <button onClick={() => launch(label)}>
                      <Icon />
                      {label}
                    </button>
                  </React.Fragment>
                ))}
                <hr />
                <button
                  className="danger"
                  disabled={busy}
                  onClick={() => launch("Sign Out")}
                >
                  <LogOut />
                  Sign Out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          {panel && (
            <dialog
              ref={dialog}
              className={signing ? "confirm" : "drawer"}
              aria-labelledby="panelTitle"
              onCancel={(e) => {
                e.preventDefault();
                if (!busy) dismiss();
              }}
              onClick={(e) => {
                if (e.target === e.currentTarget && !busy) dismiss();
              }}
            >
              <div className="panelBody">
                <div className="panelTitle">
                  <h2 id="panelTitle">
                    {signing ? "Sign out of Crystal People?" : panel}
                  </h2>
                  <button aria-label="Close" disabled={busy} onClick={dismiss}>
                    <X />
                  </button>
                </div>
                {signing ? (
                  <>
                    <p>
                      Sign out of {address || "this account"} on this device?
                      Unsaved changes will be lost.
                    </p>
                    {error && <p role="alert">{error}</p>}
                    <div className="confirmActions">
                      <button disabled={busy} onClick={dismiss}>
                        Cancel
                      </button>
                      <button
                        className="confirmLogout"
                        disabled={busy}
                        onClick={async () => {
                          fail("");
                          if (!(await logout()))
                            fail(
                              "Sign out failed. Check your connection and retry.",
                            );
                        }}
                      >
                        <LogOut />
                        {busy ? "Signing out..." : "Confirm sign out"}
                      </button>
                    </div>
                  </>
                ) : profile ? (
                  <>
                    <div className="profileBanner">
                      <Identity user={user} detail={role} />
                    </div>
                    <dl>
                      {info
                        .filter(([, v]) => v)
                        .map(([label, v]) => (
                          <div key={label}>
                            <dt>{label}</dt>
                            <dd>{v}</dd>
                          </div>
                        ))}
                    </dl>
                  </>
                ) : panel === "Account Settings" ? (
                  <>
                    <div className="accountHeading">
                      <Identity user={user} detail={address} />
                    </div>
                    <h3>Appearance</h3>
                    <p>
                      Choose a theme for this account in this browser. System
                      follows your device.
                    </p>
                    {appearance}
                    <h3>Session</h3>
                    <p>
                      {connected ? "Supabase account" : "Local demo account"}{" "}
                      &middot; {role}
                    </p>
                    <button
                      className="danger"
                      disabled={busy}
                      onClick={() => launch("Sign Out")}
                    >
                      <LogOut />
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <h3>Using Crystal People</h3>
                    <details open>
                      <summary>
                        {role === "Manager"
                          ? "How do I submit a review?"
                          : "Where can I find my feedback?"}
                      </summary>
                      <p>
                        {role === "Manager"
                          ? "Select a month, then choose Review beside a pending employee. Rate all three categories and add written feedback. Check your ratings before submitting. Submitted reviews are final."
                          : "Open My Reviews and choose View beside the month. AI Insights shows available coaching for the selected review."}
                      </p>
                    </details>
                    <details>
                      <summary>Why are reviews missing?</summary>
                      <p>
                        {connected
                          ? "Check the selected month and account. Sign in again to reload the latest records."
                          : "Demo records are stored in this browser. Use the same browser profile and site for both accounts."}
                      </p>
                    </details>
                    <details>
                      <summary>How do I correct my profile?</summary>
                      <p>
                        Ask your organization&rsquo;s account administrator to
                        update your staff record. Include your employee ID and
                        the field to correct. Never share your password.
                      </p>
                    </details>
                  </>
                )}
              </div>
            </dialog>
          )}
        </div>,
        document.body,
      )}
    </Context.Provider>
  );
}
export function AccountButton({ compact = false }) {
  const { user, role, anchor, toggle } = useAccount();
  const ref = useRef(null);
  const expanded = !!anchor && anchor === ref.current;
  return (
    <button
      ref={ref}
      type="button"
      className={compact ? "acctTrigger topAcct" : "acctTrigger"}
      aria-label={compact ? "Account menu" : "Account for " + user.name}
      aria-expanded={expanded}
      aria-controls={expanded ? "account-options" : undefined}
      onClick={(e) => toggle(e.currentTarget)}
      onKeyDown={(e) => {
        if (!expanded && ["ArrowDown", "ArrowUp"].includes(e.key)) {
          e.preventDefault();
          toggle(e.currentTarget);
        }
      }}
    >
      <Identity user={user} detail={role} />
      <ChevronDown />
    </button>
  );
}
