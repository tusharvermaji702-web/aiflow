"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox } from "@/components/UtilityShell";
import { audioBufferToWav, baseName, decodeAudio, downloadBlob, formatBytes } from "@/lib/fileutils";

export default function AudioConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function convert() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const buf = await decodeAudio(file);
      setResult(audioBufferToWav(buf));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Conversion failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <UtilityShell title="Audio Converter" description="Convert MP3, M4A, OGG and other audio to uncompressed WAV.">
      <input type="file" accept="audio/*" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" disabled={!file || busy} onClick={convert}>{busy ? "Converting…" : "Convert to WAV"}</button>
      </div>
      <ErrorBox message={error} />
      {result && file && (
        <ResultBox>
          <p style={{ fontSize: 14 }}>{formatBytes(file.size)} → {formatBytes(result.size)} (WAV files are larger because they are uncompressed)</p>
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => downloadBlob(result, `${baseName(file.name)}.wav`)}>Download WAV</button>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
