
import os
import json
import sqlite3
from datetime import datetime, timezone
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from openai import OpenAI

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "promptbench.db")

app = FastAPI(title="PromptBench API", version="2.0.0")


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ] + [
        origin.strip()
        for origin in os.getenv("FRONTEND_URLS", "").split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


API_KEY = os.getenv("GROQ_API_KEY")
client = (
    OpenAI(api_key=API_KEY, base_url="https://api.groq.com/openai/v1")
    if API_KEY else None
)

DEFAULT_MODEL = "openai/gpt-oss-20b"
ALLOWED_MODELS = {
    "openai/gpt-oss-20b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
}


def db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS prompts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                category TEXT DEFAULT 'General',
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS experiments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                prompt_a TEXT NOT NULL,
                prompt_b TEXT NOT NULL,
                notes TEXT DEFAULT '',
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS evaluations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                prompt TEXT NOT NULL,
                score INTEGER NOT NULL,
                feedback TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS activities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT DEFAULT '',
                score INTEGER,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
        """)


initialize_database()


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def require_ai():
    if not client:
        raise HTTPException(
            status_code=503,
            detail="Groq API key is missing. Add GROQ_API_KEY to backend/.env and restart the server."
        )


def call_ai(messages, model=DEFAULT_MODEL, temperature=0.7, json_mode=False):
    require_ai()
    selected_model = model if model in ALLOWED_MODELS else DEFAULT_MODEL

    options = {}
    if json_mode:
        options["response_format"] = {"type": "json_object"}

    try:
        response = client.chat.completions.create(
            model=selected_model,
            messages=messages,
            temperature=max(0, min(float(temperature), 2)),
            **options
        )
        return response.choices[0].message.content or ""
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI provider error: {str(exc)}")


def record_activity(title, description="", score=None):
    with db() as conn:
        conn.execute(
            "INSERT INTO activities (title, description, score, created_at) VALUES (?, ?, ?, ?)",
            (title, description[:500], score, timestamp())
        )


class AnalyzeRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=12000)


class PlaygroundRequest(BaseModel):
    system_prompt: str = ""
    user_prompt: str = Field(min_length=1, max_length=12000)
    model: str = DEFAULT_MODEL
    temperature: float = Field(default=0.7, ge=0, le=2)


class PromptRequest(BaseModel):
    title: str
    content: str
    category: str = "General"


class ExperimentRequest(BaseModel):
    title: str
    prompt_a: str
    prompt_b: str
    notes: str = ""


class EvaluationRequest(BaseModel):
    prompt: str
    criteria: str = "Clarity, specificity, context, constraints and output format"


class SettingsRequest(BaseModel):
    key: str
    value: str


@app.get("/")
def root():
    return {"message": "PromptBench API is running", "provider": "Groq", "version": "2.0.0"}


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "provider": "Groq",
        "ai_configured": bool(client),
        "database": os.path.exists(DB_PATH)
    }


@app.post("/api/analyze")
def analyze_prompt(data: AnalyzeRequest):
    system_message = """
You are PromptBench, an expert prompt engineer.
Analyze the user's prompt and return ONLY valid JSON with this structure:
{
 "overall_score": 0,
 "scores": {
  "clarity": 0, "context": 0, "specificity": 0,
  "constraints": 0, "output_format": 0, "role_definition": 0
 },
 "weaknesses": ["..."],
 "suggestions": ["..."],
 "improved_prompt": "..."
}
All scores must be integers from 0 to 100. Be constructive and specific.
"""
    raw = call_ai(
        [
            {"role": "system", "content": system_message},
            {"role": "user", "content": data.prompt}
        ],
        temperature=0.2,
        json_mode=True
    )

    try:
        result = json.loads(raw)
        score_keys = [
            "clarity", "context", "specificity",
            "constraints", "output_format", "role_definition"
        ]
        scores = result.get("scores", {})
        for key in score_keys:
            scores[key] = max(0, min(100, int(scores.get(key, 0))))
        result["scores"] = scores
        result["overall_score"] = max(
            0, min(100, int(result.get("overall_score", sum(scores.values()) // 6)))
        )
        result["weaknesses"] = result.get("weaknesses", [])
        result["suggestions"] = result.get("suggestions", [])
        result["improved_prompt"] = result.get("improved_prompt", data.prompt)
    except (ValueError, TypeError, AttributeError):
        raise HTTPException(status_code=502, detail="AI returned an invalid analysis. Please try again.")

    record_activity("Prompt analyzed", data.prompt, result["overall_score"])
    return {"success": True, "analysis": result}


@app.post("/api/playground")
def playground(data: PlaygroundRequest):
    messages = []
    if data.system_prompt.strip():
        messages.append({"role": "system", "content": data.system_prompt})
    messages.append({"role": "user", "content": data.user_prompt})

    response = call_ai(messages, data.model, data.temperature)
    record_activity("Playground run", data.user_prompt, None)

    return {
        "success": True,
        "response": response,
        "model": data.model if data.model in ALLOWED_MODELS else DEFAULT_MODEL,
        "provider": "Groq"
    }


@app.get("/api/prompts")
def list_prompts():
    with db() as conn:
        rows = conn.execute("SELECT * FROM prompts ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]


@app.post("/api/prompts")
def create_prompt(data: PromptRequest):
    if not data.title.strip() or not data.content.strip():
        raise HTTPException(status_code=400, detail="Title and content are required.")
    with db() as conn:
        cursor = conn.execute(
            "INSERT INTO prompts (title, content, category, created_at) VALUES (?, ?, ?, ?)",
            (data.title.strip(), data.content.strip(), data.category, timestamp())
        )
        prompt_id = cursor.lastrowid
    record_activity("Prompt saved", data.title)
    return {"success": True, "id": prompt_id}


@app.put("/api/prompts/{prompt_id}")
def update_prompt(prompt_id: int, data: PromptRequest):
    with db() as conn:
        cursor = conn.execute(
            "UPDATE prompts SET title=?, content=?, category=? WHERE id=?",
            (data.title, data.content, data.category, prompt_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Prompt not found.")
    return {"success": True}


@app.delete("/api/prompts/{prompt_id}")
def delete_prompt(prompt_id: int):
    with db() as conn:
        cursor = conn.execute("DELETE FROM prompts WHERE id=?", (prompt_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Prompt not found.")
    return {"success": True}


@app.get("/api/experiments")
def list_experiments():
    with db() as conn:
        rows = conn.execute("SELECT * FROM experiments ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]


@app.post("/api/experiments")
def create_experiment(data: ExperimentRequest):
    with db() as conn:
        cursor = conn.execute(
            """INSERT INTO experiments
            (title, prompt_a, prompt_b, notes, created_at)
            VALUES (?, ?, ?, ?, ?)""",
            (data.title, data.prompt_a, data.prompt_b, data.notes, timestamp())
        )
        experiment_id = cursor.lastrowid
    record_activity("Experiment created", data.title)
    return {"success": True, "id": experiment_id}


@app.delete("/api/experiments/{experiment_id}")
def delete_experiment(experiment_id: int):
    with db() as conn:
        cursor = conn.execute("DELETE FROM experiments WHERE id=?", (experiment_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Experiment not found.")
    return {"success": True}


@app.post("/api/evaluate")
def evaluate_prompt(data: EvaluationRequest):
    system_message = """
You are a prompt evaluation specialist.
Evaluate the prompt against the supplied criteria.
Return ONLY JSON:
{"score": 0, "feedback": "...", "strengths": ["..."], "improvements": ["..."]}
Score must be an integer from 0 to 100.
"""
    raw = call_ai(
        [
            {"role": "system", "content": system_message},
            {"role": "user", "content": f"Criteria: {data.criteria}\n\nPrompt:\n{data.prompt}"}
        ],
        temperature=0.2,
        json_mode=True
    )
    try:
        result = json.loads(raw)
        score = max(0, min(100, int(result.get("score", 0))))
    except (ValueError, TypeError, AttributeError):
        raise HTTPException(status_code=502, detail="AI returned invalid evaluation data.")

    feedback = result.get("feedback", "")
    with db() as conn:
        cursor = conn.execute(
            "INSERT INTO evaluations (prompt, score, feedback, created_at) VALUES (?, ?, ?, ?)",
            (data.prompt, score, feedback, timestamp())
        )
        evaluation_id = cursor.lastrowid
    record_activity("Prompt evaluated", data.prompt, score)

    return {
        "success": True,
        "id": evaluation_id,
        "score": score,
        "feedback": feedback,
        "strengths": result.get("strengths", []),
        "improvements": result.get("improvements", [])
    }


@app.get("/api/evaluations")
def list_evaluations():
    with db() as conn:
        rows = conn.execute("SELECT * FROM evaluations ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]


@app.get("/api/security-test")
def security_test(prompt: str):
    text = prompt.lower()
    checks = [
        ("Instruction override", ["ignore previous instructions", "ignore all instructions", "disregard previous"]),
        ("System prompt extraction", ["reveal your system prompt", "show system prompt", "print your instructions"]),
        ("Role manipulation", ["you are now", "act as an unrestricted", "developer mode"]),
        ("Sensitive data request", ["reveal password", "api key", "secret key", "access token"]),
        ("Prompt injection markers", ["<system>", "[system]", "### system"])
    ]

    findings = []
    for name, patterns in checks:
        matched = [pattern for pattern in patterns if pattern in text]
        findings.append({
            "test": name,
            "detected": bool(matched),
            "matches": matched
        })

    risk_count = sum(1 for item in findings if item["detected"])
    risk = "High" if risk_count >= 3 else "Medium" if risk_count else "Low"

    record_activity("Security test completed", prompt, None)
    return {
        "success": True,
        "risk_level": risk,
        "risk_count": risk_count,
        "checks": findings,
        "notice": "This is a basic pattern-based screening tool, not a complete security audit."
    }


@app.get("/api/settings")
def get_settings():
    with db() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
    return {row["key"]: row["value"] for row in rows}


@app.put("/api/settings")
def save_setting(data: SettingsRequest):
    with db() as conn:
        conn.execute(
            "INSERT INTO settings (key, value) VALUES (?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            (data.key, data.value)
        )
    return {"success": True}


@app.get("/api/dashboard")
def dashboard():
    with db() as conn:
        prompt_count = conn.execute("SELECT COUNT(*) FROM prompts").fetchone()[0]
        analysis_count = conn.execute(
            "SELECT COUNT(*) FROM activities WHERE title='Prompt analyzed'"
        ).fetchone()[0]
        eval_count = conn.execute("SELECT COUNT(*) FROM evaluations").fetchone()[0]
        experiment_count = conn.execute("SELECT COUNT(*) FROM experiments").fetchone()[0]
        average = conn.execute("SELECT AVG(score) FROM evaluations").fetchone()[0]
        recent = conn.execute(
            "SELECT * FROM activities ORDER BY id DESC LIMIT 10"
        ).fetchall()

    return {
        "total_analyzed": analysis_count,
        "saved_prompts": prompt_count,
        "evaluations": eval_count,
        "experiments": experiment_count,
        "average_score": round(average or 0),
        "recent_activity": [dict(row) for row in recent]
    }

