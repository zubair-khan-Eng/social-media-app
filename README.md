# Nebula — MERN social app

Full-stack social app: **React (Vite) + Redux**, **Express + MongoDB + Socket.io**, JWT auth, Cloudinary uploads.

## Repo layout

| Folder    | Role |
|-----------|------|
| `client/` | React SPA (deploy on **Vercel**) |
| `server/` | REST API + Socket.io (deploy on **Render**, **Railway**, **Fly.io**, etc. — **not** Vercel serverless) |

**Why two hosts?** Vercel is ideal for the static/Vite frontend. The Express server uses **long-lived WebSockets** (Socket.io); that fits a Node **web service** (Render/Railway), not Vercel’s serverless model.

## Prerequisites

- Node.js **20+** (see `.nvmrc`)
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))
- [Cloudinary](https://cloudinary.com) (for post images and avatars)

## Local development

### 1. API (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env`: set `MONGODB_URI`, `JWT_SECRET` (10+ characters), `CLIENT_URL=http://localhost:5173`, and Cloudinary keys.

```bash
npm run dev
```

Health check: `http://localhost:5000/api/health`

### 2. Client (`client/`)

```bash
cd client
npm install
```

Default `VITE_API_URL=/api` uses the Vite dev proxy to `http://localhost:5000`.

```bash
npm run dev
```

Open `http://localhost:5173`.

## Push to GitHub

From the project root:

```bash
git init
git add .
git commit -m "Initial commit: Nebula social app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Do **not** commit `.env` files (they are gitignored).

## Deploy frontend on Vercel

1. Import the GitHub repo in [Vercel](https://vercel.com).
2. **Root Directory**: `client`
3. Framework: **Vite** (auto-detected). Build: `npm run build`, output: `dist` (see `client/vercel.json`).
4. **Environment variables** (Production — and Preview if you test PRs):

   | Name | Example |
   |------|---------|
   | `VITE_API_URL` | `https://YOUR-API.onrender.com/api` |
   | `VITE_SOCKET_URL` | *(optional)* Same origin as API, e.g. `https://YOUR-API.onrender.com` — if omitted, it is derived from `VITE_API_URL` |

5. Deploy. Note your Vercel URL, e.g. `https://your-app.vercel.app`.

## Deploy API (example: Render)

1. Create a **Web Service** on [Render](https://render.com) from this repo.
2. **Root Directory**: `server`
3. **Build command**: `npm install && npm run build`
4. **Start command**: `npm start`
5. **Environment variables**:

   | Key | Notes |
   |-----|--------|
   | `NODE_ENV` | `production` |
   | `PORT` | Usually set by Render (e.g. `10000`); the app uses `process.env.PORT`. |
   | `MONGODB_URI` | Atlas or Render Mongo |
   | `JWT_SECRET` | Long random string |
   | `JWT_EXPIRES_IN` | e.g. `7d` |
   | `CLIENT_URL` | Your Vercel URL(s), comma-separated if needed: `https://your-app.vercel.app` or `http://localhost:5173,https://your-app.vercel.app` |
   | `CLOUDINARY_*` | From Cloudinary dashboard |

Optional: use the included [`render.yaml`](render.yaml) as a blueprint (adjust names/regions).

After the API is live, set **`VITE_API_URL`** on Vercel to `https://YOUR-API-HOST/api` and redeploy the frontend.

## Production checklist

- [ ] `CLIENT_URL` on the server includes your **exact** Vercel URL (scheme + host, no trailing slash).
- [ ] `VITE_API_URL` ends with `/api` and matches your deployed API base path.
- [ ] MongoDB Atlas: allow inbound from Render’s IPs or `0.0.0.0/0` for managed DBs (tighten if possible).
- [ ] HTTPS only in production for API and client.

## Scripts (repo root)

```bash
npm run install:all   # install server + client deps
npm run build:server
npm run build:client
```

## License

Private / your choice — add a `LICENSE` file if the repo is public.
