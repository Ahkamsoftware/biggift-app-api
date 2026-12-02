# biggift-app-api
app with api biggift
# 1. Start Postgres & Redis
cd api && docker compose up -d db redis

# 2. Start Backend API (port 8000)
cd api && .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# 3. Start Frontend App (port 8080)
cd app && npm run dev