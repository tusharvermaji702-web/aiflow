"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import {
  AI_ACTIONS,
  PROCESS_ACTIONS,
  Block,
  BlockType,
  RunResult,
  SavedWorkflow,
  createMyWorkflow,
  deleteMyWorkflow,
  duplicateMyWorkflow,
  generateBuilder,
  listMyWorkflows,
  makeBlock,
  runBuilder,
  updateMyWorkflow,
  withIds,
} from "@/lib/builder";

const field: React.CSSProperties = {
  padding: 10,
  borderRadius: 8,
  border: "1px solid var(--line)",
  fontSize: 14,
  background: "#fff",
};

const BLOCK_LABEL: Record<BlockType, string> = {
  input: "Input",
  ai: "AI",
  process: "Processing",
  condition: "Condition",
  output: "Output",
};

const ADDABLE: { type: BlockType; label: string }[] = [
  { type: "ai", label: "+ AI block" },
  { type: "process", label: "+ Processing" },
  { type: "condition", label: "+ Condition" },
  { type: "output", label: "+ Output" },
];

export default function BuilderPage() {
  const { token, user } = useAuth();
  const [name, setName] = useState("My workflow");
  const [blocks, setBlocks] = useState<Block[]>([makeBlock("input"), makeBlock("ai")]);
  const [text, setText] = useState("");
  const [goal, setGoal] = useState("");
  const [savedId, setSavedId] = useState<number | null>(null);
  const [mine, setMine] = useState<SavedWorkflow[]>([]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) {
      setMine([]);
      return;
    }
    try {
      setMine(await listMyWorkflows(token));
    } catch {
      /* the list is optional; the builder still works */
    }
  }, [token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function update(id: string, patch: Partial<Block>) {
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }
  function setParam(id: string, key: string, value: number | string | boolean) {
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, params: { ...b.params, [key]: value } } : b)));
  }
  function move(i: number, d: number) {
    const j = i + d;
    if (j < 1 || j >= blocks.length) return; // the Input block stays first
    setBlocks((bs) => {
      const n = [...bs];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  }
  function remove(id: string) {
    setBlocks((bs) => bs.filter((b) => b.id !== id));
  }
  function copyBlock(i: number) {
    setBlocks((bs) => {
      const n = [...bs];
      n.splice(i + 1, 0, { ...bs[i], id: makeBlock("ai").id, params: { ...bs[i].params } });
      return n;
    });
  }

  async function run() {
    setBusy("run");
    setError(null);
    setResult(null);
    try {
      setResult(await runBuilder(blocks, text));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function describe() {
    if (!goal.trim()) return;
    setBusy("gen");
    setError(null);
    setNotice(null);
    try {
      const g = await generateBuilder(goal);
      setBlocks(withIds(g.blocks));
      setName(g.name);
      setSavedId(null);
      setResult(null);
      setNotice(`${g.reason} You can edit the blocks below.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function save(asNew = false) {
    if (!token) return;
    setBusy("save");
    setError(null);
    setNotice(null);
    try {
      const w = savedId && !asNew
        ? await updateMyWorkflow(token, savedId, name, blocks)
        : await createMyWorkflow(token, name, blocks);
      setSavedId(w.id);
      setNotice(savedId && !asNew ? "Workflow updated." : "Workflow saved.");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(null);
    }
  }

  function load(w: SavedWorkflow) {
    setBlocks(withIds(w.blocks));
    setName(w.name);
    setSavedId(w.id);
    setResult(null);
    setError(null);
    setNotice(`Loaded "${w.name}".`);
  }

  async function duplicate(id: number) {
    if (!token) return;
    try {
      await duplicateMyWorkflow(token, id);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not duplicate.");
    }
  }

  async function del(id: number) {
    if (!token || !window.confirm("Delete this workflow?")) return;
    try {
      await deleteMyWorkflow(token, id);
      if (savedId === id) setSavedId(null);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete.");
    }
  }

  function newWorkflow() {
    setBlocks([makeBlock("input"), makeBlock("ai")]);
    setName("My workflow");
    setSavedId(null);
    setResult(null);
    setNotice(null);
    setError(null);
  }

  return (
    <main className="section">
      <div className="shell" style={{ maxWidth: 920 }}>
        <p className="eyebrow">Workflow builder</p>
        <h1 style={{ fontSize: 32, marginTop: 8 }}>Build your own workflow</h1>
        <p className="lede" style={{ marginTop: 8 }}>
          Chain blocks together, paste some text, and run it. Or describe what you want and let
          AIFlow set up the blocks for you.
        </p>

        <div className="card" style={{ marginTop: 24 }}>
          <label style={{ fontSize: 14, fontWeight: 600 }}>Describe your workflow</label>
          <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
            <input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && describe()}
              placeholder="e.g. turn my meeting notes into action items"
              style={{ ...field, flex: 1, minWidth: 240 }}
            />
            <button className="btn btn-primary" onClick={describe} disabled={!goal.trim() || busy === "gen"}>
              {busy === "gen" ? "Building…" : "Build blocks"}
            </button>
          </div>
        </div>

        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label="Workflow name" style={{ ...field, flex: 1, minWidth: 200, fontWeight: 600 }} />
            <button className="btn btn-secondary" onClick={newWorkflow}>New</button>
          </div>

          <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
            {blocks.map((b, i) => (
              <div key={b.id} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: 12 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span className="tag">{i + 1}. {BLOCK_LABEL[b.type]}</span>

                  {b.type === "ai" && (
                    <select value={b.action} onChange={(e) => update(b.id, { action: e.target.value })} style={{ ...field, flex: 1, minWidth: 160 }}>
                      {AI_ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                    </select>
                  )}
                  {b.type === "process" && (
                    <select value={b.action} onChange={(e) => update(b.id, { action: e.target.value })} style={{ ...field, flex: 1, minWidth: 160 }}>
                      {PROCESS_ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                    </select>
                  )}
                  {b.type === "condition" && (
                    <span style={{ fontSize: 14 }}>
                      Continue only if the text has at least{" "}
                      <input type="number" min={1} value={Number(b.params.min_words ?? 20)} onChange={(e) => setParam(b.id, "min_words", Math.max(1, Math.round(Number(e.target.value) || 1)))} style={{ ...field, width: 90, padding: 6 }} /> words
                    </span>
                  )}
                  {b.type === "output" && (
                    <select value={String(b.params.mode ?? "all")} onChange={(e) => setParam(b.id, "mode", e.target.value)} style={field}>
                      <option value="all">Show every step</option>
                      <option value="last">Show only the last step</option>
                    </select>
                  )}
                  {b.type === "input" && <span style={{ fontSize: 14, color: "var(--ink-soft)" }}>Your pasted text starts here.</span>}

                  {b.type !== "input" && (
                    <span style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                      <button className="btn btn-secondary" onClick={() => move(i, -1)} disabled={i <= 1} aria-label="Move up">↑</button>
                      <button className="btn btn-secondary" onClick={() => move(i, 1)} disabled={i === blocks.length - 1} aria-label="Move down">↓</button>
                      <button className="btn btn-secondary" onClick={() => copyBlock(i)} aria-label="Duplicate block">⧉</button>
                      <button className="btn btn-secondary" onClick={() => remove(b.id)} aria-label="Remove block">✕</button>
                    </span>
                  )}
                </div>

                {b.type === "ai" && (
                  <div style={{ marginTop: 8, fontSize: 13, color: "var(--ink-soft)" }}>
                    {AI_ACTIONS.find((a) => a.value === b.action)?.hint}
                    <label style={{ display: "block", marginTop: 6 }}>
                      <input type="checkbox" checked={Boolean(b.params.use_result)} onChange={(e) => setParam(b.id, "use_result", e.target.checked)} /> Use this result as the input for the next blocks
                    </label>
                  </div>
                )}
                {b.type === "process" && b.action === "first_sentences" && (
                  <div style={{ marginTop: 8, fontSize: 14 }}>
                    Keep the first{" "}
                    <input type="number" min={1} max={50} value={Number(b.params.count ?? 3)} onChange={(e) => setParam(b.id, "count", Math.min(50, Math.max(1, Math.round(Number(e.target.value) || 1))))} style={{ ...field, width: 80, padding: 6 }} /> sentences
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
            {ADDABLE.map((a) => (
              <button key={a.type} className="btn btn-secondary" disabled={blocks.length >= 12} onClick={() => setBlocks((bs) => [...bs, makeBlock(a.type)])}>
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ marginTop: 16 }}>
          <label style={{ fontSize: 14, fontWeight: 600 }}>Input text</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} placeholder="Paste the text your workflow should process…" style={{ ...field, width: "100%", marginTop: 8 }} />
          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
            <button className="btn btn-primary" onClick={run} disabled={!text.trim() || busy === "run"}>{busy === "run" ? "Running…" : "Run workflow"}</button>
            {user ? (
              <>
                <button className="btn btn-secondary" onClick={() => save(false)} disabled={busy === "save"}>{savedId ? "Update saved" : "Save workflow"}</button>
                {savedId && <button className="btn btn-secondary" onClick={() => save(true)} disabled={busy === "save"}>Save as new</button>}
              </>
            ) : (
              <span style={{ fontSize: 13, color: "var(--ink-soft)" }}><Link href="/login" style={{ textDecoration: "underline" }}>Log in</Link> to save your workflows.</span>
            )}
          </div>

          {notice && <p style={{ marginTop: 12, fontSize: 14, color: "var(--accent-dark)" }}>{notice}</p>}
          {error && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: "#fdecec", border: "1px solid #e5b5b5" }}>
              <p style={{ fontSize: 13, color: "#8a3a3a" }}>{error}</p>
            </div>
          )}
        </div>

        {result && (
          <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
            {result.steps.map((s) => (
              <div key={`${s.block}-${s.title}`} className="card">
                <h3 style={{ fontSize: 17 }}>{s.title}</h3>
                <p style={{ fontSize: 14, marginTop: 8, whiteSpace: "pre-wrap", lineHeight: 1.6, color: s.title === "Condition not met" ? "#8a3a3a" : "var(--ink)" }}>{s.output}</p>
              </div>
            ))}
          </div>
        )}

        {user && (
          <section style={{ marginTop: 32 }}>
            <h2 style={{ fontSize: 20 }}>My workflows</h2>
            {mine.length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--ink-soft)", marginTop: 8 }}>Nothing saved yet. Build a workflow above and click Save.</p>
            ) : (
              <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                {mine.map((w) => (
                  <div key={w.id} className="card" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: 160 }}>
                      <p style={{ fontWeight: 600 }}>{w.name}</p>
                      <p style={{ fontSize: 13, color: "var(--ink-soft)" }}>{w.blocks.length} blocks</p>
                    </div>
                    <button className="btn btn-secondary" onClick={() => load(w)}>Open</button>
                    <button className="btn btn-secondary" onClick={() => duplicate(w.id)}>Duplicate</button>
                    <button className="btn btn-secondary" onClick={() => del(w.id)}>Delete</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
