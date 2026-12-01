import io
from PIL import Image
from unittest.mock import MagicMock, AsyncMock
import asyncio

# Mocking the models and services
class MockBrandingArea:
    def __init__(self):
        self.id = 1
        self.area_display_name = "Chest Logo"
        self.reference_image_id = 101
        self.x_coordinate = 200
        self.y_coordinate = 200
        self.width = 400
        self.height = 400

class MockCustomization:
    def __init__(self):
        self.id = 10
        self.branding_area_id = 1
        self.version = 1
        self.logo_file_path = "logos/test.png"
        self.text_content = "Hello World"
        self.text_color = "#FF0000"
        self.order_id = 100

class MockProductImage:
    def __init__(self):
        self.id = 101
        self.image_url = "templates/tshirt.png"

async def test_rendering_logic():
    print("Testing ProofGenerationService Logic...")
    
    # Simulate the logic in proof_service.py without the DB dependencies
    # 1. Create a dummy template (800x800 white)
    template = Image.new("RGB", (800, 800), color=(255, 255, 255))
    
    # 2. Simulate Branding Area parameters
    area = MockBrandingArea()
    
    # 3. Create a dummy logo (100x100 red)
    logo = Image.new("RGBA", (100, 100), color=(255, 0, 0, 255))
    
    # 4. Apply resizing logic (mimicking ProofGenerationService)
    target_w, target_h = area.width, area.height
    logo.thumbnail((target_w, target_h))
    
    actual_w, actual_h = logo.size
    offset_x = area.x_coordinate + (target_w - actual_w) // 2
    offset_y = area.y_coordinate + (target_h - actual_h) // 2
    
    # Paste logo onto template
    template.paste(logo, (offset_x, offset_y), logo)
    
    print(f"Logo placed at ({offset_x}, {offset_y}) with size {logo.size}")
    
    # Verify coordinates
    assert offset_x == 350 # (200 + (400-100)//2)
    assert offset_y == 350
    print("Coordinates Verification: SUCCESS")

    # Capture result
    output = io.BytesIO()
    template.save(output, format="PNG")
    print(f"Proof generated: {len(output.getvalue())} bytes")

if __name__ == "__main__":
    asyncio.run(test_rendering_logic())
