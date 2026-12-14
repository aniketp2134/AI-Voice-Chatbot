import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from database import init_db
from routes.chat import router as chat_router
from routes.conversations import router as conversations_router

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Run startup initialization such as SQLite schema creation."""
    init_db()
    yield


app = FastAPI(
    title="VoxAI Voice Chatbot API",
    description="REST API for AI Voice Chatbot supporting text chat, conversation persistence, and Gemini AI responses.",
    version="1.1.0",
    lifespan=lifespan,
)

raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch unhandled exceptions and return clean structured JSON."""
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected server error occurred.",
            "error_code": "INTERNAL_SERVER_ERROR",
        },
    )


app.include_router(chat_router)
app.include_router(conversations_router)
