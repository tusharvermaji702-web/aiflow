"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox } from "@/components/UtilityShell";
import { baseName, canvasToBlob, downloadBlob, loadImage } from "@/lib/fileutils";

export default function ColourInverter() {
  const [hex, setHex] = useState("#2f6b4f");
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState("image");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const n = parseInt(hex.slice(1), 16);
  const inverted = "#" + (0xffffff ^ n).toString(16).padStart(6, "0");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      const img = await loadImage(file);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < data.data.length; i += 4) {
        data.data[i] = 255 - data.data[i];
        data.data[i + 1] = 255 - data.data[i + 1];
        data.data[i + 2] = 255 - data.data[i + 2];
      }
      ctx.putImageData(data, 0, 0);
      const out = await canvasToBlob(canvas, "image/png");
      setBlob(out);
      setName(baseName(file.name));
      setPreview(URL.createObjectURL(out));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  return (
    <UtilityShell title="Colour Inverter" description="Invert a single colour, or invert every colour in an image.">
      <h2 style={{ fontSize: 17 }}>Invert a colour</h2>
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginTop: 12, flexWrap: "wrap" }}>
        <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} aria-label="Colour" style={{ width: 64, height: 64, border: "none", background: "none" }} />
        <span>→</span>
        <div style={{ width: 64, height: 64, borderRadius: 8, border: "1px solid var(--line)", background: inverted }} />
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 14 }}>{hex.toUpperCase()} → {inverted.toUpperCase()}</p>
      </div>

      <h2 style={{ fontSize: 17, marginTop: 28 }}>Invert an image</h2>
      <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} style={{ marginTop: 12 }} />
      <ErrorBox message={error} />
      {preview && blob && (
        <div style={{ marginTop: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Inverted preview" style={{ maxWidth: "100%", borderRadius: 8, border: "1px solid var(--line)" }} />
          <div style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={() => downloadBlob(blob, `${name}-inverted.png`)}>Download PNG</button>
          </div>
        </div>
      )}
    </UtilityShell>
  );
}
