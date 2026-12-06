"use client";

import { useState } from "react";
import UtilityShell, { ErrorBox, ResultBox, inputStyle } from "@/components/UtilityShell";
import { audioBufferToWav, baseName, decodeAudio, downloadBlob } from "@/lib/fileutils";

export default function AudioTrimmer() {
  const [file, setFile] = useState<File | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    setResult(null);
    setBuffer(null);
    try {
      const b = await decodeAudio(f);
      setFile(f);
      setBuffer(b);
      setStart(0);
      setEnd(Math.round(b.duration * 10) / 10);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this audio.");
    }
  }

  function trim() {
    if (!buffer) return;
    if (!(start >= 0 && end > start && end <= buffer.duration + 0.05)) {
      setError(`Choose a start before the end, within 0 and ${buffer.duration.toFixed(1)} seconds.`);
      return;
    }
    setError(null);
    const blob = audioBufferToWav(buffer, start, end);
    setResult({ blob, url: URL.createObjectURL(blob) });
  }

  return (
    <UtilityShell title="Audio Trimmer" description="Cut an audio file down to the part you want. Output is WAV.">
      <input type="file" accept="audio/*" onChange={(e) => onFile(e.target.files?.[0])} />
      {buffer && (
        <div style={{ marginTop: 16 }}>
          <p style={{ fontSize: 13, color: "var(--ink-soft)" }}>Length: {buffer.duration.toFixed(1)} seconds</p>
          <div style={{ display: "flex", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
            <div className="field" style={{ flex: 1, minWidth: 140 }}>
              <label>Start (seconds)</label>
              <input type="number" min={0} step={0.1} value={start} onChange={(e) => setStart(Number(e.target.value))} style={inputStyle} />
            </div>
            <div className="field" style={{ flex: 1, minWidth: 140 }}>
              <label>End (seconds)</label>
              <input type="number" min={0} step={0.1} value={end} onChange={(e) => setEnd(Number(e.target.value))} style={inputStyle} />
            </div>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={trim}>Trim</button>
        </div>
      )}
      <ErrorBox message={error} />
      {result && file && (
        <ResultBox>
          <audio controls src={result.url} style={{ width: "100%" }} />
          <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => downloadBlob(result.blob, `${baseName(file.name)}-trimmed.wav`)}>Download WAV</button>
        </ResultBox>
      )}
    </UtilityShell>
  );
}
