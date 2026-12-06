"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox, inputStyle } from "@/components/UtilityShell";
import { baseName, canvasToBlob, downloadBlob, extFor, formatBytes, loadImage } from "@/lib/fileutils";

export default function ImageResizer() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [w, setW] = useState(0);
  const [h, setH] = useState(0);
  const [lock, setLock] = useState(true);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    setResult(null);
    try {
      const i = await loadImage(f);
      setFile(f);
      setImg(i);
      setW(i.naturalWidth);
      setH(i.naturalHeight);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open the image.");
    }
  }

  function changeW(v: number) {
    setW(v);
    if (lock && img) setH(Math.max(1, Math.round((v * img.naturalHeight) / img.naturalWidth)));
  }
  function changeH(v: number) {
    setH(v);
    if (lock && img) setW(Math.max(1, Math.round((v * img.naturalWidth) / img.naturalHeight)));
  }

  async function resize() {
    if (!img || !file) return;
    if (w < 1 || h < 1 || w > 10000 || h > 10000) {
      setError("Width and height must be between 1 and 10000 pixels.");
      return;
    }
    setError(null);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
    const type = ["image/jpeg", "image/webp"].includes(file.type) ? file.type : "image/png";
    const blob = await canvasToBlob(canvas, type, 0.92);
    setResult({ blob, url: URL.createObjectURL(blob) });
  }

  const type = file && ["image/jpeg", "image/webp"].includes(file.type) ? file.type : "image/png";

  return (
    <UtilityShell title="Image Resizer" description="Change an image's width and height in pixels.">
      <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
      <ErrorBox message={error} />
      {img && file && (
        <div style={{ marginTop: 16 }}>
          <p style={{ fontSize: 13, color: "var(--ink-soft)" }}>Original: {img.naturalWidth} × {img.naturalHeight}px, {formatBytes(file.size)}</p>
          <div style={{ display: "flex", gap: 12, marginTop: 12, alignItems: "end", flexWrap: "wrap" }}>
            <div className="field" style={{ flex: 1, minWidth: 120 }}>
              <label>Width (px)</label>
              <input type="number" min={1} value={w} onChange={(e) => changeW(Number(e.target.value))} style={inputStyle} />
            </div>
            <div className="field" style={{ flex: 1, minWidth: 120 }}>
              <label>Height (px)</label>
              <input type="number" min={1} value={h} onChange={(e) => changeH(Number(e.target.value))} style={inputStyle} />
            </div>
            <label style={{ fontSize: 14, paddingBottom: 12 }}>
              <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} /> Keep proportions
            </label>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={resize}>Resize</button>
        </div>
      )}
      {result && file && (
        <ResultBox>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={result.url} alt="Resized preview" style={{ maxWidth: "100%", borderRadius: 8 }} />
          <p style={{ fontSize: 13, marginTop: 8 }}>{w} × {h}px, {formatBytes(result.blob.size)}</p>
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => downloadBlob(result.blob, `${baseName(file.name)}-${w}x${h}.${extFor(type)}`)}>Download</button>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
