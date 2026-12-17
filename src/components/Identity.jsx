import React from "react";
import { Gem } from "lucide-react";
import { team } from "../domain/team.js";
export const Brand = () => (
  <strong className="flex items-center gap-2 text-xl">
    <Gem />
    Crystal People
  </strong>
);
export function Avatar({ p }) {
  return (
    <span className={"avatar tone" + (team.indexOf(p) % 3)}>
      {(p.name || "")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])}
    </span>
  );
}
