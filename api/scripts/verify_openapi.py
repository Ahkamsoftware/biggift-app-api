import os
import sys
import json

# Add project root to sys.path
sys.path.append(os.getcwd())


def verify_openapi():
    print("Attempting to generate OpenAPI schema...")
    try:
        from app.main import app

        schema = app.openapi()
        print("✅ OpenAPI schema generated successfully!")
        # Optional: save it to a file
        with open("openapi_output.json", "w") as f:
            json.dump(schema, f, indent=2)
            print("Schema saved to openapi_output.json")
    except Exception as e:
        print(f"❌ Error generating OpenAPI schema: {e}")
        import traceback

        traceback.print_exc()


if __name__ == "__main__":
    verify_openapi()
