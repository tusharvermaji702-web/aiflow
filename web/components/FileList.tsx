"use client";

import { formatBytes } from "@/lib/fileutils";

export default function FileList({
  files,
  onChange,
  reorder = true,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  reorder?: boolean;
}) {
  function move(i: number, d: number) {
    const j = i + d;
    if (j < 0 || j >= files.length) return;
    const next = [...files];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }
  if (!files.length) return null;
  return (
    <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
      {files.map((f, i) => (
        <div key={`${f.name}-${i}`} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 8 }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 14, wordBreak: "break-all" }}>{i + 1}. {f.name} <span style={{ color: "var(--ink-faint)" }}>({formatBytes(f.size)})</span></span>
          {reorder && <button className="btn btn-secondary" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>}
          {reorder && <button className="btn btn-secondary" onClick={() => move(i, 1)} disabled={i === files.length - 1} aria-label="Move down">↓</button>}
          <button className="btn btn-secondary" onClick={() => onChange(files.filter((_, k) => k !== i))} aria-label="Remove">✕</button>
        </div>
      ))}
    </div>
  );
}
