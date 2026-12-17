# DILP Frontend

React, TypeScript and Vite front end for the DILP learning platform.

## Local development

```
npm install
npm run dev
```

The dev server runs on http://127.0.0.1:5173 and proxies `/api` to http://127.0.0.1:8000.

## Environment variables

Copy `.env.example` to `.env` and fill in the values:

| Name | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend origin, for example `https://dilp-api.onrender.com` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID. The Google button is hidden when empty. |
| `VITE_ADMIN_EMAIL` | Optional gate for the admin area |
| `VITE_ADMIN_PASSWORD` | Optional gate for the admin area |

Vite reads these at build time, so set them in Vercel too and redeploy after any change.

## Deploy on Vercel

1. Import this repo at vercel.com.
2. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
3. Add the environment variables above under Project Settings -> Environment Variables.
4. Deploy. `vercel.json` rewrites every route to `index.html`, so React Router pages work on refresh.
5. Add the Vercel URL to `CORS_ORIGINS` and `FRONTEND_URL` on the backend.

The backend lives in its own repo: https://github.com/rhemapollyn/DILP-2.0
