export const team = [
  "Rahul Sharma",
  "Priya Mehta",
  "Amit Kapoor",
  "Aisha Khan",
  "Dev Patel",
  "Isha Rao",
  "Kabir Singh",
  "Leena Das",
  "Manav Jain",
  "Nisha Sen",
  "Omar Shah",
  "Pooja Reddy",
  "Ravi Nair",
  "Sara Ali",
  "Tanvi Gupta",
  "Uday Roy",
  "Varun Bose",
  "Yash Verma",
  "Zoya Mir",
  "Neha Kumar",
].map((name, i) => ({
  name,
  id: name.split(" ")[0].toLowerCase(),
  dept: ["Engineering", "Design", "Operations", "Marketing", "Sales"][i % 5],
}));
export const manager = { name: "Ananya Iyer", id: "admin", dept: "Manager" };
export const users = [manager, ...team];
export const email = (id) => id + "@demo.crystal.example";
export const labels = ["Output quality", "Attendance", "Teamwork"];
