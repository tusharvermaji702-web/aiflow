"use client";

import { useState } from "react";
import UtilityShell, { inputStyle } from "@/components/UtilityShell";

function words(s: string): string[] {
  return s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

const CONVERTERS: { label: string; fn: (s: string) => string }[] = [
  { label: "UPPERCASE", fn: (s) => s.toUpperCase() },
  { label: "lowercase", fn: (s) => s.toLowerCase() },
  { label: "Title Case", fn: (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) },
  { label: "Sentence case", fn: (s) => s.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase()) },
  { label: "camelCase", fn: (s) => words(s).map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join("") },
  { label: "PascalCase", fn: (s) => words(s).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join("") },
  { label: "snake_case", fn: (s) => words(s).map((w) => w.toLowerCase()).join("_") },
  { label: "kebab-case", fn: (s) => words(s).map((w) => w.toLowerCase()).join("-") },
];

export default function CaseConverter() {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard may be blocked; ignore */
    }
  }

  return (
    <UtilityShell title="Case Converter" description="Type or paste text and see it in every common case style.">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="Type or paste text…" style={inputStyle} />
      {text.trim() && (
        <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
          {CONVERTERS.map(({ label, fn }) => {
            const out = fn(text);
            return (
              <div key={label} style={{ display: "flex", gap: 10, alignItems: "center", padding: 10, border: "1px solid var(--line)", borderRadius: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 12, color: "var(--ink-faint)" }}>{label}</p>
                  <p style={{ fontSize: 14, wordBreak: "break-word", whiteSpace: "pre-wrap" }}>{out}</p>
                </div>
                <button className="btn btn-secondary" onClick={() => copy(out, label)}>
                  {copied === label ? "Copied" : "Copy"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </UtilityShell>
  );
}
