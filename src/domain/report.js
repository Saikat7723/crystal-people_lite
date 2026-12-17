export const areas = [
  "Output Quality",
  "Attendance",
  "Teamwork",
  "Overall Performance",
];
export const ratingNames = [
  "Needs Support",
  "Needs Improvement",
  "Meets Expectations",
  "Exceeds Expectations",
  "Excellent",
];
export const fmt = (n) => (n == null ? "N/A" : n.toFixed(2));
export const pct = (n) => (n == null ? "N/A" : Math.round(n * 100) + "%");
export const delta = (n) => (n == null ? "N/A" : (n > 0 ? "+" : "") + fmt(n));
export function shift(month, n) {
  const d = new Date(month + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}
export function period(f) {
  if (
    ![f.start, f.end].every(
      (m) => typeof m === "string" && /^[1-9]\d{3}-(0[1-9]|1[012])$/.test(m),
    ) ||
    f.end < f.start ||
    ![0, 1, 2, 3].includes(f.dim)
  )
    throw Error("Choose a valid month range and dimension.");
  const months = [];
  for (let m = f.start; m <= f.end; m = shift(m, 1)) {
    if (months.length >= 120) throw Error("Select up to ten years per report.");
    months.push(m);
  }
  return {
    months,
    before: shift(f.start, -months.length),
    until: shift(f.start, -1),
  };
}
const score = (r, i) =>
  i === 3 ? r.scores.reduce((a, b) => a + b, 0) / 3 : r.scores[i];
const mean = (rs, i) =>
  rs.length ? rs.reduce((s, r) => s + score(r, i), 0) / rs.length : null;
const avg = (rs) => areas.map((_, i) => mean(rs, i));
const diff = (n, p) =>
  n == null || p == null ? null : Math.round((n - p) * 100) / 100;
export const fields = [
  "name",
  "dept",
  "month",
  "quality",
  "attendance",
  "teamwork",
  "overall",
  "previous",
  "change",
];
export function tablePage(
  records,
  {
    query = "",
    column = "",
    sort = "month",
    desc = true,
    page = 0,
    size = 10,
  } = {},
) {
  const compare = fields.includes(sort) ? sort : "month";
  const term = String(query).trim().toLowerCase();
  const hits = records.filter((r) =>
    (fields.includes(column) ? [column] : fields).some((k) =>
      String(typeof r[k] === "number" ? fmt(r[k]) : (r[k] ?? ""))
        .toLowerCase()
        .includes(term),
    ),
  );
  hits.sort((a, b) => {
    const x = a[compare],
      y = b[compare];
    if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
    return (
      (desc ? -1 : 1) * (typeof x === "number" ? x - y : x.localeCompare(y))
    );
  });
  const count = [5, 10, 20, 50].includes(size) ? size : 10;
  const index = Math.min(
    Math.max(0, Math.floor(Number(page) || 0)),
    Math.max(0, Math.ceil(hits.length / count) - 1),
  );
  return {
    items: hits.slice(index * count, (index + 1) * count),
    total: hits.length,
    index,
  };
}
export function analyze(staff, rows, f) {
  const { months, before, until } = period(f);
  const people = staff.filter(
    (p) =>
      (!f.dept || p.dept === f.dept) && (!f.employee || p.id === f.employee),
  );
  const ids = new Map(people.map((p) => [p.id, p]));
  const scope = rows.filter(
    (r) => ids.has(r.employee_id) && r.month >= before && r.month <= f.end,
  );
  const current = scope.filter((r) => r.month >= f.start),
    previous = scope.filter((r) => r.month < f.start);
  const dimensions = f.dim === 3 ? [0, 1, 2] : [f.dim];
  function stats(now, old, count) {
    const slots = count * months.length,
      coverage = slots ? now.length / slots : null,
      baseline = slots ? old.length / slots : null;
    const caution = !!(
      now.length &&
      old.length &&
      Math.abs(coverage - baseline) > 0.20000001
    );
    const values = avg(now),
      past = avg(old);
    return {
      values,
      past,
      change: values.map((n, i) => (caution ? null : diff(n, past[i]))),
      coverage,
      baseline,
      caution,
      slots,
      count,
      reviewed: new Set(now.map((r) => r.employee_id)).size,
      reviews: now.length,
      previousCount: old.length,
    };
  }
  const summary = stats(current, previous, people.length);
  const top = dimensions.filter(
    (i) =>
      summary.values[i] != null &&
      summary.values[i] ===
        Math.max(...dimensions.map((k) => summary.values[k])),
  );
  const monthly = months.map((month) => {
    const list = current.filter((r) => r.month === month);
    return {
      month,
      count: list.length,
      ...avg(list),
      previous: mean(
        previous.filter((r) => r.month === shift(month, -months.length)),
        f.dim,
      ),
    };
  });
  const distribution = ratingNames.map((name, k) => {
    const count = current.reduce(
      (sum, r) => sum + dimensions.filter((i) => r.scores[i] === k + 1).length,
      0,
    );
    return {
      name,
      rating: k + 1,
      count,
      share: current.length
        ? count / (current.length * dimensions.length)
        : null,
    };
  });
  const prior = new Map(scope.map((r) => [r.employee_id + ":" + r.month, r]));
  const records = current.map((r) => {
    const p = ids.get(r.employee_id),
      last = prior.get(p.id + ":" + shift(r.month, -1)),
      value = score(r, f.dim),
      prev = last ? score(last, f.dim) : null;
    return {
      id: p.id,
      name: p.name,
      dept: p.dept,
      month: r.month,
      quality: r.scores[0],
      attendance: r.scores[1],
      teamwork: r.scores[2],
      overall: score(r, 3),
      value,
      previous: prev,
      change: diff(value, prev),
      feedback: r.feedback,
    };
  });
  const departments = [...new Set(people.map((p) => p.dept))]
    .map((name) => {
      const match = (r) => ids.get(r.employee_id).dept === name;
      return {
        name,
        ...stats(
          current.filter(match),
          previous.filter(match),
          people.filter((p) => p.dept === name).length,
        ),
      };
    })
    .sort((a, b) => (b.values[f.dim] ?? -1) - (a.values[f.dim] ?? -1));
  const version = JSON.stringify([
    f.start,
    f.end,
    f.dim,
    f.dept,
    f.employee,
    people.map((p) => [p.id, p.dept]),
    scope.map((r) => [r.employee_id, r.month, r.scores]),
  ]);
  return {
    months,
    before,
    until,
    people,
    records,
    departments,
    distribution,
    summary,
    top,
    monthly,
    dimensions,
    filters: f,
    version,
    updated: new Date().toISOString(),
  };
}
export const sections = [
  "Executive summary",
  "Strengths",
  "Improvement opportunities",
  "Performance changes",
  "Departments",
  "Manager actions",
  "Coverage and limitations",
];
export function evidence(report) {
  const { summary: s, filters: f, departments, dimensions } = report,
    i = f.dim;
  const facts = [
    areas[i] +
      " average " +
      fmt(s.values[i]) +
      " out of 5 across " +
      s.reviews +
      " reviews.",
    "Coverage " +
      pct(s.coverage) +
      " across " +
      s.slots +
      " employee-months. Prior coverage " +
      pct(s.baseline) +
      ".",
    s.caution
      ? "Comparison withheld because coverage differs by more than 20 percentage points."
      : s.change[i] == null
        ? "Insufficient previous data."
        : "Change versus prior period " + delta(s.change[i]) + " points.",
    ...dimensions.map((k) => areas[k] + " average " + fmt(s.values[k]) + "."),
    ...departments.map(
      (d, k) =>
        "Group " +
        (k + 1) +
        " average " +
        fmt(d.values[i]) +
        ", coverage " +
        pct(d.coverage) +
        ".",
    ),
  ];
  return facts;
}
