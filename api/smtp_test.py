import asyncio
from app.utils.email import send_email
import logging

logging.basicConfig(level=logging.INFO)


async def main():
    try:
        print("Sending email...")
        res = await send_email(
            "Test Subject", ["cihcpkxrqykfgaiakq@enotj.com"], "Test Body"
        )
        print(f"Result: {res}")
    except Exception as e:
        print(f"Exception: {e}")


if __name__ == "__main__":
    asyncio.run(main())
