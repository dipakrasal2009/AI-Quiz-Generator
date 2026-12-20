# NeuroQuiz AI — AI Quiz Generator & Intelligent Performance Analyzer

A full-stack educational platform built with **React + Vite + Tailwind CSS + Recharts** and **Python FastAPI + SQLAlchemy + SQLite + Groq AI**. Learners can generate custom MCQs on any subject, verify answers with instant explanations, receive authoritative backend scoring, identify weak topics, and get personalized AI study recommendations.

---

## Features

- **JWT Authentication**: Secure registration, login, password hashing (`passlib` + `bcrypt`), session persistence, and strict user-level data isolation.
- **Dynamic AI Quiz Generation (Groq)**: Generate 5, 10, 15, 20, or 25 MCQs across Easy, Medium, or Hard difficulty with strict Pydantic JSON validation.
- **Interactive Quiz Engine**: Question navigation strip, progress bar, per-question **Check Answer** with answer locking and explanations, and pre-submission confirmation dialog.
- **Intelligent Performance Analytics**: Authoritative backend grading, score progress ring, accuracy donut chart, topic-wise performance breakdown, and automatic weak-topic detection (`< 70%`).
- **Personalized AI Coaching**: Groq-generated actionable study recommendations tailored to each user's actual mistakes and weak concepts, persisted in SQLite.
- **Quiz History & Search**: Search by subject, filter by performance tier or date range, and reopen any previous result.
- **One-Command Startup**: Run both FastAPI and Vite together with a single `npm run dev` command from the project root.

---

## Project Structure

```text
ai-quiz-generator/
├── frontend/                  # React + Vite + Tailwind CSS + Recharts
│   ├── public/images/         # Local background & analytics visuals
│   └── src/
│       ├── components/        # Reusable UI components & modals
│       ├── context/           # AuthContext & ToastContext
│       ├── hooks/             # useAuth & useToast
│       ├── layouts/           # AppLayout with responsive sidebar
│       ├── pages/             # Login, Register, Dashboard, Generate, Quiz, Results, History, Performance
│       ├── services/          # Axios API clients
│       ├── styles/            # Tailwind theme & glassmorphism styles
│       └── utils/             # Formatters & API error helpers
├── backend/                   # FastAPI + SQLAlchemy + SQLite + Groq
│   ├── app/
│   │   ├── api/               # Route handlers (auth, dashboard, quizzes, history, recommendations)
│   │   ├── core/              # Settings, JWT security, exception handlers
│   │   ├── database/          # SQLite session & initialization
│   │   ├── models/            # SQLAlchemy ORM models
│   │   ├── repositories/      # Data access layer
│   │   ├── schemas/           # Pydantic v2 request/response schemas
│   │   ├── services/          # Business logic & Groq integration
│   │   └── main.py            # FastAPI entrypoint
│   ├── tests/                 # Pytest integration suite
│   ├── .env.example           # Environment template
│   └── requirements.txt
├── scripts/                   # Cross-platform root runner scripts
├── package.json               # Root one-command scripts
└── README.md
```

---

## First-Time Setup & Startup

### Prerequisites
- **Node.js** (v18+ recommended)
- **Python** (3.10+ recommended)
- A **Groq API Key** from [Groq Console](https://console.groq.com/keys)

### 1. Install All Dependencies (Frontend + Backend Virtualenv)
From the project root (`ai-quiz-generator/`):

```bash
npm run install:all
```

This installs root dependencies (`concurrently`), installs `frontend/` npm packages, creates `backend/venv`, installs `backend/requirements.txt`, and creates `backend/.env` from `backend/.env.example` if it does not already exist.

### 2. Configure Groq API Key
Open `backend/.env` and set your Groq API key and secret key:

```env
SECRET_KEY=replace-with-a-long-random-secret
GROQ_API_KEY=gsk_your_actual_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
```

### 3. Start the Full-Stack Application (One Command)
From the project root (`ai-quiz-generator/`):

```bash
npm run dev
```

This launches both servers concurrently and streams logs in one terminal:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **Interactive API Docs**: http://localhost:8000/docs

Stopping the root process (`Ctrl + C`) terminates both FastAPI and Vite cleanly.

---

## Testing & Production Build

Run backend unit/integration tests and verify the frontend production build:

```bash
npm run test
```

Build the frontend separately:

```bash
npm run build
```
