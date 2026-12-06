import os
import json
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from pydantic import BaseModel

from database import get_db, engine, Base
from models import Tool, User, SavedItem, Workflow
from auth import hash_password, verify_password, create_token, decode_token
from ai_toolkit import (
    improve_grammar,
    summarize_text,
    explain_code,
    extract_key_concepts,
    generate_flashcards,
    generate_quiz,
    generate_presentation_outline,
    analyze_resume_match,
    find_missing_skills,
    improve_resume,
    generate_cover_letter,
    generate_interview_questions,
    extract_decisions,
    extract_action_items,
    extract_highlights,
    generate_captions,
    generate_titles,
    generate_social_posts,
    route_goal,
    ToolkitUpstreamError,
)

import builder

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AIFlow API", version="0.4.0")

bearer_scheme = HTTPBearer(auto_error=False)

# Comma-separated list of allowed frontend origins. Defaults to local dev;
# set CORS_ORIGINS in production to your deployed frontend's URL, e.g.
# CORS_ORIGINS=https://your-app.vercel.app
_cors_env = os.getenv("CORS_ORIGINS")
ALLOWED_ORIGINS = (
    [o.strip() for o in _cors_env.split(",") if o.strip()]
    if _cors_env
    else ["http://localhost:3000"]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- schemas ----------

class ToolOut(BaseModel):
    id: int
    slug: str
    name: str
    category: str
    tagline: str
    description: str
    pricing: str
    tags: list[str]
    pros: list[str]
    cons: list[str]
    rating: float
    website: str

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_tool(cls, tool: Tool) -> "ToolOut":
        return cls(
            id=tool.id,
            slug=tool.slug,
            name=tool.name,
            category=tool.category,
            tagline=tool.tagline or "",
            description=tool.description or "",
            pricing=tool.pricing or "Free",
            tags=[t for t in (tool.tags or "").split(",") if t],
            pros=[p for p in (tool.pros or "").split(",") if p],
            cons=[c for c in (tool.cons or "").split(",") if c],
            rating=tool.rating or 0.0,
            website=tool.website or "",
        )


class ToolCreate(BaseModel):
    slug: str
    name: str
    category: str
    tagline: str = ""
    description: str = ""
    pricing: str = "Free"
    tags: list[str] = []
    pros: list[str] = []
    cons: list[str] = []
    rating: float = 0.0
    website: str = ""


class ToolUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    tagline: Optional[str] = None
    description: Optional[str] = None
    pricing: Optional[str] = None
    tags: Optional[list[str]] = None
    pros: Optional[list[str]] = None
    cons: Optional[list[str]] = None
    rating: Optional[float] = None
    website: Optional[str] = None


class UserRegister(BaseModel):
    email: str
    username: str
    password: str


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    username: str

    class Config:
        from_attributes = True


class SavedItemCreate(BaseModel):
    item_type: str  # "tool" | "workflow"
    item_slug: str
    item_name: str


class SavedItemOut(BaseModel):
    id: int
    item_type: str
    item_slug: str
    item_name: str

    class Config:
        from_attributes = True


class ToolkitTextRequest(BaseModel):
    text: str


class ToolkitResponse(BaseModel):
    result: str


class WorkflowStepResult(BaseModel):
    title: str
    output: str


class WorkflowRunResponse(BaseModel):
    steps: list[WorkflowStepResult]


class ResumeWorkflowRequest(BaseModel):
    resume: str
    job_description: str


class RouterRequest(BaseModel):
    goal: str


class RouterToolSuggestion(BaseModel):
    slug: str
    name: str
    category: str
    tagline: str


class RouterResponse(BaseModel):
    message: str
    recommended_tools: list[RouterToolSuggestion]
    suggested_workflow_slug: Optional[str]
    toolkit_steps: list[str]


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    if payload is None or "sub" not in payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = db.query(User).filter(User.email == payload["sub"]).first()
    if user is None:
        raise HTTPException(status_code=401, detail="User no longer exists")
    return user


# ---------- health ----------

@app.get("/health")
def health():
    return {"status": "ok", "message": "AIFlow backend is running."}


# ---------- tools: CRUD ----------

@app.get("/tools", response_model=list[ToolOut])
def list_tools(
    category: Optional[str] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """List tools, optionally filtered by category and/or a text search
    across name/tagline/description. This is the foundation Month 5's
    search & filtering will build on."""
    query = db.query(Tool)
    if category and category.lower() != "all":
        query = query.filter(func.lower(Tool.category) == category.lower())
    if q:
        like = f"%{q.lower()}%"
        query = query.filter(
            func.lower(Tool.name).like(like)
            | func.lower(Tool.tagline).like(like)
            | func.lower(Tool.description).like(like)
        )
    tools = query.all()
    return [ToolOut.from_orm_tool(t) for t in tools]


@app.get("/tools/{slug}", response_model=ToolOut)
def get_tool(slug: str, db: Session = Depends(get_db)):
    tool = db.query(Tool).filter(Tool.slug == slug).first()
    if not tool:
        raise HTTPException(status_code=404, detail="Tool not found")
    return ToolOut.from_orm_tool(tool)


@app.post("/tools", response_model=ToolOut, status_code=201)
def create_tool(payload: ToolCreate, db: Session = Depends(get_db)):
    if db.query(Tool).filter(Tool.slug == payload.slug).first():
        raise HTTPException(status_code=400, detail="A tool with this slug already exists")
    tool = Tool(
        slug=payload.slug,
        name=payload.name,
        category=payload.category,
        tagline=payload.tagline,
        description=payload.description,
        pricing=payload.pricing,
        tags=",".join(payload.tags),
        pros=",".join(payload.pros),
        cons=",".join(payload.cons),
        rating=payload.rating,
        website=payload.website,
    )
    db.add(tool)
    db.commit()
    db.refresh(tool)
    return ToolOut.from_orm_tool(tool)


@app.put("/tools/{slug}", response_model=ToolOut)
def update_tool(slug: str, payload: ToolUpdate, db: Session = Depends(get_db)):
    tool = db.query(Tool).filter(Tool.slug == slug).first()
    if not tool:
        raise HTTPException(status_code=404, detail="Tool not found")

    data = payload.dict(exclude_unset=True)
    for field in ("tags", "pros", "cons"):
        if field in data and data[field] is not None:
            data[field] = ",".join(data[field])
    for key, value in data.items():
        setattr(tool, key, value)

    db.commit()
    db.refresh(tool)
    return ToolOut.from_orm_tool(tool)


@app.delete("/tools/{slug}")
def delete_tool(slug: str, db: Session = Depends(get_db)):
    tool = db.query(Tool).filter(Tool.slug == slug).first()
    if not tool:
        raise HTTPException(status_code=404, detail="Tool not found")
    db.delete(tool)
    db.commit()
    return {"message": "Deleted"}


# ---------- categories (derived from live tool data) ----------

@app.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    rows = db.query(Tool.category, func.count(Tool.id)).group_by(Tool.category).all()
    return [{"name": name, "count": count} for name, count in rows]


# ---------- auth ----------

@app.post("/auth/register", status_code=201)
def register(user: UserRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(User).filter(User.username == user.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    new_user = User(
        email=user.email,
        username=user.username,
        hashed_password=hash_password(user.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    token = create_token({"sub": new_user.email})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": UserOut.from_orm(new_user),
    }


@app.post("/auth/login")
def login(user: UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email).first()
    if not db_user or not verify_password(user.password, db_user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token({"sub": db_user.email})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": UserOut.from_orm(db_user),
    }


@app.get("/auth/me", response_model=UserOut)
def read_current_user(current_user: User = Depends(get_current_user)):
    return current_user


# ---------- saved items (tools & workflows) ----------

@app.get("/saved", response_model=list[SavedItemOut])
def list_saved_items(
    item_type: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(SavedItem).filter(SavedItem.user_id == current_user.id)
    if item_type:
        query = query.filter(SavedItem.item_type == item_type)
    return query.order_by(SavedItem.created_at.desc()).all()


@app.post("/saved", response_model=SavedItemOut, status_code=201)
def save_item(
    payload: SavedItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = (
        db.query(SavedItem)
        .filter(
            SavedItem.user_id == current_user.id,
            SavedItem.item_type == payload.item_type,
            SavedItem.item_slug == payload.item_slug,
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Already saved")

    item = SavedItem(
        user_id=current_user.id,
        item_type=payload.item_type,
        item_slug=payload.item_slug,
        item_name=payload.item_name,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/saved/{item_type}/{item_slug}")
def unsave_item(
    item_type: str,
    item_slug: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(SavedItem)
        .filter(
            SavedItem.user_id == current_user.id,
            SavedItem.item_type == item_type,
            SavedItem.item_slug == item_slug,
        )
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Not saved")
    db.delete(item)
    db.commit()
    return {"message": "Removed"}


@app.get("/")
def root():
    return {"message": "Welcome to the AIFlow API. Visit /docs for interactive API docs."}


# ---------- AI toolkit (real AI-powered utilities) ----------

def run_toolkit_call(fn, text: str) -> ToolkitResponse:
    if not text or not text.strip():
        raise HTTPException(status_code=400, detail="Text is required")
    try:
        result = fn(text)
    except ToolkitUpstreamError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e))
    return ToolkitResponse(result=result)


@app.post("/toolkit/grammar", response_model=ToolkitResponse)
def toolkit_grammar(payload: ToolkitTextRequest):
    return run_toolkit_call(improve_grammar, payload.text)


@app.post("/toolkit/summarize", response_model=ToolkitResponse)
def toolkit_summarize(payload: ToolkitTextRequest):
    return run_toolkit_call(summarize_text, payload.text)


@app.post("/toolkit/explain-code", response_model=ToolkitResponse)
def toolkit_explain_code(payload: ToolkitTextRequest):
    return run_toolkit_call(explain_code, payload.text)


# ---------- workflow engine ----------
# All 5 workflows run for real now. Four of them take pasted text (a
# transcript, paper text, resume + job description) instead of an actual
# audio/video/PDF upload — file/audio/video processing isn't built yet,
# so this is the honest, achievable version: the AI chain is real, the
# input method is simplified.

@app.post("/workflows/lecture-to-quiz/run", response_model=WorkflowRunResponse)
def run_lecture_to_quiz(payload: ToolkitTextRequest):
    if not payload.text or not payload.text.strip():
        raise HTTPException(status_code=400, detail="Notes text is required")

    try:
        summary = summarize_text(payload.text)
        concepts = extract_key_concepts(payload.text)
        flashcards = generate_flashcards(payload.text)
        quiz = generate_quiz(payload.text)
    except ToolkitUpstreamError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e))

    return WorkflowRunResponse(
        steps=[
            WorkflowStepResult(title="Summary / Notes", output=summary),
            WorkflowStepResult(title="Key Concepts", output=concepts),
            WorkflowStepResult(title="Flashcards", output=flashcards),
            WorkflowStepResult(title="20-Question Quiz", output=quiz),
        ]
    )


@app.post("/workflows/papers-to-presentation/run", response_model=WorkflowRunResponse)
def run_papers_to_presentation(payload: ToolkitTextRequest):
    if not payload.text or not payload.text.strip():
        raise HTTPException(status_code=400, detail="Paper text is required")

    try:
        summary = summarize_text(payload.text)
        findings = extract_key_concepts(payload.text)
        outline = generate_presentation_outline(payload.text)
    except ToolkitUpstreamError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e))

    return WorkflowRunResponse(
        steps=[
            WorkflowStepResult(title="Summary", output=summary),
            WorkflowStepResult(title="Key Findings", output=findings),
            WorkflowStepResult(title="Presentation Outline", output=outline),
        ]
    )


@app.post("/workflows/meeting-to-action-items/run", response_model=WorkflowRunResponse)
def run_meeting_to_action_items(payload: ToolkitTextRequest):
    if not payload.text or not payload.text.strip():
        raise HTTPException(status_code=400, detail="Meeting transcript is required")

    try:
        summary = summarize_text(payload.text)
        decisions = extract_decisions(payload.text)
        actions = extract_action_items(payload.text)
    except ToolkitUpstreamError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e))

    return WorkflowRunResponse(
        steps=[
            WorkflowStepResult(title="Summary", output=summary),
            WorkflowStepResult(title="Decisions", output=decisions),
            WorkflowStepResult(title="Action Items", output=actions),
        ]
    )


@app.post("/workflows/video-to-social-posts/run", response_model=WorkflowRunResponse)
def run_video_to_social_posts(payload: ToolkitTextRequest):
    if not payload.text or not payload.text.strip():
        raise HTTPException(status_code=400, detail="Video transcript is required")

    try:
        highlights = extract_highlights(payload.text)
        captions = generate_captions(payload.text)
        titles = generate_titles(payload.text)
        posts = generate_social_posts(payload.text)
    except ToolkitUpstreamError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e))

    return WorkflowRunResponse(
        steps=[
            WorkflowStepResult(title="Highlights", output=highlights),
            WorkflowStepResult(title="Captions", output=captions),
            WorkflowStepResult(title="Titles", output=titles),
            WorkflowStepResult(title="Social Posts", output=posts),
        ]
    )


@app.post("/workflows/resume-to-interview-prep/run", response_model=WorkflowRunResponse)
def run_resume_to_interview_prep(payload: ResumeWorkflowRequest):
    if not payload.resume or not payload.resume.strip():
        raise HTTPException(status_code=400, detail="Resume text is required")
    if not payload.job_description or not payload.job_description.strip():
        raise HTTPException(status_code=400, detail="Job description is required")

    combined = (
        f"RESUME:\n{payload.resume}\n\nJOB DESCRIPTION:\n{payload.job_description}"
    )

    try:
        match = analyze_resume_match(combined)
        missing = find_missing_skills(combined)
        improvements = improve_resume(combined)
        cover_letter = generate_cover_letter(combined)
        questions = generate_interview_questions(combined)
    except ToolkitUpstreamError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e))

    return WorkflowRunResponse(
        steps=[
            WorkflowStepResult(title="Match Analysis", output=match),
            WorkflowStepResult(title="Missing Skills", output=missing),
            WorkflowStepResult(title="Resume Improvements", output=improvements),
            WorkflowStepResult(title="Cover Letter", output=cover_letter),
            WorkflowStepResult(title="Interview Questions", output=questions),
        ]
    )


# ---------- AI Router ----------

@app.post("/router/plan", response_model=RouterResponse)
def router_plan(payload: RouterRequest, db: Session = Depends(get_db)):
    if not payload.goal or not payload.goal.strip():
        raise HTTPException(status_code=400, detail="Goal is required")

    tools = db.query(Tool).all()
    tool_dicts = [
        {"slug": t.slug, "name": t.name, "category": t.category, "tagline": t.tagline or ""}
        for t in tools
    ]

    try:
        plan = route_goal(payload.goal, tool_dicts)
    except ToolkitUpstreamError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e))

    by_slug = {t["slug"]: t for t in tool_dicts}
    recommended = [
        RouterToolSuggestion(**by_slug[slug])
        for slug in plan.get("recommended_tool_slugs", [])
        if slug in by_slug
    ]

    return RouterResponse(
        message=plan.get("message", "Here's a plan for your goal."),
        recommended_tools=recommended,
        suggested_workflow_slug=plan.get("suggested_workflow_slug"),
        toolkit_steps=plan.get("toolkit_steps", []),
    )



# ---------- visual workflow builder ----------

class BlockIn(BaseModel):
    type: str
    action: str = ""
    params: dict = {}


class BuilderRunRequest(BaseModel):
    blocks: list[BlockIn]
    text: str


class BuilderGenerateRequest(BaseModel):
    goal: str


class MyWorkflowIn(BaseModel):
    name: str
    blocks: list[BlockIn]


class MyWorkflowOut(BaseModel):
    id: int
    name: str
    blocks: list[BlockIn]
    updated_at: Optional[str] = None


def _blocks_to_dicts(blocks: list[BlockIn]) -> list[dict]:
    return [b.model_dump() for b in blocks]


def _workflow_out(w: Workflow) -> MyWorkflowOut:
    return MyWorkflowOut(
        id=w.id,
        name=w.name,
        blocks=[BlockIn(**b) for b in json.loads(w.blocks_json)],
        updated_at=w.updated_at.isoformat() if w.updated_at else None,
    )


def _clean_name(name: str) -> str:
    name = (name or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Give your workflow a name.")
    if len(name) > 80:
        raise HTTPException(status_code=400, detail="Workflow names can be at most 80 characters.")
    return name


@app.post("/builder/run")
def builder_run(payload: BuilderRunRequest):
    try:
        return builder.run_blocks(_blocks_to_dicts(payload.blocks), payload.text)
    except builder.BuilderError as e:
        raise HTTPException(status_code=400, detail=e.message)
    except ToolkitUpstreamError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e))


@app.post("/builder/generate")
def builder_generate(payload: BuilderGenerateRequest):
    if not payload.goal or not payload.goal.strip():
        raise HTTPException(status_code=400, detail="Describe what the workflow should do.")
    return builder.generate_blocks(payload.goal)


@app.get("/my-workflows", response_model=list[MyWorkflowOut])
def list_my_workflows(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Workflow)
        .filter(Workflow.user_id == current_user.id)
        .order_by(Workflow.updated_at.desc())
        .all()
    )
    return [_workflow_out(w) for w in rows]


@app.post("/my-workflows", response_model=MyWorkflowOut, status_code=201)
def create_my_workflow(
    payload: MyWorkflowIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    name = _clean_name(payload.name)
    blocks = _blocks_to_dicts(payload.blocks)
    try:
        builder.validate_blocks(blocks)
    except builder.BuilderError as e:
        raise HTTPException(status_code=400, detail=e.message)
    if db.query(Workflow).filter(Workflow.user_id == current_user.id).count() >= 50:
        raise HTTPException(status_code=400, detail="You can save up to 50 workflows.")
    w = Workflow(user_id=current_user.id, name=name, blocks_json=json.dumps(blocks))
    db.add(w)
    db.commit()
    db.refresh(w)
    return _workflow_out(w)


def _owned_workflow(db: Session, user: User, workflow_id: int) -> Workflow:
    w = db.query(Workflow).filter(Workflow.id == workflow_id, Workflow.user_id == user.id).first()
    if w is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return w


@app.put("/my-workflows/{workflow_id}", response_model=MyWorkflowOut)
def update_my_workflow(
    workflow_id: int,
    payload: MyWorkflowIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    w = _owned_workflow(db, current_user, workflow_id)
    blocks = _blocks_to_dicts(payload.blocks)
    try:
        builder.validate_blocks(blocks)
    except builder.BuilderError as e:
        raise HTTPException(status_code=400, detail=e.message)
    w.name = _clean_name(payload.name)
    w.blocks_json = json.dumps(blocks)
    db.commit()
    db.refresh(w)
    return _workflow_out(w)


@app.post("/my-workflows/{workflow_id}/duplicate", response_model=MyWorkflowOut, status_code=201)
def duplicate_my_workflow(
    workflow_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    src = _owned_workflow(db, current_user, workflow_id)
    if db.query(Workflow).filter(Workflow.user_id == current_user.id).count() >= 50:
        raise HTTPException(status_code=400, detail="You can save up to 50 workflows.")
    copy = Workflow(user_id=current_user.id, name=f"{src.name} (copy)"[:80], blocks_json=src.blocks_json)
    db.add(copy)
    db.commit()
    db.refresh(copy)
    return _workflow_out(copy)


@app.delete("/my-workflows/{workflow_id}")
def delete_my_workflow(
    workflow_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    w = _owned_workflow(db, current_user, workflow_id)
    db.delete(w)
    db.commit()
    return {"deleted": True}
