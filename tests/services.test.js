import test from "node:test";
import assert from "node:assert/strict";
import { generateCoach, polish } from "../server/gemini.js";
import { insert } from "../src/services/local.js";
const review = {
  employee_id: "rahul",
  scores: [4, 5, 3],
  month: "2025-01",
  feedback: "Share progress",
};
const coach = {
  summary: "Good",
  strength: "Attendance",
  focus: "Communication",
  actions: ["Meet weekly", "Send a weekly update"],
};
const response = (value) => async () =>
  Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }],
  });
test("coach returns two actions and drops unexpected fields", async () => {
  assert.deepEqual(
    await generateCoach(review, {}, response({ ...coach, other: true })),
    coach,
  );
});
test("invalid coaching and provider errors trigger fallback", async () => {
  await assert.rejects(
    generateCoach(review, {}, response({ ...coach, actions: [] })),
  );
  await assert.rejects(
    generateCoach(review, {}, async () => new Response(null, { status: 429 })),
  );
});
test("duplicate month cannot overwrite feedback", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let data = null;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => data, setItem: (_, value) => (data = value) },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  insert(review);
  assert.throws(() => insert(review), /Already reviewed/);
});

test("feedback actions send actual ratings and reject incomplete consistency responses", async () => {
  const prompts = new Set();
  for (const task of [0, 1, 2, 3]) {
    const result = await polish(
      review.feedback,
      {},
      async (url, options) => {
        const prompt = JSON.parse(options.body).contents[0].parts[0].text;
        assert(prompt.includes(JSON.stringify(review.scores)));
        assert(prompt.includes(review.feedback));
        prompts.add(prompt);
        return response({ draft: "Suggested wording", note: "Analysis" })();
      },
      { task, scores: review.scores },
    );
    assert.equal(result.draft, "Suggested wording");
  }
  assert.equal(prompts.size, 4);
  await assert.rejects(
    polish(review.feedback, {}, response({ draft: "Missing note" }), {
      task: 3,
      scores: review.scores,
    }),
  );
  await assert.rejects(
    polish(review.feedback, {}, response({ draft: "Invalid" }), {
      task: 0,
      scores: [0, 4, 5],
    }),
  );
});
