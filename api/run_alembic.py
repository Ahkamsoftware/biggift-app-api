import subprocess
import sys

print("Running alembic...")
result = subprocess.run(
    ["docker-compose", "exec", "-T", "app", "alembic"] + sys.argv[1:],
    capture_output=True,
    text=True,
    encoding="utf-8"
)

print(result.stdout)
print(result.stderr)
with open("alembic_error.log", "w", encoding="utf-8") as f:
    f.write(result.stdout + "\n---\n" + result.stderr)

print(f"Done. Return code: {result.returncode}")
