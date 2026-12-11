# Briefly frontend

The frontend accepts a public article URL and displays a concise summary from the backend API.

## Requirements

- Node.js and npm
- The Briefly backend running locally (see [`../backend/README.md`](../backend/README.md))

## Set up and start

From the repository root, open a terminal and configure the backend URL:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Keep the frontend process running in this terminal. Start the backend in a second terminal by following its README.

The frontend checks the backend's `/health` endpoint on launch and retries every two seconds while showing a loading screen. Once the backend responds, paste a public article URL and choose **Summarize**.

## Configuration

Set `NEXT_PUBLIC_API_URL` in `.env` to the backend origin, without a trailing slash. For a local backend, use:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Restart the frontend dev server after changing this value. Do not put secrets in `NEXT_PUBLIC_` variables; Next.js exposes them to the browser.
