"use client";

import { useEffect, useRef, useState } from "react";
import UtilityShell, { ErrorBox, inputStyle } from "@/components/UtilityShell";
import { baseName, canvasToBlob, downloadBlob, loadImage } from "@/lib/fileutils";

export default function ImageCropper() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    try {
      const i = await loadImage(f);
      setFile(f);
      setImg(i);
      setCrop({ x: 0, y: 0, w: i.naturalWidth, h: i.naturalHeight });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open the image.");
    }
  }

  function update(key: "x" | "y" | "w" | "h", v: number) {
    if (!img) return;
    const val = Math.max(0, Math.round(v || 0));
    setCrop((c) => {
      const n = { ...c, [key]: val };
      n.x = Math.min(n.x, img.naturalWidth - 1);
      n.y = Math.min(n.y, img.naturalHeight - 1);
      n.w = Math.max(1, Math.min(n.w, img.naturalWidth - n.x));
      n.h = Math.max(1, Math.min(n.h, img.naturalHeight - n.y));
      return n;
    });
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const scale = Math.min(1, 600 / crop.w);
    canvas.width = Math.max(1, Math.round(crop.w * scale));
    canvas.height = Math.max(1, Math.round(crop.h * scale));
    canvas.getContext("2d")!.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height);
  }, [img, crop]);

  async function download() {
    if (!img || !file) return;
    const canvas = document.createElement("canvas");
    canvas.width = crop.w;
    canvas.height = crop.h;
    canvas.getContext("2d")!.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
    downloadBlob(await canvasToBlob(canvas, "image/png"), `${baseName(file.name)}-cropped.png`);
  }

  return (
    <UtilityShell title="Image Cropper" description="Choose the area to keep by its position and size, and watch the preview update.">
      <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
      <ErrorBox message={error} />
      {img && (
        <div style={{ marginTop: 16 }}>
          <p style={{ fontSize: 13, color: "var(--ink-soft)" }}>Image size: {img.naturalWidth} × {img.naturalHeight}px</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 12, marginTop: 12 }}>
            {(["x", "y", "w", "h"] as const).map((k) => (
              <div className="field" key={k}>
                <label>{{ x: "Left (x)", y: "Top (y)", w: "Width", h: "Height" }[k]}</label>
                <input type="number" min={0} value={crop[k]} onChange={(e) => update(k, Number(e.target.value))} style={inputStyle} />
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, border: "1px solid var(--line)", borderRadius: 8, padding: 8, overflow: "auto" }}>
            <canvas ref={canvasRef} style={{ maxWidth: "100%" }} />
          </div>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={download}>Download cropped PNG</button>
        </div>
      )}
    </UtilityShell>
  );
}
