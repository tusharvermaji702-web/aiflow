"use client";

import { useState } from "react";
import Link from "next/link";
import Pipeline from "@/components/Pipeline";
import { runResumeWorkflow, WorkflowStepResult } from "@/lib/api";

const STEPS = ["Resume", "Job Description", "Match Analysis", "Missing Skills", "Resume Improvements", "Cover Letter", "Interview Questions"];

export default function ResumeToInterviewPrepPage() {
  const [resume, setResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [results, setResults] = useState<WorkflowStepResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canRun = resume.trim().length > 0 && jobDescription.trim().length > 0;

  async function handleRun() {
    if (!canRun) return;
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const steps = await runResumeWorkflow(resume, jobDescription);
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
        <h1 style={{ fontSize: 30, marginTop: 8 }}>Resume + Job Description → Interview Prep</h1>
        <p className="lede" style={{ marginTop: 8 }}>
          Paste your resume and a job description below. AIFlow chains five AI steps to
          assess your fit, spot gaps, suggest resume improvements, draft a cover letter,
          and predict likely interview questions.
        </p>

        <div style={{ marginTop: 20, overflowX: "auto" }}>
          <Pipeline steps={STEPS} />
        </div>

        <div className="grid-2" style={{ marginTop: 24 }}>
          <div>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Resume</label>
            <textarea
              value={resume}
              onChange={(e) => setResume(e.target.value)}
              placeholder="Paste your resume text here…"
              rows={10}
              style={{
                width: "100%",
                marginTop: 8,
                padding: 14,
                borderRadius: 8,
                border: "1px solid var(--line)",
                fontSize: 14,
                resize: "vertical",
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Job Description</label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here…"
              rows={10}
              style={{
                width: "100%",
                marginTop: 8,
                padding: 14,
                borderRadius: 8,
                border: "1px solid var(--line)",
                fontSize: 14,
                resize: "vertical",
              }}
            />
          </div>
        </div>

        <button
          onClick={handleRun}
          disabled={loading || !canRun}
          className="btn btn-primary"
          style={{ marginTop: 20 }}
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
