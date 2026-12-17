import React from "react";
import { Sparkles } from "lucide-react";
import { labels } from "../domain/team.js";
import { formatMonth, averageScore } from "../domain/reviews.js";
export default function ReviewCard({ review, busy, regenerate }) {
  const i = review.scores.indexOf(Math.min(...review.scores));
  const tips = [
    [
      "Use a checklist for every delivery.",
      "Review one sample with a peer each Friday.",
    ],
    [
      "Confirm your schedule every Monday.",
      "Discuss any scheduling conflicts at your weekly check-in.",
    ],
    [
      "Share a progress update every Tuesday.",
      "Ask a teammate for feedback twice this month.",
    ],
  ];
  const coach = review.coach;
  return (
    <article>
      <div className="flex justify-between">
        <h3>{formatMonth(review.month)}</h3>
        <b>{averageScore(review)} / 5</b>
      </div>
      <div className="metrics">
        {labels.map((l, k) => (
          <div key={l}>
            {l}
            <h3>{review.scores[k]} / 5</h3>
          </div>
        ))}
      </div>
      <b>Manager feedback</b>
      <div className="whitespace-pre-wrap break-words mt-2">
        {review.feedback}
      </div>
      {busy && regenerate ? (
        <section className="coach insightLoading" aria-busy="true">
          <Sparkles />
          Preparing insights...
          <i />
          <i />
          <i />
        </section>
      ) : (
        <section className="coach">
          <b className="flex items-center gap-2">
            <Sparkles />
            {coach ? "AI performance coach" : "Score-based tips · " + labels[i]}
          </b>
          {coach ? (
            <>
              <p>{coach.summary}</p>
              <p>
                <b>Strength</b> {coach.strength}
              </p>
              <p>
                <b>Focus</b> {coach.focus}
              </p>
            </>
          ) : (
            <>
              <p>
                <b>Strength</b>{" "}
                {labels[review.scores.indexOf(Math.max(...review.scores))]} ·{" "}
                {Math.max(...review.scores)}/5
              </p>
              <p>
                <b>{Math.min(...review.scores) === 5 ? "Maintain" : "Focus"}</b>{" "}
                {labels[i]} · {review.scores[i]}/5
              </p>
            </>
          )}
          <h4 className="mt-4 font-semibold">Action plan</h4>
          <ol className="list-decimal pl-5 mt-2">
            {(coach?.actions || tips[i]).map((a, j) => (
              <li key={j}>{a}</li>
            ))}
          </ol>
          {regenerate ? (
            <button
              className="primary"
              disabled={busy}
              onClick={() => regenerate(review)}
            >
              {busy
                ? "Preparing..."
                : coach
                  ? "Regenerate Insights"
                  : "Generate Insights"}
            </button>
          ) : (
            <p>Offline coaching uses ratings only. Gemini is not connected.</p>
          )}
        </section>
      )}
    </article>
  );
}
