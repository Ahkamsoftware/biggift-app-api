import requests
import json
from decimal import Decimal
from typing import Dict, Any

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

class ProductListingTester:
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
        self.api_v1 = f"{base_url}/api/v1"
        self.endpoint = f"{self.api_v1}/products/"
        
    def print_test(self, test_name: str):
        print(f"\n{Colors.BOLD}{Colors.BLUE}{'='*70}{Colors.ENDC}")
        print(f"{Colors.BOLD}{Colors.BLUE}TEST: {test_name}{Colors.ENDC}")
        print(f"{Colors.BOLD}{Colors.BLUE}{'='*70}{Colors.ENDC}")
        
    def assert_status(self, response, expected_status=200):
        if response.status_code == expected_status:
            print(f"{Colors.GREEN}✓ Status {response.status_code}{Colors.ENDC}")
            return True
        else:
            print(f"{Colors.RED}✗ Status {response.status_code} (Expected {expected_status}){Colors.ENDC}")
            print(f"Response: {response.text}")
            return False

    def test_basic_listing(self):
        self.print_test("Basic Listing")
        response = requests.get(self.endpoint, params={"page": 1, "size": 5})
        if self.assert_status(response):
            data = response.json()
            print(f"Total products: {data['total']}")
            print(f"Items returned: {len(data['items'])}")
            
            # Validate structure
            required_keys = ["page", "size", "total", "total_pages", "filters_applied", "items"]
            for key in required_keys:
                if key in data:
                    print(f"{Colors.GREEN}✓ Key '{key}' present{Colors.ENDC}")
                else:
                    print(f"{Colors.RED}✗ Key '{key}' missing{Colors.ENDC}")
            
            if data["items"]:
                item = data["items"][0]
                item_keys = ["id", "name", "slug", "pricing", "media", "category", "subcategory", "attributes", "actions"]
                for key in item_keys:
                    if key in item:
                        print(f"{Colors.GREEN}✓ Item Key '{key}' present{Colors.ENDC}")
                    else:
                        print(f"{Colors.RED}✗ Item Key '{key}' missing{Colors.ENDC}")
                
                # Check pricing structure
                if "base_price" in item["pricing"]:
                    print(f"{Colors.GREEN}✓ 'base_price' found in pricing{Colors.ENDC}")
                else:
                    print(f"{Colors.RED}✗ 'base_price' missing in pricing{Colors.ENDC}")
                
                # Check images list
                if "images" in item["media"] and isinstance(item["media"]["images"], list):
                    print(f"{Colors.GREEN}✓ 'images' list found in media{Colors.ENDC}")
                    print(f"  Count: {len(item['media']['images'])}")
                else:
                    print(f"{Colors.RED}✗ 'images' list missing in media{Colors.ENDC}")

    def test_filtering_search(self):
        self.print_test("Filtering: Search")
        search_term = "Corporate"
        response = requests.get(self.endpoint, params={"search": search_term})
        if self.assert_status(response):
            data = response.json()
            print(f"Found {data['total']} products for '{search_term}'")
            for item in data["items"]:
                if search_term.lower() in item["name"].lower():
                    print(f"{Colors.GREEN}✓ Item '{item['name']}' matches search{Colors.ENDC}")
                else:
                    print(f"{Colors.YELLOW}⚠ Item '{item['name']}' does not directly match search (search includes description?){Colors.ENDC}")

    def test_filtering_price(self):
        self.print_test("Filtering: Price Range")
        min_p, max_p = 500, 2000
        response = requests.get(self.endpoint, params={"min_price": min_p, "max_price": max_p})
        if self.assert_status(response):
            data = response.json()
            print(f"Found {data['total']} products in range {min_p}-{max_p}")
            for item in data["items"]:
                # Use offer_price for range check if available
                price = item["pricing"]["offer_price"] if item["pricing"]["offer_price"] is not None else item["pricing"]["base_price"]
                if min_p <= price <= max_p:
                    print(f"{Colors.GREEN}✓ Effective Price {price} in range{Colors.ENDC}")
                else:
                    print(f"{Colors.RED}✗ Effective Price {price} OUT of range{Colors.ENDC}")

    def test_filtering_categories(self):
        self.print_test("Filtering: Categories & Subcategories")
        # Note: Replace with real IDs if known, otherwise just testing parameter acceptance
        params = {"category_ids": [1], "subcategory_ids": [5]}
        response = requests.get(self.endpoint, params=params)
        if self.assert_status(response):
            data = response.json()
            print(f"Found {data['total']} products for category 1 and subcategory 5")
            print(f"Filters applied: {data['filters_applied']['category_ids']}, {data['filters_applied']['subcategory_ids']}")

    def test_sorting(self):
        self.print_test("Sorting: Price ASC")
        response = requests.get(self.endpoint, params={"sort": "price_asc", "size": 5})
        if self.assert_status(response):
            data = response.json()
            prices = [item["pricing"]["price"] for item in data["items"]]
            print(f"Prices: {prices}")
            if prices == sorted(prices):
                print(f"{Colors.GREEN}✓ Prices are sorted ASC{Colors.ENDC}")
            else:
                print(f"{Colors.RED}✗ Prices are NOT sorted ASC{Colors.ENDC}")

    def run_all(self):
        print(f"{Colors.BOLD}{Colors.YELLOW}Starting Public Product Listing API Tests{Colors.ENDC}")
        self.test_basic_listing()
        self.test_filtering_search()
        self.test_filtering_price()
        self.test_filtering_categories()
        self.test_sorting()

if __name__ == "__main__":
    tester = ProductListingTester()
    tester.run_all()
