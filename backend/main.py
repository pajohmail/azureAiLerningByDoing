from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.config import settings
from backend.routers import vision

app = FastAPI(
    title="Azure AI Vision Demo",
    description="AI-900 portfolio project — Computer Vision API demo",
    version="1.0.0",
)

# CORS must be registered BEFORE routers
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(vision.router)
