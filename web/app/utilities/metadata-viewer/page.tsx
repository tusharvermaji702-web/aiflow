"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox } from "@/components/UtilityShell";
import { formatBytes, loadImage } from "@/lib/fileutils";

async function hasExif(file: File): Promise<boolean | null> {
  if (file.type !== "image/jpeg") return null;
  const bytes = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
  for (let i = 0; i < bytes.length - 10; i++) {
    if (bytes[i] === 0xff && bytes[i + 1] === 0xe1 && bytes[i + 4] === 0x45 && bytes[i + 5] === 0x78 && bytes[i + 6] === 0x69 && bytes[i + 7] === 0x66) return true;
  }
  return false;
}

export default function MetadataViewer() {
  const [rows, setRows] = useState<[string, string][] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    setNote(null);
    const out: [string, string][] = [
      ["File name", f.name],
      ["Type", f.type || "unknown"],
      ["Size", `${formatBytes(f.size)} (${f.size.toLocaleString()} bytes)`],
      ["Last modified", new Date(f.lastModified).toLocaleString()],
    ];
    try {
      if (f.type.startsWith("image/")) {
        const img = await loadImage(f);
        out.push(["Dimensions", `${img.naturalWidth} × ${img.naturalHeight} px`]);
        const exif = await hasExif(f);
        if (exif === true) setNote("This JPG contains EXIF metadata. It may include camera details, date taken and sometimes GPS location. Use the Metadata Remover to strip it.");
        else if (exif === false) setNote("No EXIF metadata block found in this JPG.");
      }
      setRows(out);
    } catch (e) {
      setRows(null);
      setError(e instanceof Error ? e.message : "Could not read this file.");
    }
  }

  return (
    <UtilityShell title="Metadata Viewer" description="See the basic details stored with a file, and whether an image carries hidden EXIF data.">
      <input type="file" onChange={(e) => onFile(e.target.files?.[0])} />
      <ErrorBox message={error} />
      {rows && (
        <ResultBox>
          <div style={{ display: "grid", gap: 6 }}>
            {rows.map(([k, v]) => (
              <div key={k} style={{ display: "flex", gap: 12, fontSize: 14 }}>
                <span style={{ width: 130, color: "var(--ink-soft)", flexShrink: 0 }}>{k}</span>
                <span style={{ wordBreak: "break-all" }}>{v}</span>
              </div>
            ))}
          </div>
          {note && <p style={{ marginTop: 12, fontSize: 13 }}>{note}</p>}
        </ResultBox>
      )}
    </UtilityShell>
  );
}
