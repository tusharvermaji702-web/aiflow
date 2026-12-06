"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, inputStyle } from "@/components/UtilityShell";
import { baseName, downloadBlob } from "@/lib/fileutils";

function parseRange(spec: string, total: number): number[] {
  const out: number[] = [];
  for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) throw new Error(`"${part}" is not a valid page or range. Use a format like 1,3,5-7.`);
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b < a || b > total) throw new Error(`Pages must be between 1 and ${total}, and ranges must go upwards.`);
    for (let p = a; p <= b; p++) if (!out.includes(p)) out.push(p);
  }
  if (!out.length) throw new Error("Enter at least one page.");
  return out;
}

export default function ExtractPages() {
  const [file, setFile] = useState<File | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [spec, setSpec] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    setTotal(null);
    setFile(f);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await f.arrayBuffer());
      setTotal(doc.getPageCount());
    } catch {
      setError("This PDF could not be read. It may be damaged or password-protected.");
    }
  }

  async function extract() {
    if (!file || !total) return;
    setBusy(true);
    setError(null);
    try {
      const pages = parseRange(spec, total);
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(await file.arrayBuffer());
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, pages.map((p) => p - 1));
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${baseName(file.name)}-pages.pdf`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <UtilityShell title="Extract PDF Pages" description="Keep only the pages you need, such as 1,3,5-7.">
      <input type="file" accept="application/pdf,.pdf" onChange={(e) => onFile(e.target.files?.[0])} />
      {total && (
        <div style={{ marginTop: 16 }}>
          <p style={{ fontSize: 13, color: "var(--ink-soft)" }}>This PDF has {total} pages.</p>
          <div className="field" style={{ marginTop: 8 }}>
            <label>Pages to keep</label>
            <input value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="e.g. 1,3,5-7" style={inputStyle} />
          </div>
          <button className="btn btn-primary" style={{ marginTop: 12 }} disabled={!spec.trim() || busy} onClick={extract}>
            {busy ? "Working…" : "Extract and download"}
          </button>
        </div>
      )}
      <ErrorBox message={error} />
    </UtilityShell>
  );
}
