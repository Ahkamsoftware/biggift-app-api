"""
S3 Lifecycle Configuration Script

Sets up bucket lifecycle rules for document retention:
1.  Expire unreferenced uploads after 24 hours.
2.  Transition old proofs to Glacier after 90 days.
3.  Delete old audit logs/proofs after 7 years (Legal requirement).

Run with: python scripts/setup_s3_lifecycle.py
"""

import boto3
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core.config import settings


def setup_lifecycle():
    if not settings.AWS_ACCESS_KEY_ID:
        print("AWS credentials not found. Skipping S3 lifecycle setup.")
        return

    s3 = boto3.client(
        "s3",
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.AWS_REGION,
        endpoint_url=settings.AWS_S3_ENDPOINT_URL,
    )

    bucket_name = settings.AWS_S3_BUCKET
    print(f"Configuring lifecycle for bucket: {bucket_name}")

    try:
        s3.put_bucket_lifecycle_configuration(
            Bucket=bucket_name,
            LifecycleConfiguration={
                "Rules": [
                    {
                        "ID": "DeleteTempUploads",
                        "Filter": {"Prefix": "uploads/temp/"},
                        "Status": "Enabled",
                        "Expiration": {"Days": 1},
                    },
                    {
                        "ID": "ArchiveProofs",
                        "Filter": {"Prefix": "proofs/"},
                        "Status": "Enabled",
                        "Transitions": [
                            {"Days": 90, "StorageClass": "GLACIER"},
                        ],
                        "Expiration": {"Days": 2555},  # 7 years
                    },
                ]
            },
        )
        print("✓ Lifecycle Configuration Applied Successfully")
    except Exception as e:
        print(f"✗ Failed to configure lifecycle: {e}")


if __name__ == "__main__":
    setup_lifecycle()
