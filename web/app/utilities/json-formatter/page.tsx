"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, monoStyle } from "@/components/UtilityShell";

export default function JsonFormatter() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  function run(mode: "pretty" | "minify") {
    setError(null);
    try {
      const parsed = JSON.parse(input);
      setOutput(mode === "pretty" ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed));
    } catch (e) {
      setOutput("");
      setError(`Invalid JSON: ${e instanceof Error ? e.message : "could not parse"}`);
    }
  }

  return (
    <UtilityShell title="JSON Formatter" description="Validate JSON, then make it readable or compact.">
      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={9} placeholder='{"name": "AIFlow", "tools": [1, 2, 3]}' style={monoStyle} />
      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button className="btn btn-primary" disabled={!input.trim()} onClick={() => run("pretty")}>Prettify</button>
        <button className="btn btn-secondary" disabled={!input.trim()} onClick={() => run("minify")}>Minify</button>
      </div>
      <ErrorBox message={error} />
      {output && <textarea readOnly value={output} rows={12} style={{ ...monoStyle, marginTop: 16 }} />}
    </UtilityShell>
  );
}
