import React from "react";
import { team } from "../domain/team.js";
import { formatMonth } from "../domain/reviews.js";
export default function TeamStats({ monthly, month }) {
  return (
    <section className="stats">
      <div>
        <small>{formatMonth(month)} · Progress</small>
        <h3>
          {monthly.length} of {team.length} reviewed
        </h3>
        <progress max={team.length} value={monthly.length} />
      </div>
      <div>
        Pending<h3>{team.length - monthly.length}</h3>
      </div>
      <div>
        Team average
        <h3>
          {monthly.length
            ? (
                monthly.flatMap((r) => r.scores).reduce((a, b) => a + b) /
                (3 * monthly.length)
              ).toFixed(1)
            : "—"}{" "}
          / 5
        </h3>
      </div>
    </section>
  );
}
