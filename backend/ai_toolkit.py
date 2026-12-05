"""
AIFlow's AI Toolkit.

If ANTHROPIC_API_KEY is set in .env, these call the real Anthropic API for
genuine AI output. Without a key, they fall back to clearly-labeled mock
output instead — so the toolkit page always works and demos the intended
experience, without requiring anyone to set up billing to try the project.

Get a key at https://console.anthropic.com to switch on real AI output.
"""

import os
import json
import re
import httpx
from dotenv import load_dotenv

load_dotenv()

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"
MODEL = "claude-sonnet-5"

DEMO_NOTE = (
    "\n\n---\n*This is mock demo output — no AI key is configured. "
    "Set ANTHROPIC_API_KEY in backend/.env for real AI results.*"
)


class ToolkitUpstreamError(Exception):
    """Raised when the Anthropic API itself returns an error."""
    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.status_code = status_code


def call_claude(system: str, user_message: str, max_tokens: int = 1024) -> str:
    try:
        response = httpx.post(
            ANTHROPIC_URL,
            headers={
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": MODEL,
                "max_tokens": max_tokens,
                "system": system,
                "messages": [{"role": "user", "content": user_message}],
            },
            timeout=30.0,
        )
    except httpx.RequestError as e:
        raise ToolkitUpstreamError(f"Could not reach the AI provider: {e}")

    if response.status_code == 401:
        raise ToolkitUpstreamError(
            "The AI provider rejected the API key. Check ANTHROPIC_API_KEY in backend/.env.",
            status_code=502,
        )
    if response.status_code != 200:
        raise ToolkitUpstreamError(
            f"AI provider returned an error ({response.status_code}).",
            status_code=502,
        )

    data = response.json()
    parts = [block["text"] for block in data.get("content", []) if block.get("type") == "text"]
    return "".join(parts).strip()


# ---------- mock fallbacks (used when no API key is configured) ----------

def _mock_grammar(text: str) -> str:
    cleaned = text.strip()
    if cleaned and not cleaned[0].isupper():
        cleaned = cleaned[0].upper() + cleaned[1:]
    if cleaned and cleaned[-1] not in ".!?":
        cleaned += "."
    return cleaned + DEMO_NOTE


def _mock_summarize(text: str) -> str:
    word_count = len(text.split())
    preview = text.strip()[:120] + ("…" if len(text.strip()) > 120 else "")
    return (
        f"**Summary (demo):** {preview}\n\n"
        f"- Input was {word_count} words\n"
        f"- Key points would be extracted here by the real AI\n"
        f"- A structured takeaway would appear here"
        f"{DEMO_NOTE}"
    )


def _mock_explain_code(code: str) -> str:
    line_count = len(code.strip().splitlines())
    return (
        f"**What this code does (demo):** A {line_count}-line snippet.\n\n"
        f"- A plain-language walkthrough would appear here\n"
        f"- Key functions/logic would be called out here"
        f"{DEMO_NOTE}"
    )


def _mock_key_concepts(text: str) -> str:
    return (
        "**Key concepts (demo):**\n\n"
        "- Concept one would appear here\n"
        "- Concept two would appear here\n"
        "- Concept three would appear here"
        f"{DEMO_NOTE}"
    )


def _mock_flashcards(text: str) -> str:
    return (
        "**Flashcards (demo):**\n\n"
        "1. Q: Sample question one? — A: Sample answer one\n"
        "2. Q: Sample question two? — A: Sample answer two\n"
        "3. Q: Sample question three? — A: Sample answer three"
        f"{DEMO_NOTE}"
    )


def _mock_quiz(text: str) -> str:
    return (
        "**Quiz (demo):**\n\n"
        "1. Sample multiple-choice question one?\n"
        "   a) Option A  b) Option B  c) Option C  d) Option D\n"
        "2. Sample multiple-choice question two?\n"
        "   a) Option A  b) Option B  c) Option C  d) Option D"
        f"{DEMO_NOTE}"
    )


def _mock_presentation(text: str) -> str:
    return (
        "**Presentation outline (demo):**\n\n"
        "1. Title slide — paper title would appear here\n"
        "2. Background & motivation\n"
        "3. Method / approach\n"
        "4. Key findings\n"
        "5. Conclusion & open questions"
        f"{DEMO_NOTE}"
    )


def _mock_resume_match(text: str) -> str:
    return (
        "**Match analysis (demo):**\n\n"
        "- Overall fit would be assessed here\n"
        "- Strongest matching qualifications would appear here\n"
        "- Weaker areas relative to the role would appear here"
        f"{DEMO_NOTE}"
    )


def _mock_missing_skills(text: str) -> str:
    return (
        "**Missing skills (demo):**\n\n"
        "- Skill gap one would appear here\n"
        "- Skill gap two would appear here"
        f"{DEMO_NOTE}"
    )


def _mock_resume_improvements(text: str) -> str:
    return (
        "**Suggested resume improvements (demo):**\n\n"
        "- Bullet rewrite suggestion one would appear here\n"
        "- Bullet rewrite suggestion two would appear here"
        f"{DEMO_NOTE}"
    )


def _mock_cover_letter(text: str) -> str:
    return (
        "**Cover letter draft (demo):**\n\n"
        "Dear Hiring Manager,\n\n"
        "[A tailored opening paragraph would appear here, connecting your "
        "background to the role.]\n\n"
        "Sincerely,\n[Your name]"
        f"{DEMO_NOTE}"
    )


def _mock_interview_questions(text: str) -> str:
    return (
        "**Likely interview questions (demo):**\n\n"
        "1. Sample behavioral question would appear here\n"
        "2. Sample technical question would appear here\n"
        "3. Sample role-specific question would appear here"
        f"{DEMO_NOTE}"
    )


def _mock_decisions(text: str) -> str:
    return (
        "**Decisions made (demo):**\n\n"
        "- Decision one would appear here\n"
        "- Decision two would appear here"
        f"{DEMO_NOTE}"
    )


def _mock_action_items(text: str) -> str:
    return (
        "**Action items (demo):**\n\n"
        "- [ ] Action item one — owner, due date\n"
        "- [ ] Action item two — owner, due date"
        f"{DEMO_NOTE}"
    )


def _mock_highlights(text: str) -> str:
    return (
        "**Highlight moments (demo):**\n\n"
        "- Highlight one (timestamp) would appear here\n"
        "- Highlight two (timestamp) would appear here"
        f"{DEMO_NOTE}"
    )


def _mock_captions(text: str) -> str:
    return (
        "**Captions (demo):**\n\n"
        "A short, punchy caption would appear here, matched to the highlight clip."
        f"{DEMO_NOTE}"
    )


def _mock_titles(text: str) -> str:
    return (
        "**Title options (demo):**\n\n"
        "1. Sample title option one\n"
        "2. Sample title option two\n"
        "3. Sample title option three"
        f"{DEMO_NOTE}"
    )


def _mock_social_posts(text: str) -> str:
    return (
        "**Social posts (demo):**\n\n"
        "**Twitter/X:** A short post version would appear here\n\n"
        "**LinkedIn:** A longer, more professional version would appear here"
        f"{DEMO_NOTE}"
    )


# ---------- public functions ----------

def improve_grammar(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_grammar(text)
    return call_claude(
        system=(
            "You are a grammar and phrasing editor. Fix grammar, spelling, and awkward "
            "phrasing in the user's text while keeping their meaning and tone intact. "
            "Return ONLY the corrected text, with no preamble, explanation, or quotes around it."
        ),
        user_message=text,
    )


def summarize_text(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_summarize(text)
    return call_claude(
        system=(
            "You summarize text into clear, structured notes. Produce a short summary "
            "followed by 3-6 bullet points covering the key ideas. Use markdown. "
            "Do not add commentary about the summarization process itself."
        ),
        user_message=text,
        max_tokens=1024,
    )


def explain_code(code: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_explain_code(code)
    return call_claude(
        system=(
            "You explain code clearly for someone learning an unfamiliar codebase. "
            "Give a brief high-level summary of what the code does, then a short "
            "walkthrough of the key parts. Use markdown. Be concise — this is an "
            "explanation, not a rewrite or a code review."
        ),
        user_message=code,
        max_tokens=1024,
    )


def extract_key_concepts(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_key_concepts(text)
    return call_claude(
        system=(
            "Extract the key concepts and terms from the given notes as a markdown "
            "bullet list, one concept per line, each with a one-sentence definition. "
            "Return ONLY the list, no preamble."
        ),
        user_message=text,
        max_tokens=800,
    )


def generate_flashcards(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_flashcards(text)
    return call_claude(
        system=(
            "Turn the given notes into 6-10 study flashcards. Format each as a "
            "numbered 'Q: ... — A: ...' line in markdown. Return ONLY the flashcards, "
            "no preamble."
        ),
        user_message=text,
        max_tokens=1024,
    )


def generate_quiz(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_quiz(text)
    return call_claude(
        system=(
            "Write a multiple-choice quiz (8-12 questions) testing understanding of "
            "the given notes. Each question has 4 options (a-d) with one correct answer "
            "marked at the end of each question in the format '(Answer: x)'. Use markdown. "
            "Return ONLY the quiz, no preamble."
        ),
        user_message=text,
        max_tokens=1500,
    )


def generate_presentation_outline(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_presentation(text)
    return call_claude(
        system=(
            "Turn the given research paper text into a slide-by-slide presentation outline. "
            "For each slide give a short title and 2-4 bullet points. Aim for 6-10 slides "
            "covering: title/context, background, method, key findings, and conclusion. "
            "Use markdown with numbered slides. Return ONLY the outline, no preamble."
        ),
        user_message=text,
        max_tokens=1200,
    )


# ---------- resume + job description → interview prep ----------
# These take a combined "RESUME:\n...\n\nJOB DESCRIPTION:\n..." string built
# by the caller, since the underlying task needs both pieces of context.

def analyze_resume_match(combined_text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_resume_match(combined_text)
    return call_claude(
        system=(
            "Given a resume and a job description, assess how well the resume matches "
            "the role. Give an overall fit summary, then bullet the strongest matches "
            "and the weaker areas. Use markdown. Return ONLY the analysis, no preamble."
        ),
        user_message=combined_text,
        max_tokens=800,
    )


def find_missing_skills(combined_text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_missing_skills(combined_text)
    return call_claude(
        system=(
            "Given a resume and a job description, list the skills/qualifications the "
            "job description asks for that are missing or underrepresented in the resume. "
            "Use a markdown bullet list. Return ONLY the list, no preamble."
        ),
        user_message=combined_text,
        max_tokens=600,
    )


def improve_resume(combined_text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_resume_improvements(combined_text)
    return call_claude(
        system=(
            "Given a resume and a job description, suggest specific rewrites for 3-5 "
            "resume bullet points to better match the role, keeping claims truthful to "
            "the original content. Show each as 'Original: ... → Improved: ...' in markdown. "
            "Return ONLY the suggestions, no preamble."
        ),
        user_message=combined_text,
        max_tokens=900,
    )


def generate_cover_letter(combined_text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_cover_letter(combined_text)
    return call_claude(
        system=(
            "Given a resume and a job description, draft a concise, specific cover letter "
            "(3-4 short paragraphs) connecting the candidate's real background to the role. "
            "Use markdown. Return ONLY the letter, no preamble."
        ),
        user_message=combined_text,
        max_tokens=800,
    )


def generate_interview_questions(combined_text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_interview_questions(combined_text)
    return call_claude(
        system=(
            "Given a resume and a job description, write 8-10 likely interview questions "
            "for this candidate and role — a mix of behavioral and role-specific/technical "
            "questions. Use a numbered markdown list. Return ONLY the questions, no preamble."
        ),
        user_message=combined_text,
        max_tokens=800,
    )


# ---------- meeting transcript → action items ----------

def extract_decisions(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_decisions(text)
    return call_claude(
        system=(
            "Extract the concrete decisions made in this meeting transcript as a markdown "
            "bullet list. If no clear decisions were made, say so. Return ONLY the list, "
            "no preamble."
        ),
        user_message=text,
        max_tokens=600,
    )


def extract_action_items(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_action_items(text)
    return call_claude(
        system=(
            "Extract action items from this meeting transcript as a markdown checklist "
            "('- [ ] ...'), including an owner and any mentioned deadline where the "
            "transcript makes them clear. Return ONLY the checklist, no preamble."
        ),
        user_message=text,
        max_tokens=700,
    )


# ---------- video transcript → social posts ----------

def extract_highlights(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_highlights(text)
    return call_claude(
        system=(
            "Identify the 3-6 most quotable or attention-grabbing moments in this video "
            "transcript, suitable for short clips. List each as a markdown bullet with a "
            "short quote or paraphrase. Return ONLY the list, no preamble."
        ),
        user_message=text,
        max_tokens=700,
    )


def generate_captions(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_captions(text)
    return call_claude(
        system=(
            "Write a short, engaging social media caption (2-3 sentences) summarizing "
            "this video transcript's core message, ending with a light call to action. "
            "Return ONLY the caption, no preamble."
        ),
        user_message=text,
        max_tokens=300,
    )


def generate_titles(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_titles(text)
    return call_claude(
        system=(
            "Write 5 punchy, clickable title options for this video, based on its "
            "transcript. Use a numbered markdown list. Return ONLY the titles, no preamble."
        ),
        user_message=text,
        max_tokens=300,
    )


def generate_social_posts(text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return _mock_social_posts(text)
    return call_claude(
        system=(
            "Given this video transcript, write two ready-to-post social captions: one "
            "short/punchy for Twitter/X, one longer and more professional for LinkedIn. "
            "Label each clearly in markdown. Return ONLY the two posts, no preamble."
        ),
        user_message=text,
        max_tokens=500,
    )


# ---------- AI Router ----------
# Given a plain-language goal, decides which tools to recommend, whether
# the runnable "lecture-to-quiz" workflow fits, and which toolkit steps
# (if any) would help — instead of the user picking a workflow by hand.

TOOLKIT_STEP_NAMES = {"grammar", "summarize", "explain-code"}


def _contains_any(text: str, phrases: list[str]) -> bool:
    """Word-boundary match so e.g. 'script' doesn't false-match inside 'descriptions'."""
    return any(re.search(r"\b" + re.escape(p) + r"\b", text) for p in phrases)


def _mock_route(goal: str, tools: list[dict]) -> dict:
    goal_lower = goal.lower()

    toolkit_steps = []
    if _contains_any(goal_lower, ["grammar", "proofread", "fix my writing", "correct my"]):
        toolkit_steps.append("grammar")
    if _contains_any(goal_lower, ["summarize", "summarise", "summary", "tl;dr", "condense"]):
        toolkit_steps.append("summarize")
    if _contains_any(goal_lower, ["code", "debug", "function", "script"]):
        toolkit_steps.append("explain-code")

    suggested_workflow = None
    if _contains_any(goal_lower, ["lecture", "notes", "quiz", "flashcard", "study"]):
        suggested_workflow = "lecture-to-quiz"

    words = [w for w in re.findall(r"[a-z]+", goal_lower) if len(w) > 3]
    recommended_slugs = []
    for tool in tools:
        haystack = f"{tool['name']} {tool['category']} {tool['tagline']}".lower()
        if any(re.search(r"\b" + re.escape(w) + r"\b", haystack) for w in words):
            recommended_slugs.append(tool["slug"])
        if len(recommended_slugs) >= 4:
            break

    return {
        "message": (
            "Demo routing (no AI key configured) — matched based on keywords in your goal. "
            "Set ANTHROPIC_API_KEY in backend/.env for real intent-based routing."
        ),
        "recommended_tool_slugs": recommended_slugs,
        "suggested_workflow_slug": suggested_workflow,
        "toolkit_steps": toolkit_steps,
    }


def route_goal(goal: str, tools: list[dict]) -> dict:
    if not ANTHROPIC_API_KEY:
        return _mock_route(goal, tools)

    tool_list_text = "\n".join(
        f"- {t['slug']}: {t['name']} ({t['category']}) — {t['tagline']}" for t in tools
    )
    system = (
        "You are AIFlow's AI Router. Given a user's goal, a list of available directory "
        "tools, and AIFlow's own built-in capabilities, decide the best plan.\n\n"
        "AIFlow's built-in toolkit steps (run directly, not directory links): "
        "'grammar' (fixes grammar/phrasing), 'summarize' (summarizes text), "
        "'explain-code' (explains a code snippet).\n\n"
        "AIFlow's one runnable workflow: 'lecture-to-quiz' — turns pasted notes into "
        "a summary, key concepts, flashcards, and a quiz, in one run.\n\n"
        "Respond with ONLY valid JSON (no markdown fences, no commentary), exactly these keys:\n"
        '{"message": "one or two sentence explanation of the plan for the user", '
        '"recommended_tool_slugs": ["slug", ...] (0-4 slugs from the provided tool list that '
        "genuinely fit, or [] if none fit), "
        '"suggested_workflow_slug": "lecture-to-quiz" or null (only if it genuinely fits), '
        '"toolkit_steps": ["grammar"|"summarize"|"explain-code", ...] (0+ steps, in the order '
        "they should run, only if genuinely useful for this goal)}"
    )
    user_message = f"Goal: {goal}\n\nAvailable directory tools:\n{tool_list_text}"

    raw = call_claude(system, user_message, max_tokens=500)

    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if "\n" in cleaned:
            cleaned = cleaned.split("\n", 1)[1]

    try:
        data = json.loads(cleaned)
    except (json.JSONDecodeError, ValueError):
        return _mock_route(goal, tools)

    valid_slugs = {t["slug"] for t in tools}
    return {
        "message": str(data.get("message") or "Here's a plan for your goal."),
        "recommended_tool_slugs": [
            s for s in (data.get("recommended_tool_slugs") or []) if s in valid_slugs
        ][:4],
        "suggested_workflow_slug": (
            data.get("suggested_workflow_slug")
            if data.get("suggested_workflow_slug") == "lecture-to-quiz"
            else None
        ),
        "toolkit_steps": [
            s for s in (data.get("toolkit_steps") or []) if s in TOOLKIT_STEP_NAMES
        ],
    }
