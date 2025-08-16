# deepak's chat

A modern Vite + React + TypeScript chat UI with shadcn/ui and Tailwind CSS. Supports streaming responses via OpenRouter/DeepSeek, dark/light theme toggle, mobile drawer sidebar, and GitHub‑flavored Markdown rendering (tables, code, lists).

## Prerequisites

- Node.js 18+ and npm (or bun/pnpm/yarn)

## Setup

1) Install deps
```sh
npm i
```

2) Configure env (optional: already set up to use a default key via VITE_DEFAULT_OPENROUTER_KEY)
```sh
cp .env .env.local
# then edit .env.local as needed
```

3) Run dev server
```sh
npm run dev
```

## Build
```sh
npm run build
npm run preview
```

## Tech
- Vite, React 18, TypeScript
- shadcn/ui (Radix primitives), Tailwind CSS
- react-markdown + remark-gfm

## Notes
- The API key can be shown read‑only from env and is used automatically.
