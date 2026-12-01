import hmac
import hashlib
import json
import requests
import time

# Simulation of Razorpay Webhook Call
WEBHOOK_URL = "http://localhost:8000/api/v1/payments/webhook"
WEBHOOK_SECRET = "test_secret"  # This should match RAZORPAY_WEBHOOK_SECRET in .env

def generate_signature(payload, secret):
    return hmac.new(
        secret.encode(),
        payload.encode(),
        hashlib.sha256
    ).hexdigest()

def simulate_webhook():
    payload = {
        "event": "payment.captured",
        "payload": {
            "payment": {
                "entity": {
                    "id": "pay_test_12345",
                    "order_id": "order_test_98765",
                    "amount": 10000,
                    "currency": "INR",
                    "status": "captured"
                }
            }
        }
    }
    
    body = json.dumps(payload)
    signature = generate_signature(body, WEBHOOK_SECRET)
    
    headers = {
        "X-Razorpay-Signature": signature,
        "Content-Type": "application/json"
    }
    
    print(f"Sending Webhook to {WEBHOOK_URL}...")
    try:
        response = requests.post(WEBHOOK_URL, data=body, headers=headers)
        print(f"Response Status: {response.status_code}")
        print(f"Response Body: {response.json()}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    # Note: This requires the server to be running and RAZORPAY_WEBHOOK_SECRET=test_secret
    simulate_webhook()
