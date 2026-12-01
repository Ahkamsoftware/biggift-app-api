import asyncio
import sys
import os

# Add the project root to sys.path to allow importing 'app'
sys.path.insert(0, os.getcwd())

from app.core.email import email_service, EmailRequest

async def test_email():
    """
    Tests the unified email service.
    """
    print("📧 Testing Unified Email Service...")
    
    # Use the email from .env as recipient for testing
    from app.core.config import settings
    # Actually, let's use the one configured in .env for MAIL_USERNAME as a safe bet
    recipient = os.getenv("MAIL_USERNAME", "shajithaliofficial476@gmail.com")
    
    print(f"📬 Sending test email to: {recipient}")
    
    try:
        # 1. Test Single Email
        email_req = EmailRequest(
            to=recipient,
            subject="Unified Email Test - BigGift",
            html_body="""
            <h1>Email System Working!</h1>
            <p>This is a test from the newly unified email service.</p>
            <p>If you see this, the module conflict and service API are fixed.</p>
            """,
            tags={"type": "test"}
        )
        
        print("⏳ Sending...")
        response = await email_service.send_email(email_req)
        
        print(f"📊 Response Status: {response.status}")
        if response.status == "sent":
            print("✅ Email sent successfully!")
        else:
            print(f"⚠️ Email Status: {response.status}")
            if response.error_message:
                print(f"❌ Error: {response.error_message}")

        # 2. Test OTP Email (the one we migrated)
        print("\n⏳ Testing OTP Email...")
        otp_response = await email_service.send_otp_email(recipient, "123456")
        print(f"📊 OTP Status: {otp_response.status}")
        
        if otp_response.status == "sent":
            print("✅ OTP Email sent successfully!")
        
    except Exception as e:
        print("\n❌ EMAIL TEST FAILED!")
        print(f"Type: {type(e).__name__}")
        print(f"Message: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(test_email())
