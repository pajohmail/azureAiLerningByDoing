import requests
from backend.config import settings
from backend.models.schemas import (
    AnalysisResponse,
    ImageCaption,
    ImageTag,
    DetectedObject,
    BoundingBox,
    ContentFlags,
)

ANALYZE_PARAMS = "Tags,Description,Objects,Color,Adult"
HEADERS = {
    "Ocp-Apim-Subscription-Key": settings.azure_cv_key,
    "Content-Type": "application/octet-stream",
}


def _analyze_image(image_bytes: bytes) -> dict:
    url = f"{settings.azure_cv_endpoint}vision/v3.2/analyze?visualFeatures={ANALYZE_PARAMS}"
    response = requests.post(url, headers=HEADERS, data=image_bytes, timeout=30)
    response.raise_for_status()
    return response.json()


def _ocr_image(image_bytes: bytes) -> dict:
    url = f"{settings.azure_cv_endpoint}vision/v3.2/ocr"
    response = requests.post(url, headers=HEADERS, data=image_bytes, timeout=30)
    response.raise_for_status()
    return response.json()


def _extract_captions(analysis: dict) -> list[ImageCaption]:
    captions = analysis.get("description", {}).get("captions", [])
    return [ImageCaption(text=c["text"], confidence=c["confidence"]) for c in captions]


def _extract_tags(analysis: dict) -> list[ImageTag]:
    tags = analysis.get("tags", [])
    sorted_tags = sorted(tags, key=lambda t: t["confidence"], reverse=True)
    return [ImageTag(name=t["name"], confidence=t["confidence"]) for t in sorted_tags]


def _extract_objects(analysis: dict) -> list[DetectedObject]:
    objects = analysis.get("objects", [])
    return [
        DetectedObject(
            name=obj["object"],
            confidence=obj["confidence"],
            bounding_box=BoundingBox(
                x=obj["rectangle"]["x"],
                y=obj["rectangle"]["y"],
                w=obj["rectangle"]["w"],
                h=obj["rectangle"]["h"],
            ),
        )
        for obj in objects
    ]


def _extract_content_flags(analysis: dict) -> ContentFlags:
    adult = analysis.get("adult", {})
    return ContentFlags(
        is_adult=adult.get("isAdultContent", False),
        is_racy=adult.get("isRacyContent", False),
        is_gory=adult.get("isGoryContent", False),
        adult_score=adult.get("adultScore", 0.0),
        racy_score=adult.get("racyScore", 0.0),
        gore_score=adult.get("goreScore", 0.0),
    )


def _extract_ocr_text(ocr: dict) -> str | None:
    regions = ocr.get("regions", [])
    if not regions:
        return None
    lines = [
        word["text"]
        for region in regions
        for line in region.get("lines", [])
        for word in line.get("words", [])
    ]
    return " ".join(lines) if lines else None


def analyze(image_bytes: bytes) -> AnalysisResponse:
    analysis = _analyze_image(image_bytes)
    ocr = _ocr_image(image_bytes)

    metadata = analysis.get("metadata", {})

    return AnalysisResponse(
        image_width=metadata.get("width", 0),
        image_height=metadata.get("height", 0),
        captions=_extract_captions(analysis),
        tags=_extract_tags(analysis),
        objects=_extract_objects(analysis),
        ocr_text=_extract_ocr_text(ocr),
        content_flags=_extract_content_flags(analysis),
    )
