import pyotp
import qrcode
import io
import base64
import secrets
import json
from typing import List, Tuple
from app.core.security import get_password_hash, verify_password


class TOTPService:
    @staticmethod
    def generate_secret() -> str:
        """Generate a new random TOTP secret."""
        return pyotp.random_base32()

    @staticmethod
    def get_provisioning_uri(
        email: str, secret: str, issuer_name: str = "BigWish Platform"
    ) -> str:
        """Get the provisioning URI for QR code generation."""
        return pyotp.totp.TOTP(secret).provisioning_uri(
            name=email, issuer_name=issuer_name
        )

    @staticmethod
    def generate_qr_code_base64(uri: str) -> str:
        """Generate a QR code image as a base64 string."""
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(uri)
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white")

        buffered = io.BytesIO()
        img.save(buffered, "PNG")
        return base64.b64encode(buffered.getvalue()).decode()

    @staticmethod
    def verify_token(secret: str, token: str) -> bool:
        """Verify a TOTP token."""
        totp = pyotp.totp.TOTP(secret)
        return totp.verify(token)

    @staticmethod
    def generate_backup_codes(count: int = 8) -> Tuple[List[str], str]:
        """
        Generate plain backup codes and their hashed JSON representation.
        Returns (plain_codes, hashed_json).
        """
        plain_codes = [secrets.token_hex(4).upper() for _ in range(count)]
        hashed_codes = [get_password_hash(code) for code in plain_codes]
        return plain_codes, json.dumps(hashed_codes)

    @staticmethod
    def verify_and_consume_backup_code(
        user_backup_codes_json: str, code: str
    ) -> Tuple[bool, str | None]:
        """
        Verify a backup code and return (is_valid, updated_json).
        If valid, the code is removed from the list.
        """
        if not user_backup_codes_json:
            return False, None

        hashed_codes = json.loads(user_backup_codes_json)
        for i, hashed_code in enumerate(hashed_codes):
            if verify_password(code, hashed_code):
                hashed_codes.pop(i)
                return True, json.dumps(hashed_codes)

        return False, user_backup_codes_json
