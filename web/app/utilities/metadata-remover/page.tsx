"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox } from "@/components/UtilityShell";
import { baseName, canvasToBlob, downloadBlob, extFor, formatBytes, loadImage } from "@/lib/fileutils";

export default function MetadataRemover() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<{ blob: Blob; type: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function strip() {
    if (!file) return;
    setError(null);
    setResult(null);
    try {
      const img = await loadImage(file);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      const type = file.type === "image/jpeg" || file.type === "image/webp" ? file.type : "image/png";
      setResult({ blob: await canvasToBlob(canvas, type, 0.95), type });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not process this image.");
    }
  }

  return (
    <UtilityShell title="Metadata Remover" description="Re-save an image without its hidden EXIF data, such as camera details and GPS location.">
      <input type="file" accept="image/*" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" disabled={!file} onClick={strip}>Remove metadata</button>
      </div>
      <ErrorBox message={error} />
      {result && file && (
        <ResultBox>
          <p style={{ fontSize: 14 }}>Done. Only the pixels were kept. {formatBytes(file.size)} → {formatBytes(result.blob.size)}</p>
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => downloadBlob(result.blob, `${baseName(file.name)}-clean.${extFor(result.type)}`)}>Download clean image</button>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
