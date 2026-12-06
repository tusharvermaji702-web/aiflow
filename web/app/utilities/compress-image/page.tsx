"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox } from "@/components/UtilityShell";
import { baseName, canvasToBlob, downloadBlob, extFor, formatBytes, loadImage } from "@/lib/fileutils";

export default function CompressImage() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(70);
  const [result, setResult] = useState<{ blob: Blob; type: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function compress() {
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
      const type = file.type === "image/webp" ? "image/webp" : "image/jpeg";
      if (type === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const blob = await canvasToBlob(canvas, type, quality / 100);
      setResult({ blob, type });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Compression failed.");
    } finally {
      setBusy(false);
    }
  }

  const saved = file && result ? Math.round((1 - result.blob.size / file.size) * 100) : 0;

  return (
    <UtilityShell title="Compress Image" description="Reduce an image's file size by lowering its quality. Output is JPG (or WebP for WebP files).">
      <input type="file" accept="image/*" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
      <div className="field" style={{ marginTop: 16 }}>
        <label>Quality: {quality}%</label>
        <input type="range" min={10} max={95} value={quality} onChange={(e) => setQuality(Number(e.target.value))} style={{ width: "100%" }} />
      </div>
      <button className="btn btn-primary" style={{ marginTop: 12 }} disabled={!file || busy} onClick={compress}>{busy ? "Compressing…" : "Compress"}</button>
      <ErrorBox message={error} />
      {result && file && (
        <ResultBox>
          <p style={{ fontSize: 15 }}>{formatBytes(file.size)} → <strong>{formatBytes(result.blob.size)}</strong></p>
          <p style={{ fontSize: 13, marginTop: 4 }}>
            {saved > 0 ? `${saved}% smaller.` : "No saving at this quality — the file is not smaller. Try a lower quality."}
          </p>
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => downloadBlob(result.blob, `${baseName(file.name)}-compressed.${extFor(result.type)}`)}>Download</button>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
