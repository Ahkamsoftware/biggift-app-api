import httpx

r = httpx.post(
    "http://127.0.0.1:8000/api/v1/auth/forgot-password",
    json={"email": "cihcpkxrqykfgaiakq@enotj.com"},
)
print(f"Status: {r.status_code}")
print(f"Body: {r.text}")
