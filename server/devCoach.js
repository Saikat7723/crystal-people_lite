import { handleReports } from "../api/reports.js";
import { handleCoach } from "../api/coach.js";
import { generateCoach, polish } from "./gemini.js";
export function coachPlugin(env, generate = generateCoach, improve = polish) {
  return {
    name: "dev-coach",
    configureServer(server) {
      for (const path of ["/api/coach", "/api/reports"])
        server.middlewares.use(path, async (req, res) => {
          res.status = (n) => {
            res.statusCode = n;
            return res;
          };
          res.json = (data) => {
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(data));
          };
          if (
            req.method !== "POST" ||
            !req.headers["content-type"]?.startsWith("application/json")
          )
            return res.status(400).end();
          try {
            let body = "";
            req.setEncoding("utf8");
            for await (const chunk of req) {
              body += chunk;
              if (body.length > 12000) return res.status(413).end();
            }
            req.body = JSON.parse(body);
            if (path === "/api/reports")
              return await handleReports(req, res, env);
            if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
              return await handleCoach(req, res, env);
            if (!env.GEMINI_API_KEY) return res.status(503).end();
            if (
              !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
                req.socket.remoteAddress,
              ) ||
              req.headers.origin !== "http://" + req.headers.host ||
              !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(
                req.headers.host,
              )
            )
              return res.status(403).end();
            if (req.body.action === "feedback")
              return res.json(
                await improve(req.body.text, env, fetch, req.body),
              );
            const { scores, month, feedback, prior } = req.body;
            if (
              !Array.isArray(scores) ||
              scores.length !== 3 ||
              !scores.every((n) => Number.isInteger(n) && n >= 1 && n <= 5) ||
              typeof feedback !== "string" ||
              feedback.length > 1500 ||
              !Array.isArray(prior) ||
              prior.length > 5
            )
              return res.status(400).end();
            res.json(await generate({ scores, month, feedback, prior }, env));
          } catch (error) {
            if (error.status === 429) return res.status(429).end();
            if (error.name === "TimeoutError") return res.status(504).end();
            res.status(502).end();
          }
        });
    },
  };
}
