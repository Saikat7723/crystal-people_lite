export const monthAt = (i) => {
  let d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - i);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
};
export const currentMonth = monthAt(0);
export const formatMonth = (m) =>
  new Date(m + "-01T12:00").toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
export const averageScore = (r) =>
  (r.scores.reduce((a, b) => a + b) / 3).toFixed(2);

