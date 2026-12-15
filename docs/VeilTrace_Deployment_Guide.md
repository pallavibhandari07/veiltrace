# VeilTrace — Production Deployment Guide

This guide documents how VeilTrace is deployed across **MongoDB Atlas**, **Render** (Backend API), and **Vercel** (Frontend SPA) without exposing secrets.

---

## 1. Deployment Topology

| Component | Platform | Live URL / Target | Source Directory |
|---|---|---|---|
| Frontend SPA | Vercel | https://veiltrace-hazel.vercel.app/ | `frontend/` |
| Backend REST API | Render | https://veiltrace-api.onrender.com | `backend/` |
| Cloud Database | MongoDB Atlas | `veiltrace` database | Managed M0/Cloud Cluster |

---

## 2. Database Setup (MongoDB Atlas)

1. Create a MongoDB Atlas cluster and a dedicated database user under **Database Access** with read/write privileges on the `veiltrace` database.
2. Under **Network Access**, allow `0.0.0.0/0` (required because Render shared/free outbound IPs rotate).
3. Construct the connection string with `/veiltrace` as the database name (URL-encoding any special characters in the password):
   ```text
   mongodb+srv://<db_username>:<db_password>@<cluster-host>/veiltrace?retryWrites=true&w=majority
   ```

---

## 3. Backend Deployment (Render)

Repository includes [render.yaml](../render.yaml) at the project root:
- **Service Type:** Web Service (`node`)
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start` (`node src/server.js`)
- **Health Check Path:** `/api/health`

### Required Render Environment Variables (Set in Render Dashboard Only)

| Variable | Value / Placeholder | Notes |
|---|---|---|
| `NODE_ENV` | `production` | Enables production CORS and rate limits |
| `PORT` | `10000` | Render default web service port |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Primary Gemini model (auto-falls back to `gemini-flash-lite-latest` on transient 503/429) |
| `GEMINI_API_KEY` | `<your_google_ai_studio_key>` | Secret — obtain from Google AI Studio |
| `MONGODB_URI` | `<your_atlas_uri_with_/veiltrace>` | Secret — never commit to Git |
| `JWT_SECRET` | `<cryptographically_random_secret>` | Secret — min 32+ random chars |
| `CLIENT_ORIGIN` | `https://veiltrace-hazel.vercel.app` | Exact Vercel origin (comma-separated if multiple; no trailing slash) |

**Verification:** Visit `https://veiltrace-api.onrender.com/api/health` and confirm:
- `status: "ok"`
- `database: "connected"`
- `aiConfigured: true`

---

## 4. Frontend Deployment (Vercel)

Repository includes [frontend/vercel.json](../frontend/vercel.json) to rewrite all client-side React Router paths to `/index.html`:
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### Vercel Project Settings
- **Framework Preset:** `Vite`
- **Root Directory:** `frontend`
- **Build Command:** `npm run build` (`tsc -b && vite build`)
- **Output Directory:** `dist`

### Required Vercel Environment Variable

| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://veiltrace-api.onrender.com/api/v1` |

After deploying on Vercel, confirm `CLIENT_ORIGIN` in Render matches the exact Vercel URL so browser CORS preflight and credentialed API requests succeed.

---

## 5. Security Checklist Before Any Redeploy

- Confirm `backend/.env` and `frontend/.env` remain ignored in `.gitignore`.
- Run `NODE_ENV=test npm test` in `backend/` and `npm run build` in `frontend/` before pushing to `main`.
- Never log `process.env`, request bodies containing raw files, or `Authorization` / `x-api-key` headers.
