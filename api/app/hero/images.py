"""Hero image uploads: checked, resized and stored as WebP (transparency kept)."""

import io
import uuid

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.media_service import MediaUploadService

MAX_BYTES = 5 * 1024 * 1024
ALLOWED = {"JPEG", "PNG", "WEBP"}
MAX_SIDE = 2400


async def upload_hero_image(file: UploadFile) -> str:
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The image is larger than 5 MB")
    try:
        image = Image.open(io.BytesIO(data))
        # the content decides the type, not the file name or the browser's header
        if image.format not in ALLOWED:
            raise HTTPException(400, "Use a JPG, PNG or WebP image")
        image = ImageOps.exif_transpose(image)
        image.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGBA")
        out = io.BytesIO()
        image.save(out, format="WEBP", quality=85)
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError):
        raise HTTPException(400, "The file is not a valid image")
    result = await MediaUploadService._get_provider().upload_raw_bytes(
        file_bytes=out.getvalue(), folder="biggift/hero", public_id=f"{uuid.uuid4().hex}.webp", resource_type="image"
    )
    return result["url"]
