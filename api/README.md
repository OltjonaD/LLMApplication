# Backend API (FastAPI)

FastAPI service that proxies OpenAI Chat Completions and streams responses back to the frontend.

## Endpoints

| Method | Path             | Description                                                          |
| ------ | ---------------- | -------------------------------------------------------------------- |
| GET    | `/`              | Liveness probe (`{"status": "ok"}`)                                  |
| GET    | `/api/health`    | Health check                                                         |
| POST   | `/api/chat`      | Streaming chat completion (returns `text/plain` chunks)              |
| POST   | `/api/chat/sync` | Non-streaming chat completion (returns `{"reply": "..."}`)           |

### Request body

```json
{
  "messages": [
    { "role": "user", "content": "Hello!" }
  ],
  "system_prompt": "You are a helpful assistant.",
  "model": "gpt-4o-mini",
  "temperature": 0.7,
  "api_key": "sk-... (optional, falls back to OPENAI_API_KEY env var)"
}
```

## Running locally

From the repo root:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

export OPENAI_API_KEY=sk-your-key-here
uvicorn api.index:app --reload --port 8000
```

Visit `http://localhost:8000/docs` for the auto-generated Swagger UI.

## Quick test with curl

```bash
curl -N -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Say hi in one word"}]}'
```
