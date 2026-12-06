"use client";

import { useMemo, useState } from "react";
import UtilityShell, { inputStyle } from "@/components/UtilityShell";

type Row = { kind: "same" | "add" | "del"; text: string };

// Line-level diff using a longest-common-subsequence table.
function diffLines(a: string[], b: string[]): Row[] {
  const n = a.length, m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const rows: Row[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { rows.push({ kind: "same", text: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) rows.push({ kind: "del", text: a[i++] });
    else rows.push({ kind: "add", text: b[j++] });
  }
  while (i < n) rows.push({ kind: "del", text: a[i++] });
  while (j < m) rows.push({ kind: "add", text: b[j++] });
  return rows;
}

export default function DiffChecker() {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const rows = useMemo(() => {
    if (!left && !right) return [];
    if (left.split("\n").length * right.split("\n").length > 4_000_000) return null;
    return diffLines(left.split("\n"), right.split("\n"));
  }, [left, right]);
  const added = rows?.filter((r) => r.kind === "add").length ?? 0;
  const removed = rows?.filter((r) => r.kind === "del").length ?? 0;

  return (
    <UtilityShell title="Diff Checker" description="Paste two versions of a text to see what was added and removed.">
      <div className="grid-2" style={{ gap: 16 }}>
        <textarea value={left} onChange={(e) => setLeft(e.target.value)} rows={8} placeholder="Original text" style={{ ...inputStyle, fontFamily: "var(--font-mono)" }} />
        <textarea value={right} onChange={(e) => setRight(e.target.value)} rows={8} placeholder="Changed text" style={{ ...inputStyle, fontFamily: "var(--font-mono)" }} />
      </div>
      {rows === null && <p style={{ marginTop: 16, color: "#8a3a3a", fontSize: 14 }}>These texts are too long to compare here.</p>}
      {rows && rows.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <p style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 8 }}>{added} added, {removed} removed</p>
          <div style={{ border: "1px solid var(--line)", borderRadius: 8, overflow: "auto", fontFamily: "var(--font-mono)", fontSize: 13 }}>
            {rows.map((r, i) => (
              <div key={i} style={{ padding: "2px 10px", whiteSpace: "pre-wrap", background: r.kind === "add" ? "#e6f4ea" : r.kind === "del" ? "#fdecec" : "transparent" }}>
                {r.kind === "add" ? "+ " : r.kind === "del" ? "- " : "  "}{r.text || " "}
              </div>
            ))}
          </div>
        </div>
      )}
    </UtilityShell>
  );
}
