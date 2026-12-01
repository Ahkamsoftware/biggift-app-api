from app.core.config import settings
import os

print(f"ENV RAZORPAY_KEY_ID: {os.getenv('RAZORPAY_KEY_ID')}")
print(f"Settings KEY_ID: {settings.KEY_ID}")
print(f"Settings KEY_SECRET configured: {bool(settings.KEY_SECRET)}")
print(f"Settings WEBHOOK_SECRET configured: {bool(settings.WEBHOOK_SECRET)}")
