import { PDFDocument } from "pdf-lib";
import { areas, delta, fmt, pct } from "../domain/report.js";
const safe = (v) =>
  '"' +
  String(v)
    .replace(/^[=+@\-\t\r]/, "'$&")
    .replaceAll('"', '""') +
  '"';
export function csv(r) {
  const i = r.filters.dim;
  return [
    [
      "Employee",
      "ID",
      "Department",
      "Month",
      ...areas,
      "Selected dimension",
      "Previous month",
      "Change",
    ],
    ...r.records.map((x) => [
      x.name,
      x.id,
      x.dept,
      x.month,
      x.quality,
      x.attendance,
      x.teamwork,
      fmt(x.overall),
      areas[i],
      fmt(x.previous),
      fmt(x.change),
    ]),
  ]
    .map((row) => row.map(safe).join(","))
    .join("\r\n");
}
async function pdf(r) {
  const doc = await PDFDocument.create(),
    c = document.createElement("canvas");
  c.width = 1588;
  c.height = 2246;
  const ctx = c.getContext("2d");
  ctx.scale(2, 2);
  const { summary: s, filters: f } = r,
    i = f.dim;
  const stamp = new Date().toLocaleString();
  function text(
    str,
    x,
    y,
    size = 13,
    bold = false,
    width = 710,
    color = "#122552",
  ) {
    ctx.fillStyle = color;
    ctx.font = (bold ? "bold " : "") + size + "px Inter, Arial";
    ctx.fillText(String(str), x, y, width);
  }
  function header() {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 794, 1123);
    ctx.fillStyle = "#102555";
    ctx.fillRect(0, 0, 794, 86);
    text(
      "Crystal People   /   Reports & Insights",
      36,
      53,
      23,
      true,
      480,
      "white",
    );
    text(stamp, 545, 51, 12, false, 215, "white");
    text(
      f.start +
        " to " +
        f.end +
        "   |   " +
        (f.dept || "All departments") +
        "   |   " +
        (f.employee ? r.people[0]?.name : "All employees") +
        "   |   " +
        areas[i],
      36,
      118,
      15,
      true,
    );
  }
  async function flush() {
    text("Crystal People     /     Confidential employee data", 36, 1090, 11);
    text(doc.getPageCount() + 1, 740, 1090);
    const img = await doc.embedPng(c.toDataURL());
    doc
      .addPage([595, 842])
      .drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
  }
  header();
  text(
    "Average   " +
      fmt(s.values[i]) +
      " / 5      Change   " +
      delta(s.change[i]) +
      "      Reviews   " +
      s.reviews +
      "      Coverage   " +
      pct(s.coverage),
    36,
    163,
    17,
    true,
  );
  text(
    "Previous period: " +
      r.before +
      " to " +
      r.until +
      "   |   " +
      pct(s.baseline) +
      " coverage" +
      (s.caution ? "   |   Change withheld due to coverage difference" : ""),
    36,
    189,
  );
  text("Monthly trend", 36, 235, 16, true);
  const x = (k) => 70 + (665 * k) / Math.max(1, r.monthly.length - 1);
  for (let k = 1; k <= 5; k++) {
    text(k, 40, 415 - 38 * k);
    ctx.fillStyle = "#e4ebf9";
    ctx.fillRect(68, 411 - 38 * k, 676, 1);
  }
  ctx.strokeStyle = "#1956cf";
  ctx.lineWidth = 2;
  r.monthly.forEach((m, k) => {
    if (k % Math.ceil(r.monthly.length / 8) === 0)
      text(m.month, x(k) - 20, 400, 11);
    if (m[i] == null) return;
    const prev = r.monthly[k - 1]?.[i],
      y = 411 - 38 * m[i];
    if (prev != null) {
      ctx.beginPath();
      ctx.moveTo(x(k - 1), 411 - 38 * prev);
      ctx.lineTo(x(k), y);
      ctx.stroke();
    }
    ctx.fillStyle = "#1956cf";
    ctx.fillRect(x(k) - 3, y - 3, 6, 6);
  });
  text("Rating distribution", 36, 450, 16, true);
  r.distribution.forEach((d, k) => {
    const y = 480 + k * 26;
    text(d.rating + "   " + d.name, 36, y);
    ctx.fillStyle = "#5389eb";
    ctx.fillRect(220, y - 11, 400 * (d.share || 0), 12);
    text(d.count + "   " + pct(d.share), 640, y);
  });
  let y = 635;
  const line = (arr, head = false) => {
    const coords = [36, 183, 299, 381, 428, 480, 536, 600, 680];
    arr.forEach((v, k) =>
      text(v, coords[k], y, 12, head, (coords[k + 1] || 760) - coords[k] - 5),
    );
    ctx.fillStyle = "#e2e8f5";
    ctx.fillRect(36, y + 9, 720, 1);
    y += 29;
  };
  const headings = () =>
    line(
      [
        "Employee",
        "Department",
        "Month",
        "Quality",
        "Attend.",
        "Team",
        "Overall",
        "Previous",
        "Change",
      ],
      true,
    );
  headings();
  for (const a of r.records) {
    if (y > 1050) {
      await flush();
      header();
      y = 160;
      headings();
    }
    line([
      a.name,
      a.dept,
      a.month,
      a.quality,
      a.attendance,
      a.teamwork,
      fmt(a.overall),
      fmt(a.previous),
      delta(a.change),
    ]);
  }
  await flush();
  return doc.save();
}
export async function download(report, type) {
  const data = type === "pdf" ? await pdf(report) : "\uFEFF" + csv(report);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data], {
      type: type === "pdf" ? "application/pdf" : "text/csv;charset=utf-8",
    }),
  );
  a.download =
    "Crystal-People-" +
    report.filters.start +
    "-" +
    report.filters.end +
    "." +
    type;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
