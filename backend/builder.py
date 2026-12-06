"""
Visual Workflow Builder engine.

A workflow is an ordered list of blocks that share one "working text".
Processing blocks change the working text. AI blocks read it and add a result
to the output; an AI block only replaces the working text for later blocks
when its "use_result" option is on. Works without an API key (AI blocks fall back to the
demo engine inside ai_toolkit).
"""

import re
from typing import Callable

import ai_toolkit as tk
from demo_engine import _sentences

MAX_BLOCKS = 12
MAX_TEXT_CHARS = 60_000

# action -> (label, function)
AI_ACTIONS: dict[str, tuple[str, Callable[[str], str]]] = {
    "summarize": ("Summary", tk.summarize_text),
    "key_concepts": ("Key Concepts", tk.extract_key_concepts),
    "flashcards": ("Flashcards", tk.generate_flashcards),
    "quiz": ("Quiz", tk.generate_quiz),
    "grammar": ("Improved Text", tk.improve_grammar),
    "action_items": ("Action Items", tk.extract_action_items),
    "decisions": ("Decisions", tk.extract_decisions),
    "highlights": ("Highlights", tk.extract_highlights),
    "captions": ("Captions", tk.generate_captions),
    "titles": ("Titles", tk.generate_titles),
    "social_posts": ("Social Posts", tk.generate_social_posts),
    "presentation": ("Presentation Outline", tk.generate_presentation_outline),
    "explain_code": ("Code Explanation", tk.explain_code),
}

PROCESS_ACTIONS = {
    "clean": "Cleaned Text",
    "first_sentences": "First Sentences",
    "unique_lines": "Unique Lines",
}

OUTPUT_MODES = {"all", "last"}


class BuilderError(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


def _plain(output: str) -> str:
    """Strip the demo header/footer so the next block sees clean text."""
    text = output.split("\n\n---\n")[0].strip()
    text = re.sub(r"^\*\*[^*\n]*\(demo\):\*\*\s*", "", text)
    return text.strip()


def validate_blocks(blocks: list[dict]) -> None:
    if not blocks:
        raise BuilderError("Add at least one block.")
    if len(blocks) > MAX_BLOCKS:
        raise BuilderError(f"A workflow can have at most {MAX_BLOCKS} blocks.")
    if blocks[0].get("type") != "input":
        raise BuilderError("A workflow must start with an Input block.")
    if sum(1 for b in blocks if b.get("type") == "input") > 1:
        raise BuilderError("Only one Input block is allowed, and it must come first.")
    for i, b in enumerate(blocks, 1):
        t, a = b.get("type"), b.get("action", "")
        params = b.get("params") or {}
        if t == "input":
            continue
        if t == "ai":
            if a not in AI_ACTIONS:
                raise BuilderError(f"Block {i}: unknown AI action '{a}'.")
        elif t == "process":
            if a not in PROCESS_ACTIONS:
                raise BuilderError(f"Block {i}: unknown processing action '{a}'.")
            if a == "first_sentences":
                n = params.get("count", 3)
                if not isinstance(n, int) or not 1 <= n <= 50:
                    raise BuilderError(f"Block {i}: sentence count must be between 1 and 50.")
        elif t == "condition":
            n = params.get("min_words", 20)
            if not isinstance(n, int) or not 1 <= n <= 100000:
                raise BuilderError(f"Block {i}: minimum words must be a positive whole number.")
        elif t == "output":
            if params.get("mode", "all") not in OUTPUT_MODES:
                raise BuilderError(f"Block {i}: output mode must be 'all' or 'last'.")
        else:
            raise BuilderError(f"Block {i}: unknown block type '{t}'.")
    if all(b.get("type") in ("input", "output") for b in blocks):
        raise BuilderError("Add at least one AI or Processing block between Input and Output.")


def run_blocks(blocks: list[dict], text: str) -> dict:
    validate_blocks(blocks)
    if not text or not text.strip():
        raise BuilderError("Paste some input text first.")
    if len(text) > MAX_TEXT_CHARS:
        raise BuilderError(f"Input is too long (limit {MAX_TEXT_CHARS:,} characters).")

    current = text.strip()
    steps: list[dict] = [{"title": "Input", "output": current, "block": 1}]
    stopped_message = None
    output_mode = "all"

    for idx, b in enumerate(blocks[1:], start=2):
        t, a, params = b["type"], b.get("action", ""), b.get("params") or {}
        if t == "ai":
            label, fn = AI_ACTIONS[a]
            result = fn(current)
            steps.append({"title": label, "output": result, "block": idx})
            if params.get("use_result"):
                current = _plain(result) or current
        elif t == "process":
            if a == "clean":
                out = re.sub(r"[ \t]+", " ", re.sub(r"\n{3,}", "\n\n", current)).strip()
            elif a == "first_sentences":
                out = " ".join(_sentences(current)[: params.get("count", 3)]) or current
            else:  # unique_lines
                seen, lines = set(), []
                for line in current.splitlines():
                    key = line.strip().lower()
                    if key and key not in seen:
                        seen.add(key)
                        lines.append(line.strip())
                out = "\n".join(lines)
            steps.append({"title": PROCESS_ACTIONS[a], "output": out, "block": idx})
            current = out
        elif t == "condition":
            need = params.get("min_words", 20)
            have = len(current.split())
            if have < need:
                stopped_message = (
                    f"Stopped at block {idx}: the text has {have} words, "
                    f"but this workflow needs at least {need}."
                )
                steps.append({"title": "Condition not met", "output": stopped_message, "block": idx})
                break
            steps.append({"title": "Condition passed", "output": f"{have} words (needed {need}).", "block": idx})
        elif t == "output":
            output_mode = params.get("mode", "all")

    if output_mode == "last" and not stopped_message and len(steps) > 1:
        steps = [steps[-1]]
    return {"steps": steps, "stopped": stopped_message is not None}


# ---------- natural-language -> blocks ----------

def _blocks(*ai_actions: str, min_words: int | None = None, first: int | None = None) -> list[dict]:
    out: list[dict] = [{"type": "input", "action": "", "params": {}}]
    if min_words:
        out.append({"type": "condition", "action": "", "params": {"min_words": min_words}})
    if first:
        out.append({"type": "process", "action": "first_sentences", "params": {"count": first}})
    for a in ai_actions:
        out.append({"type": "ai", "action": a, "params": {}})
    out.append({"type": "output", "action": "", "params": {"mode": "all"}})
    return out


def generate_blocks(goal: str) -> dict:
    g = goal.lower()

    def has(*words: str) -> bool:
        return any(re.search(r"\b" + re.escape(w), g) for w in words)

    if has("quiz", "flashcard", "lecture", "study", "revision", "exam"):
        return {"name": "Study pack", "blocks": _blocks("summarize", "key_concepts", "flashcards", "quiz"),
                "reason": "Matched study keywords: summary, key concepts, flashcards, quiz."}
    if has("meeting", "action item", "minutes", "standup"):
        return {"name": "Meeting notes to actions", "blocks": _blocks("summarize", "decisions", "action_items"),
                "reason": "Matched meeting keywords: summary, decisions, action items."}
    if has("social", "post", "caption", "video", "podcast", "tweet", "linkedin"):
        return {"name": "Content to social posts", "blocks": _blocks("highlights", "captions", "titles", "social_posts"),
                "reason": "Matched content keywords: highlights, captions, titles, social posts."}
    if has("paper", "research", "presentation", "slides", "deck"):
        return {"name": "Paper to presentation", "blocks": _blocks("summarize", "presentation"),
                "reason": "Matched research keywords: summary and presentation outline."}
    if has("grammar", "proofread", "fix", "edit", "polish", "rewrite"):
        return {"name": "Polish my writing", "blocks": _blocks("grammar", "summarize"),
                "reason": "Matched writing keywords: grammar fix, then a summary."}
    if has("code", "function", "script", "explain"):
        return {"name": "Explain code", "blocks": _blocks("explain_code"),
                "reason": "Matched code keywords: code explanation."}
    if has("summar", "short", "tldr", "brief"):
        return {"name": "Quick summary", "blocks": _blocks("summarize", min_words=20),
                "reason": "Matched summary keywords: summary, only for text of 20+ words."}
    return {"name": "Quick summary", "blocks": _blocks("summarize"),
            "reason": "No specific keywords matched, so here is a simple summary workflow."}
