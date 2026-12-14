# VoxAI — AI Voice & Text Chatbot (React + FastAPI + SQLite + Gemini API)

VoxAI is a full-stack AI Voice and Text Chatbot built with **React (Vite)** on the frontend and **Python (FastAPI)** with **SQLite** persistence and the **Google Gen AI SDK (`google-genai`)** on the backend. Users can type prompts or speak naturally via the browser **Web Speech API**, receive context-aware Gemini replies over a validated **REST API**, and listen to responses via **SpeechSynthesis** or manual playback controls.

## Quick Start (Windows PowerShell)

### 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Edit .env and set your GEMINI_API_KEY
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
Open Swagger UI at `http://localhost:8000/docs`.

### 2. Frontend Setup
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open the React app at `http://localhost:5173`.

## API Endpoints
- `GET /api/health` — Backend health and Gemini key configuration check
- `POST /api/chat` — Send user message, maintain SQLite conversation context, and return Gemini response
- `GET /api/conversations` — List saved conversations
- `POST /api/conversations` — Create a conversation
- `GET /api/conversations/{id}` — Get full message history for a conversation
- `PATCH /api/conversations/{id}` — Rename a conversation
- `DELETE /api/conversations/{id}` — Delete a conversation
