"use client";

import { useState } from "react";
import Link from "next/link";
import Pipeline from "@/components/Pipeline";
import { runWorkflow, WorkflowStepResult } from "@/lib/api";

const STEPS = ["Video transcript", "Highlights", "Captions", "Titles", "Social Posts"];

export default function VideoToSocialPostsPage() {
  const [text, setText] = useState("");
  const [results, setResults] = useState<WorkflowStepResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRun() {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const steps = await runWorkflow("video-to-social-posts", text);
      setResults(steps);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="section">
      <div className="shell" style={{ maxWidth: 760 }}>
        <Link href="/workflows" style={{ fontSize: 13, color: "var(--ink-faint)" }}>
          ← Back to workflows
        </Link>

        <p className="eyebrow" style={{ marginTop: 16 }}>Workflow</p>
        <h1 style={{ fontSize: 30, marginTop: 8 }}>Video Transcript → Social Posts</h1>
        <p className="lede" style={{ marginTop: 8 }}>
          Paste a video transcript below. AIFlow chains four AI steps to find the best
          highlight moments, then generate captions, title options, and ready-to-post
          social copy.
        </p>
        <p style={{ fontSize: 13, color: "var(--ink-faint)", marginTop: 8 }}>
          Video upload and transcription aren't supported yet — paste an existing
          transcript for now.
        </p>

        <div style={{ marginTop: 20, overflowX: "auto" }}>
          <Pipeline steps={STEPS} />
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the video transcript here…"
          rows={8}
          style={{
            width: "100%",
            marginTop: 24,
            padding: 14,
            borderRadius: 8,
            border: "1px solid var(--line)",
            fontSize: 14,
            resize: "vertical",
          }}
        />

        <button
          onClick={handleRun}
          disabled={loading || !text.trim()}
          className="btn btn-primary"
          style={{ marginTop: 14 }}
        >
          {loading ? "Running workflow…" : "Run workflow"}
        </button>

        {error && (
          <div className="card" style={{ marginTop: 20, borderColor: "#e5b5b5" }}>
            <p style={{ fontWeight: 600 }}>{error}</p>
          </div>
        )}

        {results && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 28 }}>
            {results.map((step) => (
              <div key={step.title} className="card">
                <h2 style={{ fontSize: 16 }}>{step.title}</h2>
                <p style={{ fontSize: 14, color: "var(--ink)", marginTop: 10, whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                  {step.output}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
