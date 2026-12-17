import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { coachPlugin } from "./server/devCoach.js";
export default ({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    build:
      mode === "offline"
        ? { rolldownOptions: { output: { codeSplitting: false } } }
        : {},
    plugins: [tailwindcss(), coachPlugin(env)],
    define: {
      "import.meta.env.VITE_LOCAL_COACH": JSON.stringify(
        command === "serve" &&
          mode === "development" &&
          Boolean(env.GEMINI_API_KEY),
      ),
      ...(mode === "offline"
        ? {
            "import.meta.env.VITE_SUPABASE_URL": '""',
            "import.meta.env.VITE_SUPABASE_ANON_KEY": '""',
          }
        : {}),
    },
  };
};
