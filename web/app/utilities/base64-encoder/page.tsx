"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox, monoStyle } from "@/components/UtilityShell";

function encode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function decode(s: string): string {
  const bin = atob(s.replace(/\s+/g, ""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export default function Base64Page() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run(mode: "encode" | "decode") {
    setError(null);
    setOutput(null);
    try {
      setOutput(mode === "encode" ? encode(input) : decode(input));
    } catch {
      setError(mode === "decode" ? "That is not valid Base64 text." : "Could not encode that text.");
    }
  }

  return (
    <UtilityShell title="Base64 Encoder / Decoder" description="Convert text to Base64, or decode Base64 back to text.">
      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={6} placeholder="Paste text or Base64 here…" style={monoStyle} />
      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button className="btn btn-primary" disabled={!input} onClick={() => run("encode")}>Encode</button>
        <button className="btn btn-secondary" disabled={!input} onClick={() => run("decode")}>Decode</button>
      </div>
      <ErrorBox message={error} />
      {output !== null && (
        <ResultBox>
          <p style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-dark)", marginBottom: 8 }}>Result</p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 13, wordBreak: "break-all", whiteSpace: "pre-wrap" }}>{output}</p>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
