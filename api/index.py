"""FastAPI backend for the LLM chat application.

Provides a streaming chat endpoint backed by the OpenAI Chat Completions API.
Designed to be deployed either locally or as a Vercel Serverless function.
"""

from __future__ import annotations

import os
from typing import List, Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from openai import OpenAI
from pydantic import BaseModel, Field

load_dotenv()

app = FastAPI(
    title="LLM Application API",
    description="A FastAPI backend that proxies OpenAI Chat Completions with streaming support.",
    version="1.0.0",
)

# Allow the Next.js frontend (and any other origin) to call the API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: List[ChatMessage] = Field(
        ...,
        description="Full conversation history. Must contain at least one user message.",
        min_length=1,
    )
    system_prompt: Optional[str] = Field(
        default=None,
        description="Optional system prompt prepended to the conversation.",
    )
    model: str = Field(
        default="gpt-4o-mini",
        description="OpenAI model identifier to use for completion.",
    )
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)
    api_key: Optional[str] = Field(
        default=None,
        description="Optional per-request OpenAI API key. Falls back to OPENAI_API_KEY env var.",
    )


def _resolve_api_key(request_key: Optional[str]) -> str:
    api_key = request_key or os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="No OpenAI API key provided. Set OPENAI_API_KEY or pass api_key in the request body.",
        )
    return api_key


@app.get("/")
def root() -> dict:
    return {"status": "ok", "service": "LLM Application API"}


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/chat")
def chat(request: ChatRequest) -> StreamingResponse:
    """Stream a chat completion back to the client as plain text chunks."""

    api_key = _resolve_api_key(request.api_key)
    client = OpenAI(api_key=api_key)

    messages: List[dict] = []
    if request.system_prompt:
        messages.append({"role": "system", "content": request.system_prompt})
    messages.extend(msg.model_dump() for msg in request.messages)

    def token_stream():
        try:
            stream = client.chat.completions.create(
                model=request.model,
                messages=messages,
                temperature=request.temperature,
                stream=True,
            )
            for chunk in stream:
                if not chunk.choices:
                    continue
                delta = chunk.choices[0].delta
                content = getattr(delta, "content", None)
                if content:
                    yield content
        except Exception as exc:  # noqa: BLE001 - surface error to the client
            yield f"\n\n[error] {exc}"

    return StreamingResponse(token_stream(), media_type="text/plain; charset=utf-8")


@app.post("/api/chat/sync")
def chat_sync(request: ChatRequest) -> dict:
    """Non-streaming variant of the chat endpoint.

    Useful for quick curl tests or environments that do not support streaming.
    """

    api_key = _resolve_api_key(request.api_key)
    client = OpenAI(api_key=api_key)

    messages: List[dict] = []
    if request.system_prompt:
        messages.append({"role": "system", "content": request.system_prompt})
    messages.extend(msg.model_dump() for msg in request.messages)

    try:
        response = client.chat.completions.create(
            model=request.model,
            messages=messages,
            temperature=request.temperature,
        )
        return {"reply": response.choices[0].message.content}
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"OpenAI API error: {exc}") from exc
