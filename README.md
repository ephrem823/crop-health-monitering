# 🌿 EthioCrop Health Monitoring System

AI-powered crop disease detection for Ethiopian farmers. Take a leaf photo and get an instant diagnosis with expert treatment advice in **English**, **Amharic (አማርኛ)**, and **Afaan Oromoo**.

---

## Project Structure

```
crop-health-monitering/
├── backend/                  # FastAPI server + ML model
│   ├── app/
│   │   ├── main.py           # API entry point
│   │   ├── config.py         # Class names & treatment advice
│   │   ├── predict.py        # Image preprocessing & inference
│   │   ├── gradcam.py        # Grad-CAM heatmap generation
│   │   ├── database.py       # SQLite history management
│   │   └── gemini_service.py # Gemini AI multilingual treatment
│   ├── models/
│   │   └── crop_health_model_fixed.h5
│   ├── .env                  # API keys (not committed)
│   └── requirements.txt
├── web/                      # Responsive React + Vite web app (mobile & desktop)
│   ├── index.html
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx           # Client-side routing & API health polling
│       ├── components/
│       │   ├── Layout.tsx    # Responsive top navbar (desktop) + bottom tab bar (mobile)
│       │   └── ResultsDisplay.tsx
│       ├── pages/
│       │   ├── HomePage.tsx
│       │   ├── DiagnosisPage.tsx
│       │   ├── HistoryPage.tsx
│       │   └── AboutPage.tsx
│       ├── services/api.ts   # Backend API calls
│       ├── styles/global.css # Responsive mobile + desktop styles
│       └── types/diagnosis.ts
├── ml_research/
│   └── notebooks/            # Model training notebooks
├── start.sh                  # Quick start script (backend + web)
└── README.md
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Web App | React 19, TypeScript, Vite (Responsive Mobile & Desktop) |
| Backend | FastAPI, Python 3.11 |
| ML Model | TensorFlow 2.16, EfficientNet-B0 |
| Explainability | Grad-CAM |
| AI / NLP | Google Gemini Pro |
| Database | SQLite |
| Image Processing | OpenCV, Pillow |

---

## Setup & Installation

### Prerequisites

- Python 3.11
- Node.js 18+
- Modern browser on desktop or mobile

### 1. Backend

```bash
cd backend
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Start the backend:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Web App (Mobile & Desktop)

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173` on desktop, or `http://<YOUR_LOCAL_IP>:5173` from your phone on the same Wi-Fi network.

To serve the built web app directly from FastAPI on port `8000`:

```bash
cd web
npm run build:static
```

Or start both backend and web dev server together:

```bash
./start.sh
```

### 3. Deploy to Vercel (Without TensorFlow / `.h5` Model)

The `api/` directory + [vercel.json](vercel.json) let you deploy the web app and leaf scanning directly to **Vercel** using **Gemini Vision** — no 149 MB `.h5` model or Python/TensorFlow server required:

1. Push this repository to GitHub (or deploy directly with `vercel`).
2. Import the project in **Vercel** (`.vercelignore` automatically excludes `backend/`, `.venv/`, and `*.h5`).
3. Add the Environment Variable in Vercel Project Settings:
   - `GEMINI_API_KEY` = your Google Gemini API key
4. Deploy — Vercel builds `web/` into `web/dist` and serves `/api/predict`, `/api/health`, `/api/history`, and `/api/search` as lightweight Node.js serverless functions, while scan history persists in browser `localStorage`.

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Check API and model status |
| POST | `/api/predict` | Upload leaf image, get diagnosis |
| GET | `/api/history` | Get recent diagnosis history |
| GET | `/api/search?query=` | Search history |
| DELETE | `/api/history` | Clear all history |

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

- **Model** — EfficientNet-B0 fine-tuned on 50 plant disease classes
- **Input** — 240×240 pixels
- **Confidence Threshold** — predictions below 75% are rejected
- **Grad-CAM** — highlights which leaf regions influenced the prediction
- **Gemini Pro** — generates expert treatment advice in Amharic, Afaan Oromoo, and English with traditional and organic remedy sections

---

## Team — Haramaya University

| Name | Role |
|------|------|
| Biniyam Solomon | ML Model & Training |
| Ephrem Alemayehu | Frontend & Backend API Integration |
<<<<<<< HEAD
| Minase Mamacha | Data Collection & Evaluation |
=======
| mulat Alameraw | Data Collection & Evaluation |
|Nahom tewdros  | Backend API Integration |

---

*Built with ❤️ for Ethiopian farmers — ለኢትዮጵያ አርሶ አደሮች በፍቅር የተሰራ — Qonnaan bultootaa Itoophiyaaf jaalalaaan kan hojjetame*

---

> Educational purposes only — Not licensed for commercial use.
>>>>>>> 45a555688b865fa3b6c26192b2102164d8c052e2
