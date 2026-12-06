"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox, inputStyle } from "@/components/UtilityShell";
import { baseName, canvasToBlob, downloadBlob, extFor, formatBytes, loadImage } from "@/lib/fileutils";

export default function ImageConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [target, setTarget] = useState("image/png");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function convert() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const img = await loadImage(file);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      if (target === "image/jpeg") {
        ctx.fillStyle = "#ffffff"; // JPG has no transparency
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const blob = await canvasToBlob(canvas, target, 0.92);
      if (blob.type !== target) throw new Error("Your browser cannot create that format. Try PNG or JPG.");
      setResult({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Conversion failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <UtilityShell title="Image Converter" description="Convert an image between PNG, JPG and WebP.">
      <input type="file" accept="image/*" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
      <div className="field" style={{ marginTop: 16, maxWidth: 240 }}>
        <label>Convert to</label>
        <select value={target} onChange={(e) => setTarget(e.target.value)} style={inputStyle}>
          <option value="image/png">PNG</option>
          <option value="image/jpeg">JPG</option>
          <option value="image/webp">WebP</option>
        </select>
      </div>
      <button className="btn btn-primary" style={{ marginTop: 12 }} disabled={!file || busy} onClick={convert}>{busy ? "Converting…" : "Convert"}</button>
      <ErrorBox message={error} />
      {result && file && (
        <ResultBox>
          <p style={{ fontSize: 14 }}>{formatBytes(file.size)} → {formatBytes(result.blob.size)}</p>
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => downloadBlob(result.blob, `${baseName(file.name)}.${extFor(target)}`)}>Download</button>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
