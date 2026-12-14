# 🌿 EthioCrop — Crop Health Monitoring System

AI-powered crop disease detection for Ethiopian farmers. Take a leaf photo and get an instant diagnosis with expert treatment advice in **English**, **Amharic (አማርኛ)**, and **Afaan Oromoo**.

---

## Project Structure

```
crop-health-monitering/
├── backend/                        # FastAPI server + ML model
│   ├── app/
│   │   ├── main.py                 # FastAPI entry point & API routes
│   │   ├── config.py               # Class names, treatment advice, model path
│   │   ├── predict.py              # Image preprocessing & inference
│   │   ├── gradcam.py              # Grad-CAM heatmap generation
│   │   ├── database.py             # SQLite history (stored at backend/crop_health.db)
│   │   └── gemini_service.py       # Gemini AI multilingual treatment advice
│   ├── models/
│   │   └── crop_health_model_fixed.h5   # Trained EfficientNet-B0 (not committed)
│   ├── .env                        # Local secrets — not committed (see .env.example)
│   ├── .env.example                # Template for environment variables
│   └── requirements.txt
│
├── web/                            # Responsive React + Vite frontend
│   ├── src/
│   │   ├── App.tsx                 # Client-side routing
│   │   ├── components/
│   │   │   ├── Layout.tsx          # Sticky header + mobile bottom tab bar
│   │   │   └── ResultsDisplay.tsx  # Diagnosis result cards
│   │   ├── pages/
│   │   │   ├── HomePage.tsx
│   │   │   ├── DiagnosisPage.tsx   # Upload / camera + leaf scan
│   │   │   ├── HistoryPage.tsx     # Scan history, search, CSV/PDF export
│   │   │   └── AboutPage.tsx
│   │   ├── services/api.ts         # Backend API client
│   │   ├── styles/global.css       # Design system & responsive layout
│   │   └── types/diagnosis.ts      # TypeScript interfaces
│   ├── .env.example                # Template for VITE_API_BASE
│   ├── vite.config.ts              # Vite config with /api proxy for dev
│   └── package.json
│
├── api/                            # Vercel serverless functions (Node.js)
│   ├── health.js
│   ├── predict.js                  # Calls Gemini Vision — no TensorFlow needed
│   ├── history.js                  # Returns empty list; history lives in localStorage
│   └── search.js
│
├── ml_research/
│   └── notebooks/                  # Model training notebooks
│
├── vercel.json                     # Vercel deployment config
├── start.sh                        # Quick-start: backend + web dev server
└── README.md
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite |
| Backend | FastAPI, Python 3.11, Uvicorn |
| ML Model | TensorFlow 2.16, Keras 3.3, EfficientNet-B0 |
| Explainability | Grad-CAM |
| AI / NLP | Google Gemini Flash |
| Database | SQLite (local) / localStorage (Vercel) |
| Image Processing | OpenCV, Pillow |
| Deployment | Vercel (frontend + serverless API) or self-hosted |

---

## Setup — Local Development

### Prerequisites

- Python 3.11
- Node.js 18+

### 1. Backend (FastAPI)

```bash
cd backend
python3.11 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Copy the environment template and add your Gemini API key:

```bash
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=your_key_here
```

Place the trained model at `backend/models/crop_health_model_fixed.h5`, then start:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Web App

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173` on desktop, or `http://<LAN_IP>:5173` from your phone on the same Wi-Fi.

The Vite dev server automatically proxies `/api/*` requests to the FastAPI backend, so no extra configuration is needed during development.

### 3. Quick Start (both at once)

```bash
./start.sh
```

---

## Deployment to Vercel

The `api/` directory and `vercel.json` allow you to deploy without TensorFlow — leaf analysis is handled by Gemini Vision instead.

1. Push this repository to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add a **GEMINI_API_KEY** environment variable in Vercel Project Settings.
4. Deploy — Vercel builds `web/dist` and serves the four serverless API functions.

The `.vercelignore` file already excludes `backend/`, `.venv/`, and all `.h5` model files.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key |
| `MODEL_PATH` | No | `backend/models/crop_health_model_fixed.h5` | Absolute path to the trained model |
| `ALLOWED_ORIGINS` | No | `*` | Comma-separated list of allowed CORS origins |

### Frontend (`web/.env.local`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE` | No | `` (empty) | Backend base URL. Leave empty in production (same-origin). Set to `http://localhost:8000` only if you bypass the Vite proxy. |

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Backend and model status |
| POST | `/api/predict` | Upload leaf image, receive diagnosis |
| GET | `/api/history?limit=50` | Recent diagnosis history |
| GET | `/api/search?query=` | Search history by crop or condition |
| DELETE | `/api/history` | Clear all history records |
| DELETE | `/api/history/{id}` | Delete a single record |

---

## Supported Crops — 50 Disease Classes

| Crop | Conditions |
|------|-----------|
| Coffee | Cercospora, Leaf Rust, Phoma, Healthy |
| Enset | Bacterial Wilt, Healthy |
| Maize / Corn | Common Rust, Gray Leaf Spot, Northern Leaf Blight, Blight, Healthy |
| Potato | Early Blight, Late Blight, Healthy |
| Tomato | Bacterial Spot, Early Blight, Late Blight, Leaf Mold, Septoria, Spider Mites, Target Spot, Yellow Leaf Curl Virus, Mosaic Virus, Healthy |
| Apple | Scab, Black Rot, Cedar Rust, Healthy |
| Grape | Black Rot, Esca, Leaf Blight, Healthy |
| Peach | Bacterial Spot, Healthy |
| Orange | Citrus Greening |
| Strawberry | Leaf Scorch, Healthy |
| Pepper | Bacterial Spot, Healthy |
| Blueberry, Cherry, Raspberry, Soybean | Healthy |
| Squash | Powdery Mildew |

---

## AI Features

- **Model** — EfficientNet-B0 fine-tuned on 50 plant disease classes, 240×240 input
- **Confidence threshold** — predictions below 75% are returned as low-confidence and flagged for the user
- **Grad-CAM** — highlights which leaf regions most influenced the prediction
- **Gemini Flash** — generates expert treatment advice in Amharic, Afaan Oromoo, and English with traditional, organic, and preventive sections

---

## Team — Haramaya University

| Name | Role |
|------|------|
| Biniyam Solomon | ML Model & Training |
| Ephrem Alemayehu | Frontend & Backend API Integration |
| Minase Mamacha | Data Collection & Evaluation |
| Mulat Alameraw | Data Collection & Evaluation |
| Nahom Tewodros | Backend API Integration |

---

*Built with ❤️ for Ethiopian farmers — ለኢትዮጵያ አርሶ አደሮች በፍቅር የተሰራ — Qonnaan bultootaa Itoophiyaaf jaalalaaan kan hojjetame*

> Educational purposes only — Not licensed for commercial use.
