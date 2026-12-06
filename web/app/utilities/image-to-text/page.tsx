"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox, inputStyle } from "@/components/UtilityShell";
import { baseName, downloadBlob } from "@/lib/fileutils";

const LANGUAGES = [
  { code: "eng", label: "English" },
  { code: "hin", label: "Hindi" },
  { code: "spa", label: "Spanish" },
  { code: "fra", label: "French" },
  { code: "deu", label: "German" },
];

export default function ImageToText() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [lang, setLang] = useState("eng");
  const [text, setText] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function onFile(f: File | undefined) {
    setText(null);
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    if (!f) {
      setFile(null);
      setPreview(null);
      return;
    }
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG or WebP).");
      setFile(null);
      setPreview(null);
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function extract() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setText(null);
    setProgress(0);
    setStatus("Loading text recognition…");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(lang, 1, {
        logger: (m: { status: string; progress: number }) => {
          setStatus(m.status.charAt(0).toUpperCase() + m.status.slice(1));
          if (m.status === "recognizing text") setProgress(Math.round(m.progress * 100));
        },
      });
      const { data } = await worker.recognize(file);
      await worker.terminate();
      const out = data.text.trim();
      setText(out);
      if (!out) setError("No text was found in this image. Try a clearer or larger picture.");
    } catch (e) {
      setError(
        e instanceof Error && /network|fetch|load/i.test(e.message)
          ? "Could not load the text recognition files. Check your internet connection and try again."
          : "Could not read text from this image. Try a clearer picture."
      );
    } finally {
      setBusy(false);
      setStatus("");
    }
  }

  async function copy() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be blocked */
    }
  }

  return (
    <UtilityShell title="Image to Text (OCR)" description="Extract the text from a photo, screenshot or scan. Works best on clear, printed text.">
      <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Selected image" style={{ maxWidth: "100%", maxHeight: 320, marginTop: 14, borderRadius: 8, border: "1px solid var(--line)" }} />
      )}
      <div className="field" style={{ marginTop: 16, maxWidth: 240 }}>
        <label>Language in the image</label>
        <select value={lang} onChange={(e) => setLang(e.target.value)} style={inputStyle}>
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
      </div>
      <button className="btn btn-primary" style={{ marginTop: 12 }} disabled={!file || busy} onClick={extract}>
        {busy ? "Reading…" : "Extract text"}
      </button>
      {busy && (
        <p style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 10 }}>
          {status}{progress ? ` ${progress}%` : ""} — the first run downloads about 10 MB of language data.
        </p>
      )}
      <ErrorBox message={error} />
      {text && (
        <ResultBox>
          <textarea readOnly value={text} rows={10} style={{ ...inputStyle, background: "#fff" }} />
          <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
            <button className="btn btn-primary" onClick={copy}>{copied ? "Copied" : "Copy text"}</button>
            <button className="btn btn-secondary" onClick={() => downloadBlob(new Blob([text], { type: "text/plain" }), `${baseName(file?.name ?? "image")}.txt`)}>Download .txt</button>
          </div>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
