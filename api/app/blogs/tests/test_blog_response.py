from datetime import datetime
from app.blogs.schemas import BlogResponseFull
from app.blogs.enums import BlogStatus, BlogTargetPage
import json

class MockBlog:
    def __init__(self):
        self.id = 2
        self.title = "Top 10 Summer Fashion Trends 2026 (Updated)"
        self.slug = "top-10-summer-fashion-trends-2026-updated"
        self.step = 3
        self.status = BlogStatus.PUBLISHED
        self.created_at = datetime.now()
        self.updated_at = datetime.now()
        self.description = "This is a test description"
        self.content_blocks = [
            {"type": "heading", "value": "Welcome", "order": 1},
            {"type": "paragraph", "value": "Check out these trends", "order": 2}
        ]
        self.redirect_url = "https://example.com/shop"
        self.desktop_image_url = "https://example.com/desktop.jpg"
        self.mobile_image_url = "https://example.com/mobile.jpg"
        self.thumbnail_url = "https://example.com/thumb.jpg"
        self.target_page = BlogTargetPage.HOME_PAGE
        self.meta_description = "Summer fashion trends blog"
        self.is_active = True
        self.always_active = False
        self.start_date = datetime.now()
        self.end_date = None

def test_blog_response():
    mock_blog = MockBlog()
    
    # Validate using Pydantic model with from_attributes=True
    response = BlogResponseFull.model_validate(mock_blog)
    
    # Convert to dict to check the structure
    response_dict = response.model_dump()
    
    # Assertions
    print("Testing BlogResponseFull mapping...")
    
    # Check id, title, slug are present
    assert response_dict["id"] == mock_blog.id
    assert response_dict["title"] == mock_blog.title
    
    # Check nested content
    content = response_dict["content"]
    assert content["description"] == mock_blog.description
    assert len(content["blocks"]) == 2
    assert content["cta_url"] == mock_blog.redirect_url
    print("✓ Content block correctly mapped")
    
    # Check nested media
    media = response_dict["media"]
    assert media["desktop_banner"] == mock_blog.desktop_image_url
    assert media["mobile_banner"] == mock_blog.mobile_image_url
    assert media["thumbnail"] == mock_blog.thumbnail_url
    print("✓ Media block correctly mapped")
    
    # Check target
    assert response_dict["target"]["page"] == mock_blog.target_page
    print("✓ Target block correctly mapped")
    
    # Check SEO
    assert response_dict["seo"]["meta_description"] == mock_blog.meta_description
    print("✓ SEO block correctly mapped")
    
    # Check Schedule
    schedule = response_dict["schedule"]
    assert schedule["is_active"] == mock_blog.is_active
    assert schedule["always_active"] == mock_blog.always_active
    print("✓ Schedule block correctly mapped")
    
    # Check that shadow fields are EXCLUDED from the final dict
    shadow_fields = ["description", "content_blocks", "redirect_url", "desktop_image_url"]
    for field in shadow_fields:
        assert field not in response_dict
    print("✓ Shadow fields correctly excluded from final output")

    print("\nSUCCESS: All blog data is correctly mapped and structures are verified.")

if __name__ == "__main__":
    try:
        test_blog_response()
    except Exception as e:
        print(f"FAILED: {str(e)}")
        import traceback
        traceback.print_exc()
