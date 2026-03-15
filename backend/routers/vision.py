import mimetypes
from fastapi import APIRouter, File, UploadFile, HTTPException
from backend.config import settings
from backend.models.schemas import AnalysisResponse
from backend.services import azure_vision

router = APIRouter(prefix="/api")

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/gif", "image/bmp", "image/webp"}


@router.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_image(file: UploadFile = File(...)) -> AnalysisResponse:
    mime_type = file.content_type or mimetypes.guess_type(file.filename or "")[0]
    if mime_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported file type '{mime_type}'. Allowed: JPEG, PNG, GIF, BMP, WEBP.",
        )

    image_bytes = await file.read()

    if len(image_bytes) > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum size of {settings.max_file_size_mb} MB.",
        )

    if len(image_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        return azure_vision.analyze(image_bytes)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Azure Vision API error: {exc}",
        ) from exc
