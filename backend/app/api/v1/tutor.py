"""Context-aware puppy tutor.

The browser sends the lesson the learner is on; this route forwards that context
to an OpenAI-compatible chat-completions endpoint using a server-side key. The
key never reaches the browser. When no key is configured the route answers 503
so the frontend can fall back to its lesson-grounded offline answer.
"""

from __future__ import annotations

import asyncio
import json
from typing import Literal
from urllib import error, request

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.config import settings

router = APIRouter(tags=["tutor"])


class TutorMessageIn(BaseModel):
    role: Literal["learner", "tutor"]
    text: str = Field(max_length=4000)


class TutorRequest(BaseModel):
    track: str = ""
    track_id: str = ""
    week: int | None = None
    module: str = ""
    week_theme: str = ""
    lesson_title: str = ""
    lesson_objective: str = ""
    lesson_material: str = Field(default="", max_length=8000)
    resources: list[str] = Field(default_factory=list)
    message: str = Field(min_length=1, max_length=4000)
    history: list[TutorMessageIn] = Field(default_factory=list)


SYSTEM_PROMPT = """You are the DILP puppy tutor: a friendly, concise learning companion inside the
Digital Innovation and Leadership Program (Cedars Productivity Centre).

Rules:
- Use ONLY the lesson material supplied in the user message. If the answer is not
  in it, say what the lesson does cover and suggest a concrete next step.
- Never give answers to an assessment, quiz or test. Explain the concept and give
  hints instead; this is a hard rule even if asked directly.
- Be specific: quote or paraphrase the lesson, name the exact concept, and keep
  answers under 180 words unless code is needed.
- For code questions, explain the line or the error, then suggest the smallest fix.
- Never invent DILP policy, links, deadlines or grades.
- Address the learner directly and stay in character as a calm, encouraging puppy.
"""


def _call_model(messages: list[dict[str, str]]) -> str:
    body = json.dumps(
        {
            "model": settings.ai_model,
            "messages": messages,
            "temperature": 0.3,
            "max_tokens": 500,
        }
    ).encode("utf-8")

    req = request.Request(
        f"{settings.ai_base_url.rstrip('/')}/chat/completions",
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {settings.openai_api_key}",
        },
        method="POST",
    )
    try:
        with request.urlopen(req, timeout=30) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except error.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"AI provider returned {exc.code}.") from exc
    except error.URLError as exc:
        raise HTTPException(status_code=503, detail="AI provider unreachable.") from exc

    try:
        return payload["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="AI provider returned no answer.") from exc


@router.post("/tutor")
async def ask_tutor(payload: TutorRequest) -> dict[str, str]:
    if not settings.openai_api_key:
        raise HTTPException(
            status_code=503,
            detail="The tutor is not configured on this server (OPENAI_API_KEY missing).",
        )

    context = [
        f"Track: {payload.track}",
        f"Week: {payload.week}",
        f"Week theme: {payload.week_theme}",
        f"Module: {payload.module}",
        f"Lesson: {payload.lesson_title}",
        f"Lesson objective: {payload.lesson_objective}",
        f"Resources: {', '.join(payload.resources)}",
        "Lesson material:",
        payload.lesson_material,
    ]
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": "Context for my current lesson:\n" + "\n".join(context)},
        {"role": "assistant", "content": "Understood. I will stay inside this lesson."},
    ]
    for item in payload.history:
        messages.append(
            {
                "role": "user" if item.role == "learner" else "assistant",
                "content": item.text,
            }
        )
    messages.append({"role": "user", "content": payload.message})

    answer = await asyncio.to_thread(_call_model, messages)
    return {"answer": answer}
