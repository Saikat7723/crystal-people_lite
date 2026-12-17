import React, {
  useState,
  useLayoutEffect,
  createContext,
  useContext,
} from "react";
import {
  MotionConfig,
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";
import { Brand } from "./Identity.jsx";
export const ease = [0.22, 1, 0.36, 1];
const Journey = createContext(null);
export const useJourney = () => useContext(Journey);
export default function TransitionProvider({ session, login, dashboard }) {
  const reduced = useReducedMotion();
  const returning = React.useRef(false);
  useLayoutEffect(() => {
    if (session.user) returning.current = true;
  }, [session.user]);
  const [phase, set] = useState("login");
  const stage = session.user ? phase : "login";
  const ready = stage === "covered" || stage === "dashboard";
  useLayoutEffect(() => {
    if (!session.user) {
      set("login");
      return;
    }
    if (stage === "login") set(reduced ? "dashboard" : "welcome");
    if (stage === "covered") {
      window.scrollTo(0, 0);
      const id = requestAnimationFrame(() => {
        document.querySelector(".content h2")?.focus({ preventScroll: true });
        set("dashboard");
      });
      return () => cancelAnimationFrame(id);
    }
  }, [stage, session.user, reduced]);
  const mobile = window.matchMedia("(max-width:850px)").matches;
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: reduced ? 0 : 0.35, ease }}
    >
      <Journey.Provider value={{ stage, reduced, exit: stage === "cover" }}>
        {ready ? (
          dashboard
        ) : (
          <div
            className={!session.user && returning.current ? "returnLogin" : ""}
          >
            {login}
          </div>
        )}
        <AnimatePresence>
          {["welcome", "cover", "covered"].includes(stage) && (
            <motion.div
              key="wipe"
              className="wipe"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.01 }}
              exit={{ x: "-100%", transition: { duration: 0.45, ease } }}
            >
              <motion.div
                className="curtain"
                initial={false}
                animate={
                  stage === "welcome"
                    ? {
                        opacity: 0,
                        scaleX: mobile ? 1 : 0.48,
                        scaleY: mobile ? 0 : 1,
                      }
                    : { opacity: 1, scaleX: 1, scaleY: 1 }
                }
                transition={{
                  duration: 0.5,
                  ease,
                  opacity: { duration: 0.16 },
                }}
                onAnimationComplete={() => {
                  if (stage === "cover") set("covered");
                }}
              />
              {stage === "welcome" ? (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.55 }}
                  onAnimationComplete={() => set("cover")}
                />
              ) : (
                <motion.div
                  className="centerBrand"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.24, duration: 0.2, ease }}
                >
                  <Brand />
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Journey.Provider>
    </MotionConfig>
  );
}
export function Entrance({ as = "div", delay = 0, from = "bottom", ...props }) {
  const { stage, reduced } = useJourney();
  const Tag = motion[as];
  const hidden = stage === "covered" && !reduced;
  return (
    <Tag
      {...props}
      initial={false}
      animate={{
        opacity: hidden ? 0 : 1,
        x: hidden && from === "left" ? -36 : 0,
        y: hidden ? (from === "top" ? -22 : from === "bottom" ? 22 : 0) : 0,
      }}
      transition={{
        duration: reduced ? 0 : 0.36,
        delay: reduced || hidden ? 0 : 0.13 + delay,
        ease,
      }}
    />
  );
}
