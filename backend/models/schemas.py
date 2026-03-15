from pydantic import BaseModel


class ImageCaption(BaseModel):
    text: str
    confidence: float


class ImageTag(BaseModel):
    name: str
    confidence: float


class BoundingBox(BaseModel):
    x: int
    y: int
    w: int
    h: int


class DetectedObject(BaseModel):
    name: str
    confidence: float
    bounding_box: BoundingBox


class ContentFlags(BaseModel):
    is_adult: bool
    is_racy: bool
    is_gory: bool
    adult_score: float
    racy_score: float
    gore_score: float


class AnalysisResponse(BaseModel):
    image_width: int
    image_height: int
    captions: list[ImageCaption]
    tags: list[ImageTag]
    objects: list[DetectedObject]
    ocr_text: str | None
    content_flags: ContentFlags
