"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox } from "@/components/UtilityShell";
import FileList from "@/components/FileList";
import { downloadBlob } from "@/lib/fileutils";

export default function MergePdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function add(list: FileList | null) {
    if (!list) return;
    setFiles((f) => [...f, ...Array.from(list).filter((x) => x.type === "application/pdf" || x.name.toLowerCase().endsWith(".pdf"))]);
  }

  async function merge() {
    setBusy(true);
    setError(null);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const out = await PDFDocument.create();
      for (const f of files) {
        let src;
        try {
          src = await PDFDocument.load(await f.arrayBuffer());
        } catch {
          throw new Error(`"${f.name}" could not be read. It may be damaged or password-protected.`);
        }
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      const bytes = await out.save();
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), "merged.pdf");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Merging failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <UtilityShell title="Merge PDF" description="Join several PDF files into one. Use the arrows to set the order.">
      <input type="file" accept="application/pdf,.pdf" multiple onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <FileList files={files} onChange={setFiles} />
      <button className="btn btn-primary" style={{ marginTop: 14 }} disabled={files.length < 2 || busy} onClick={merge}>
        {busy ? "Merging…" : "Merge and download"}
      </button>
      {files.length === 1 && <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 8 }}>Add at least one more PDF.</p>}
      <ErrorBox message={error} />
    </UtilityShell>
  );
}
