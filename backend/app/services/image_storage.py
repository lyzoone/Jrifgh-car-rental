"""Private S3 image storage helpers.

Objects remain private. API responses expose short-lived presigned GET URLs,
while database records retain stable S3 object keys.
"""
from __future__ import annotations

from functools import lru_cache

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from app.core.config import get_settings


S3_MARKER = "s3://"
MAX_IMAGE_BYTES = 8 * 1024 * 1024
ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


class ImageStorageError(RuntimeError):
    """Raised when private image storage is unavailable or an S3 operation fails."""


@lru_cache
def _s3_client():
    settings = get_settings()
    return boto3.client(
        "s3",
        region_name=settings.s3_region,
        config=Config(signature_version="s3v4"),
    )


def configured_bucket() -> str:
    bucket = get_settings().s3_bucket_name
    if not bucket:
        raise ImageStorageError("S3 image storage is not configured.")
    return bucket


def make_s3_reference(key: str) -> str:
    return f"{S3_MARKER}{key}"


def is_s3_reference(value: str | None) -> bool:
    return bool(value and value.startswith(S3_MARKER))


def key_from_reference(value: str) -> str | None:
    if not is_s3_reference(value):
        return None
    key = value[len(S3_MARKER):]
    if not (key.startswith("vehicles/") or key.startswith("hero/")):
        return None
    if ".." in key.split("/") or key.startswith("/"):
        return None
    return key


def upload_image(key: str, content: bytes, content_type: str) -> None:
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise ImageStorageError("Only JPEG, PNG, and WebP images are supported.")
    if not content or len(content) > MAX_IMAGE_BYTES:
        raise ImageStorageError("Images must be between 1 byte and 8 MB.")
    if not (key.startswith("vehicles/") or key.startswith("hero/")) or ".." in key.split("/"):
        raise ImageStorageError("The image storage path is not allowed.")
    try:
        _s3_client().put_object(
            Bucket=configured_bucket(),
            Key=key,
            Body=content,
            ContentType=content_type,
            ServerSideEncryption="AES256",
        )
    except (BotoCoreError, ClientError) as exc:
        raise ImageStorageError("The image could not be uploaded to private storage.") from exc


def presigned_upload_url(key: str, content_type: str, expires_in: int = 300) -> str:
    """Create a short-lived private S3 PUT URL for a validated vehicle image key."""
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise ImageStorageError("Only JPEG, PNG, and WebP images are supported.")
    if not key.startswith("vehicles/") or ".." in key.split("/"):
        raise ImageStorageError("The image storage path is not allowed.")
    try:
        return _s3_client().generate_presigned_url(
            "put_object",
            Params={
                "Bucket": configured_bucket(),
                "Key": key,
                "ContentType": content_type,
                "ServerSideEncryption": "AES256",
            },
            ExpiresIn=expires_in,
        )
    except (BotoCoreError, ClientError) as exc:
        raise ImageStorageError("The upload URL could not be generated.") from exc


def read_uploaded_image(key: str) -> tuple[bytes, str]:
    """Read back a pending upload so the API can verify size and file signature."""
    if not key.startswith("vehicles/") or ".." in key.split("/"):
        raise ImageStorageError("The image storage path is not allowed.")
    try:
        response = _s3_client().get_object(Bucket=configured_bucket(), Key=key)
        content = response["Body"].read(MAX_IMAGE_BYTES + 1)
        return content, response.get("ContentType", "")
    except (BotoCoreError, ClientError, KeyError) as exc:
        raise ImageStorageError("The uploaded image could not be verified in private storage.") from exc


def presigned_image_url(reference: str, expires_in: int = 3600) -> str:
    key = key_from_reference(reference)
    if key is None:
        return reference
    try:
        return _s3_client().generate_presigned_url(
            "get_object",
            Params={"Bucket": configured_bucket(), "Key": key},
            ExpiresIn=expires_in,
        )
    except (BotoCoreError, ClientError) as exc:
        raise ImageStorageError("The image URL could not be generated.") from exc


def delete_image(reference: str) -> bool:
    key = key_from_reference(reference)
    if key is None:
        return False
    try:
        _s3_client().delete_object(Bucket=configured_bucket(), Key=key)
    except (BotoCoreError, ClientError) as exc:
        raise ImageStorageError("The stored image could not be deleted.") from exc
    return True
