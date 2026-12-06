"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox } from "@/components/UtilityShell";
import FileList from "@/components/FileList";
import { canvasToBlob, downloadBlob, loadImage } from "@/lib/fileutils";

export default function ImagesToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function add(list: FileList | null) {
    if (!list) return;
    setFiles((f) => [...f, ...Array.from(list).filter((x) => x.type.startsWith("image/"))]);
  }

  async function build() {
    setBusy(true);
    setError(null);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      for (const f of files) {
        let bytes: Uint8Array;
        let isJpg = f.type === "image/jpeg";
        if (isJpg || f.type === "image/png") {
          bytes = new Uint8Array(await f.arrayBuffer());
        } else {
          // WebP and others: draw to a canvas and embed as PNG
          const img = await loadImage(f);
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          canvas.getContext("2d")!.drawImage(img, 0, 0);
          bytes = new Uint8Array(await (await canvasToBlob(canvas, "image/png")).arrayBuffer());
          isJpg = false;
        }
        const image = isJpg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
        const page = doc.addPage([image.width, image.height]);
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
      }
      const out = await doc.save();
      downloadBlob(new Blob([out as BlobPart], { type: "application/pdf" }), "images.pdf");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not build the PDF.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <UtilityShell title="Images to PDF" description="Combine images into one PDF, one image per page. Use the arrows to set the order.">
      <input type="file" accept="image/*" multiple onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <FileList files={files} onChange={setFiles} />
      <button className="btn btn-primary" style={{ marginTop: 14 }} disabled={!files.length || busy} onClick={build}>
        {busy ? "Building…" : "Create PDF"}
      </button>
      <ErrorBox message={error} />
    </UtilityShell>
  );
}
