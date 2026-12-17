import { createClient } from "@supabase/supabase-js";
import { users, email } from "../src/domain/team.js";
const db = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);
for (const { id } of users) {
  const { error } = await db.auth.admin.createUser({
    email: email(id),
    password: id + "123",
    email_confirm: true,
    app_metadata: { staff_id: id },
  });
  if (error && error.code !== "email_exists") throw error;
  console.log(id);
}

const { error } = await db
  .from("staff")
  .upsert(
    users.map((p) => ({
      ...p,
      email: email(p.id),
      manager_id: p.id === "admin" ? null : "admin",
    })),
  );
if (error) throw error;
