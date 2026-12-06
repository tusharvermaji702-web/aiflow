const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type BlockType = "input" | "ai" | "process" | "condition" | "output";

export type Block = {
  id: string; // client-side only, used for React keys
  type: BlockType;
  action: string;
  params: Record<string, number | string | boolean>;
};

export type SavedWorkflow = {
  id: number;
  name: string;
  blocks: Omit<Block, "id">[];
  updated_at?: string | null;
};

export type RunStep = { title: string; output: string; block: number };
export type RunResult = { steps: RunStep[]; stopped: boolean };

export const AI_ACTIONS: { value: string; label: string; hint: string }[] = [
  { value: "summarize", label: "Summarize", hint: "Short summary with main points" },
  { value: "key_concepts", label: "Key concepts", hint: "The important terms and where they appear" },
  { value: "flashcards", label: "Flashcards", hint: "Question and answer cards" },
  { value: "quiz", label: "Quiz", hint: "Fill-in-the-blank questions" },
  { value: "grammar", label: "Fix grammar", hint: "Clean up grammar and spelling" },
  { value: "action_items", label: "Action items", hint: "Tasks with owners and due dates" },
  { value: "decisions", label: "Decisions", hint: "What was decided" },
  { value: "highlights", label: "Highlights", hint: "The most important sentences" },
  { value: "captions", label: "Captions", hint: "Short captions with hashtags" },
  { value: "titles", label: "Titles", hint: "Title ideas" },
  { value: "social_posts", label: "Social posts", hint: "Twitter/X and LinkedIn posts" },
  { value: "presentation", label: "Presentation outline", hint: "Slide-by-slide outline" },
  { value: "explain_code", label: "Explain code", hint: "Plain-language explanation of code" },
];

export const PROCESS_ACTIONS: { value: string; label: string }[] = [
  { value: "clean", label: "Clean up spacing" },
  { value: "first_sentences", label: "Keep first N sentences" },
  { value: "unique_lines", label: "Remove duplicate lines" },
];

let counter = 0;
export function newId(): string {
  counter += 1;
  return `b${Date.now().toString(36)}${counter}`;
}

export function makeBlock(type: BlockType): Block {
  switch (type) {
    case "input":
      return { id: newId(), type, action: "", params: {} };
    case "ai":
      return { id: newId(), type, action: "summarize", params: {} };
    case "process":
      return { id: newId(), type, action: "clean", params: {} };
    case "condition":
      return { id: newId(), type, action: "", params: { min_words: 20 } };
    case "output":
      return { id: newId(), type, action: "", params: { mode: "all" } };
  }
}

export function withIds(blocks: Omit<Block, "id">[]): Block[] {
  return blocks.map((b) => ({ ...b, id: newId() }));
}

export function stripIds(blocks: Block[]): Omit<Block, "id">[] {
  return blocks.map(({ type, action, params }) => ({ type, action, params }));
}

async function call<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.detail === "string" ? data.detail : `Request failed (${res.status})`);
  }
  return data as T;
}

export function runBuilder(blocks: Block[], text: string) {
  return call<RunResult>("/builder/run", {
    method: "POST",
    body: JSON.stringify({ blocks: stripIds(blocks), text }),
  });
}

export function generateBuilder(goal: string) {
  return call<{ name: string; blocks: Omit<Block, "id">[]; reason: string }>("/builder/generate", {
    method: "POST",
    body: JSON.stringify({ goal }),
  });
}

export const listMyWorkflows = (token: string) => call<SavedWorkflow[]>("/my-workflows", {}, token);

export const createMyWorkflow = (token: string, name: string, blocks: Block[]) =>
  call<SavedWorkflow>("/my-workflows", { method: "POST", body: JSON.stringify({ name, blocks: stripIds(blocks) }) }, token);

export const updateMyWorkflow = (token: string, id: number, name: string, blocks: Block[]) =>
  call<SavedWorkflow>(`/my-workflows/${id}`, { method: "PUT", body: JSON.stringify({ name, blocks: stripIds(blocks) }) }, token);

export const duplicateMyWorkflow = (token: string, id: number) =>
  call<SavedWorkflow>(`/my-workflows/${id}/duplicate`, { method: "POST" }, token);

export const deleteMyWorkflow = (token: string, id: number) =>
  call<{ deleted: boolean }>(`/my-workflows/${id}`, { method: "DELETE" }, token);
