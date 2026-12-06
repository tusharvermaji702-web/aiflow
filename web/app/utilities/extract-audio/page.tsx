"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox } from "@/components/UtilityShell";
import { audioBufferToWav, baseName, decodeAudio, downloadBlob, formatBytes } from "@/lib/fileutils";

export default function ExtractAudio() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function extract() {
    if (!file) return;
    if (file.size > 300 * 1024 * 1024) {
      setError("This video is too large to process in the browser. Try a file under 300 MB.");
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const buf = await decodeAudio(file);
      setResult(audioBufferToWav(buf));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <UtilityShell title="Extract Audio" description="Pull the audio track out of a video file (MP4 or WebM work best). Output is WAV.">
      <input type="file" accept="video/*" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" disabled={!file || busy} onClick={extract}>{busy ? "Extracting…" : "Extract audio"}</button>
      </div>
      <ErrorBox message={error} />
      {result && file && (
        <ResultBox>
          <p style={{ fontSize: 14 }}>Audio extracted ({formatBytes(result.size)}).</p>
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => downloadBlob(result, `${baseName(file.name)}.wav`)}>Download WAV</button>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
