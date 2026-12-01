"""
S3 Bucket Setup Script

Creates the configured S3 bucket and applies necessary policies:
1. Creates bucket with correct LocationConstraint.
2. Removes Public Access Block.
3. Attaches public read bucket policy.
4. Applies CORS configuration.

Run with: python scripts/setup_s3_bucket.py
"""

import boto3
import json
import sys
from pathlib import Path
from botocore.exceptions import ClientError

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core.config import settings

def setup_bucket():
    if not settings.AWS_ACCESS_KEY_ID:
        print("AWS credentials not found. Skipping S3 bucket setup.")
        return

    # Use default region if AWS_REGION is missing in some environments
    region = settings.AWS_REGION or 'ap-south-1'
    bucket_name = settings.AWS_S3_BUCKET

    s3 = boto3.client(
        "s3",
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=region,
        endpoint_url=settings.AWS_S3_ENDPOINT_URL,
    )

    print(f"Setting up bucket: {bucket_name} in region: {region}")

    # 1. Create Bucket
    try:
        if region == 'us-east-1':
            s3.create_bucket(Bucket=bucket_name)
        else:
            s3.create_bucket(
                Bucket=bucket_name,
                CreateBucketConfiguration={'LocationConstraint': region}
            )
        print("✓ Bucket created successfully (or already exists).")
    except ClientError as e:
        if e.response['Error']['Code'] == 'BucketAlreadyOwnedByYou':
            print("✓ Bucket already exists and is owned by you.")
        elif e.response['Error']['Code'] == 'BucketAlreadyExists':
            print(f"✗ Bucket name '{bucket_name}' is already taken globally. Please change the bucket name.")
            return
        else:
            print(f"✗ Failed to create bucket: {e}")
            return

    # 2. Delete Public Access Block (Allows public bucket policies)
    try:
        s3.delete_public_access_block(Bucket=bucket_name)
        print("✓ Public Access Block removed.")
    except ClientError as e:
        print(f"✗ Failed to remove Public Access Block: {e}")

    # 3. Attach Public Read Policy
    bucket_policy = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Sid": "PublicReadGetObject",
                "Effect": "Allow",
                "Principal": "*",
                "Action": "s3:GetObject",
                "Resource": f"arn:aws:s3:::{bucket_name}/*"
            }
        ]
    }
    try:
        s3.put_bucket_policy(
            Bucket=bucket_name,
            Policy=json.dumps(bucket_policy)
        )
        print("✓ Public read bucket policy attached.")
    except ClientError as e:
        print(f"✗ Failed to attach bucket policy: {e}")

    # 4. Configure CORS
    cors_configuration = {
        'CORSRules': [{
            'AllowedHeaders': ['*'],
            'AllowedMethods': ['GET', 'HEAD', 'PUT', 'POST', 'DELETE'],
            'AllowedOrigins': ['*'],
            'ExposeHeaders': ['ETag']
        }]
    }
    try:
        s3.put_bucket_cors(
            Bucket=bucket_name,
            CORSConfiguration=cors_configuration
        )
        print("✓ CORS configuration applied.")
    except ClientError as e:
        print(f"✗ Failed to configure CORS: {e}")

    print("\nBucket setup completed!")

if __name__ == "__main__":
    setup_bucket()
