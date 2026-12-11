# Briefly frontend

Briefly takes a public article URL and displays a concise summary from the backend API.

## Start the app locally

Start the backend first by following the setup and run instructions in [`../backend/README.md`](../backend/README.md). The backend should be available at `http://localhost:8000`.

In a second terminal, from the `frontend` directory:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Backend URL

The frontend reads the backend origin from `frontend/.env`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Change the value if the backend runs elsewhere, then restart the frontend dev server. On launch, the frontend checks the backend's `/health` endpoint and retries every two seconds while showing a loading screen. Once the backend is available, paste a public article URL and choose **Summarize**.
