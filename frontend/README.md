# Frontend (Next.js)

A streaming chat UI built with Next.js 14 (App Router), TypeScript and Tailwind CSS. It talks to the FastAPI backend in [`../api`](../api) via a `/api/*` rewrite.

## Features

- Streaming responses (token-by-token) from the backend
- Model picker, temperature slider, custom system prompt
- Optional in-browser OpenAI API key (stored in `localStorage`)
- Stop / new chat controls
- Dark, minimal UI with prompt suggestions

## Getting started

```bash
cd frontend
npm install
cp .env.example .env.local   # optional – defaults to http://localhost:8000
npm run dev
```

Then open `http://localhost:3000`. Make sure the FastAPI backend is running on the URL configured by `NEXT_PUBLIC_BACKEND_URL`.

## Configuration

`NEXT_PUBLIC_BACKEND_URL` controls where `/api/*` requests are proxied to. See `next.config.js`.
