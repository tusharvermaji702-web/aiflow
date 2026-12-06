"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox } from "@/components/UtilityShell";
import FileList from "@/components/FileList";
import { downloadBlob } from "@/lib/fileutils";

export default function FilesToZip() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function zip() {
    setBusy(true);
    setError(null);
    try {
      const JSZip = (await import("jszip")).default;
      const z = new JSZip();
      const seen = new Map<string, number>();
      for (const f of files) {
        const n = seen.get(f.name) ?? 0;
        seen.set(f.name, n + 1);
        const name = n ? f.name.replace(/(\.[^.]*)?$/, ` (${n})$1`) : f.name;
        z.file(name, f);
      }
      downloadBlob(await z.generateAsync({ type: "blob", compression: "DEFLATE" }), "files.zip");
    } catch {
      setError("Could not create the ZIP file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <UtilityShell title="Files to ZIP" description="Bundle any files into a single ZIP archive.">
      <input type="file" multiple onChange={(e) => { setFiles((f) => [...f, ...Array.from(e.target.files ?? [])]); e.target.value = ""; }} />
      <FileList files={files} onChange={setFiles} reorder={false} />
      <button className="btn btn-primary" style={{ marginTop: 14 }} disabled={!files.length || busy} onClick={zip}>
        {busy ? "Zipping…" : "Create ZIP"}
      </button>
      <ErrorBox message={error} />
    </UtilityShell>
  );
}
