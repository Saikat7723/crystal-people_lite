import React, { useState } from "react";
import { Search, CheckCircle2 } from "lucide-react";
import { Avatar } from "./Identity.jsx";
import { team } from "../domain/team.js";
export default function Directory({ busy, person, done, onSelect }) {
  const [query, setQuery] = useState(""),
    [pending, setPending] = useState(false);
  return (
    <aside>
      <div className="p-4">
        <div className="flex justify-between items-center">
          <b>Team directory</b>
          <button aria-pressed={pending} onClick={() => setPending(!pending)}>
            Pending only
          </button>
        </div>
        <label className="search">
          <Search />
          <input
            placeholder="Search team"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="list">
        {team
          .filter(
            (p) =>
              (!pending || !done(p)) &&
              (p.name + " " + p.dept)
                .toLowerCase()
                .includes(query.toLowerCase()),
          )
          .map((p) => (
            <button
              disabled={busy}
              key={p.id}
              aria-pressed={person === p}
              onClick={() => {
                onSelect(p);
              }}
            >
              <Avatar p={p} />
              <span>
                {p.name}
                <p>{p.dept}</p>
              </span>
              {done(p) && (
                <CheckCircle2
                  aria-label="Reviewed"
                  className="ml-auto text-teal-700"
                />
              )}
            </button>
          ))}
        <p className="empty">No matching employees</p>
      </div>
    </aside>
  );
}
