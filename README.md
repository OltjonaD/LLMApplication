# LLMApplication

A full-stack LLM chat application — **FastAPI** backend that proxies the OpenAI Chat Completions API with streaming, and a **Next.js 14** + **TypeScript** + **Tailwind CSS** frontend with a polished, dark chat UI.

> Inspired by [AI-Maker-Space/The-AI-Engineer-Challenge](https://github.com/AI-Maker-Space/The-AI-Engineer-Challenge).

---

## Features

- ⚡ **Streaming chat** — tokens stream from OpenAI through FastAPI directly to the browser.
- 🧠 **Model picker** — switch between `gpt-4o-mini`, `gpt-4o`, `gpt-4.1`, `o3-mini`, etc.
- 🎛 **Custom system prompt** & **temperature** controls.
- 🔐 **Optional in-browser API key** — falls back to the `OPENAI_API_KEY` server env var.
- 🗂 **Full conversation history** sent to the model on each turn.
- 🛑 **Stop / new-chat** controls and prompt suggestions on the empty state.
- 🚀 **Deployable to Vercel** out of the box.

## Project structure

```
.
├── api/                # FastAPI backend
│   ├── index.py
│   └── README.md
├── frontend/           # Next.js 14 (App Router) frontend
│   ├── app/
│   ├── package.json
│   └── README.md
├── requirements.txt    # Python dependencies
├── vercel.json         # Vercel deployment config
└── README.md           # You are here
```

## Prerequisites

- Python ≥ 3.10
- Node.js ≥ 18.17
- An OpenAI API key

## 1. Run the backend

From the repository root:

```bash
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt

export OPENAI_API_KEY=sk-your-key-here
uvicorn api.index:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. Swagger UI: `http://localhost:8000/docs`.

Quick smoke test:

```bash
curl -N -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Say hi in one word"}]}'
```

## 2. Run the frontend

In another terminal:

```bash
cd frontend
npm install
cp .env.example .env.local            # optional — defaults to http://localhost:8000
npm run dev
```

Open <http://localhost:3000>. The Next.js dev server proxies `/api/*` to the FastAPI backend, so no CORS configuration is needed in development.

If you did not set `OPENAI_API_KEY` on the server, you can paste a key into the in-browser **Settings → OpenAI API key** field; it is stored only in your browser's `localStorage`.

## API reference

| Method | Path             | Description                                                |
| ------ | ---------------- | ---------------------------------------------------------- |
| GET    | `/`              | Service liveness probe                                     |
| GET    | `/api/health`    | Health check                                               |
| POST   | `/api/chat`      | **Streaming** chat completion (`text/plain` chunks)        |
| POST   | `/api/chat/sync` | Non-streaming chat completion (`{"reply": "..."}`)         |

### Request body

```json
{
  "messages": [
    { "role": "user", "content": "Hello!" }
  ],
  "system_prompt": "You are a helpful assistant.",
  "model": "gpt-4o-mini",
  "temperature": 0.7,
  "api_key": "sk-..."
}
```

See [`api/README.md`](./api/README.md) for full backend details and [`frontend/README.md`](./frontend/README.md) for frontend details.

## Deploying to Vercel

The included `vercel.json` configures Vercel to:

- Build the FastAPI app as a Python serverless function (`api/index.py`)
- Build the Next.js app from `frontend/`
- Route `/api/*` to the FastAPI function and everything else to the Next.js app

Set the `OPENAI_API_KEY` environment variable in your Vercel project settings before deploying.

## License

MIT — feel free to use this as a starting point for your own LLM applications.
