import hmac
import hashlib
import os
import sys

# Add the project root to sys.path to import settings
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from app.core.config import settings
    # KEY_SECRET is a SecretStr, so we use get_secret_value()
    SECRET = settings.KEY_SECRET.get_secret_value() if settings.KEY_SECRET else None
except Exception as e:
    print(f"Error loading settings: {e}")
    SECRET = None

def generate_signature(razorpay_order_id, razorpay_payment_id, secret=None):
    """
    Generate a Razorpay HMAC-SHA256 signature for testing.
    """
    key_secret = secret or SECRET
    if not key_secret:
        print("Error: RAZORPAY_KEY_SECRET not found in environment or .env")
        return None

    msg = f"{razorpay_order_id}|{razorpay_payment_id}"
    signature = hmac.new(
        key_secret.encode(),
        msg.encode(),
        hashlib.sha256
    ).hexdigest()
    
    return signature

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python generate_razorpay_test_sig.py <order_id> <payment_id> [secret]")
        sys.exit(1)

    o_id = sys.argv[1]
    p_id = sys.argv[2]
    custom_secret = sys.argv[3] if len(sys.argv) > 3 else None

    sig = generate_signature(o_id, p_id, custom_secret)
    if sig:
        print("-" * 30)
        print(f"Razorpay Order ID:   {o_id}")
        print(f"Razorpay Payment ID: {p_id}")
        print(f"Generated Signature: {sig}")
        print("-" * 30)
        print("\nJSON Payload for confirm-payment:")
        print("{" + f'\n  "razorpay_payment_id": "{p_id}",' + f'\n  "razorpay_signature": "{sig}"' + "\n}")
