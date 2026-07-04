# Attendo — Face Recognition Attendance System

A full-stack face recognition attendance system: React (webcam capture) + FastAPI backend +
InsightFace (ArcFace deep-learning embeddings) for recognition + SQLite storage.

## Architecture

```
┌─────────────┐      images/frames      ┌──────────────┐
│   React UI   │ ───────────────────▶  │  FastAPI      │
│ (webcam)     │ ◀─────────────────── │  backend       │
└─────────────┘      JSON results       └──────┬───────┘
                                                │
                                    ┌───────────┴───────────┐
                                    │  face_engine.py        │
                                    │  (InsightFace/ArcFace)  │
                                    └───────────┬───────────┘
                                                │
                                        ┌───────┴───────┐
                                        │ SQLite (attendance.db) │
                                        └───────────────┘
```

- **Face detection + recognition:** InsightFace `buffalo_l` bundle (SCRFD detector + ArcFace
  recognition model, 512-d embeddings). Matching uses cosine similarity with a 0.45 threshold.
- **Backend:** FastAPI, endpoints for student registration and attendance marking.
- **Frontend:** React + Vite, webcam capture via `getUserMedia`, no external face SDKs on the
  client — all inference happens server-side.
- **Storage:** SQLite (`students`, `attendance` tables). One attendance row per student per day
  (duplicate scans on the same day are reported as "already marked today").

## Setup

### 1. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
python3 database.py            # initializes attendance.db
python3 main.py                # starts API on http://localhost:8000
```

On first run, `insightface` downloads the `buffalo_l` model bundle (~300MB) automatically to
`~/.insightface/models/`. This needs a normal internet connection (GitHub release assets) —
give it a minute the first time you register a student or scan a face.

Visit `http://localhost:8000/docs` for interactive API docs (Swagger UI).

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env            # points frontend at http://localhost:8000
npm run dev                     # starts on http://localhost:5173
```

Open `http://localhost:5173` in your browser and allow camera access.

## Usage

1. **Register** — enter roll number + name, capture one clear front-facing frame per student.
2. **Scan** — position your face in frame, click "Scan face". Marks attendance if matched
   (cosine similarity ≥ 0.45), reports "Not recognized" otherwise.
3. **Records** — view today's attendance, full history, or the registered student roster
   (with delete option).

## Notes on accuracy & tuning

- Threshold `0.45` in `main.py` (`engine.match(..., threshold=0.45)`) balances false accepts vs.
  false rejects. Raise it (e.g. 0.55) for stricter matching in low-diversity groups (twins,
  siblings); lower it if legitimate students are frequently rejected.
- Register in good, even lighting, facing the camera directly, for the most stable embedding.
- The system is single-frame per scan (no liveness/anti-spoof check in this version) — a
  photo held up to the camera could pass. A natural v2 addition: blink detection or a
  challenge-response liveness check, worth mentioning as a "future work" item on your resume/README.

## Deployment (for your portfolio)

### Backend → Render

1. Push this repo to GitHub.
2. On [render.com](https://render.com) → **New → Web Service** → connect your repo, root
   directory `backend/`.
3. Render should auto-detect Python. If asked manually:
   - **Build command:** `pip install -r requirements.txt`
   - **Start command:** `python3 database.py && uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add an environment variable `ALLOWED_ORIGIN` = your Vercel frontend URL (set this *after*
   deploying the frontend and getting its URL — leave it unset for now, defaults to `*`).
5. Deploy. First request will trigger the ~300MB InsightFace model download — the *first*
   `/students/register` or `/attendance/mark` call after a cold start will be slow (~1-2 min);
   subsequent calls are fast. Render's free tier disk is ephemeral, so this re-downloads after
   each redeploy/restart — acceptable for a portfolio demo, not for real production scale.
6. Note your backend URL, e.g. `https://attendo-backend.onrender.com`.

### Frontend → Vercel

1. On [vercel.com](https://vercel.com) → **New Project** → import the same repo, root
   directory `frontend/`.
2. Vercel auto-detects Vite. Add environment variable:
   - `VITE_API_BASE` = your Render backend URL from above (no trailing slash)
3. Deploy. Vercel serves HTTPS by default, which `getUserMedia` (webcam) requires.
4. Once deployed, go back to Render and set `ALLOWED_ORIGIN` to your Vercel URL, then
   redeploy the backend so CORS is locked down to just your frontend.

### Free-tier caveats worth knowing (and mentioning if asked in an interview)

- Render free tier spins down after inactivity — first request after idle takes ~30-50s to
  wake up, plus the model reload time above.
- SQLite (`attendance.db`) resets on Render free tier redeploys since disk isn't persistent.
  For a "real" production version you'd swap in Postgres (Render offers a free Postgres
  instance) — worth namechecking this tradeoff in your project README/resume as a known
  limitation and next step.

## Tech stack (for your resume)

Python, FastAPI, OpenCV, InsightFace (ArcFace/SCRFD deep learning models), SQLite, React, Vite,
REST API design, cosine-similarity-based face matching.
