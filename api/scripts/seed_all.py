"""
Master seed script to populate the database with all necessary data.

This script runs all seed operations in the correct order:
1. RBAC (Roles and Permissions)
2. Users and Profiles
3. Products
4. Settings

Run with: python scripts/seed_all.py
"""

import asyncio
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings


async def run_rbac_seed():
    """Run RBAC seed script"""
    print("\n" + "=" * 60)
    print("STEP 1: Seeding RBAC (Roles & Permissions)")
    print("=" * 60)
    
    from seed_rbac import seed_permissions, seed_roles
    from app.core.db import AsyncSessionLocal
    
    async with AsyncSessionLocal() as session:
        try:
            permission_map = await seed_permissions(session)
            await seed_roles(session, permission_map)
            print("✓ RBAC seed completed successfully!")
        except Exception as e:
            print(f"✗ RBAC seed failed: {e}")
            await session.rollback()
            raise


async def run_profiles_seed():
    """Run profiles seed script"""
    print("\n" + "=" * 60)
    print("STEP 2: Seeding Users & Profiles")
    print("=" * 60)
    
    from seed_profiles import create_sample_users_and_profiles
    from app.core.db import AsyncSessionLocal
    
    async with AsyncSessionLocal() as db:
        try:
            await create_sample_users_and_profiles(db)
            print("✓ Users & Profiles seed completed successfully!")
        except Exception as e:
            print(f"✗ Users & Profiles seed failed: {e}")
            await db.rollback()
            raise


async def run_products_seed():
    """Run products seed script"""
    print("\n" + "=" * 60)
    print("STEP 3: Seeding Products")
    print("=" * 60)
    
    try:
        from seed_products import seed_products
        await seed_products()
        print("✓ Products seed completed successfully!")
    except ImportError:
        print("⚠ Products seed script not configured or missing")
    except Exception as e:
        print(f"✗ Products seed failed: {e}")


async def run_settings_seed():
    """Run settings seed script"""
    print("\n" + "=" * 60)
    print("STEP 4: Seeding System Settings")
    print("=" * 60)
    
    try:
        from seed_settings import seed_settings
        await seed_settings()
        print("✓ Settings seed completed successfully!")
    except ImportError:
        print("⚠ Settings seed script not configured or missing")
    except Exception as e:
        print(f"✗ Settings seed failed: {e}")


async def run_cms_rbac_seed():
    """Run CMS RBAC seed script"""
    print("\n" + "=" * 60)
    print("STEP 1.1: Seeding CMS RBAC")
    print("=" * 60)
    
    from seed_cms_rbac import main as seed_cms_rbac_main
    try:
        await seed_cms_rbac_main()
        print("✓ CMS RBAC seed completed successfully!")
    except Exception as e:
        print(f"✗ CMS RBAC seed failed: {e}")
        raise


async def run_theme_rbac_seed():
    """Run Theme RBAC seed script"""
    print("\n" + "=" * 60)
    print("STEP 1.2: Seeding Theme RBAC")
    print("=" * 60)
    
    from seed_theme_rbac import main as seed_theme_rbac_main
    try:
        await seed_theme_rbac_main()
        print("✓ Theme RBAC seed completed successfully!")
    except Exception as e:
        print(f"✗ Theme RBAC seed failed: {e}")
        raise


async def run_customization_rbac_seed():
    """Run Customization RBAC seed script"""
    print("\n" + "=" * 60)
    print("STEP 1.3: Seeding Customization RBAC")
    print("=" * 60)
    
    from seed_customization_rbac import main as seed_customization_rbac_main
    try:
        await seed_customization_rbac_main()
        print("✓ Customization RBAC seed completed successfully!")
    except Exception as e:
        print(f"✗ Customization RBAC seed failed: {e}")
        raise


async def run_themes_content_seed():
    """Run Theme content seed script"""
    print("\n" + "=" * 60)
    print("STEP 5: Seeding Themes (Catalog Entries)")
    print("=" * 60)
    
    from seed_themes import main as seed_themes_main
    try:
        await seed_themes_main()
        print("✓ Themes content seed completed successfully!")
    except Exception as e:
        print(f"✗ Themes content seed failed: {e}")
        raise


async def run_cms_content_seed():
    """Run CMS content seed script"""
    print("\n" + "=" * 60)
    print("STEP 6: Seeding CMS Content (Pages/Blogs)")
    print("=" * 60)
    
    from seed_cms_content import main as seed_cms_content_main
    try:
        await seed_cms_content_main()
        print("✓ CMS content seed completed successfully!")
    except Exception as e:
        print(f"✗ CMS content seed failed: {e}")
        raise


async def run_banners_seed():
    """Run banners seed script"""
    print("\n" + "=" * 60)
    print("STEP 7: Seeding Banners")
    print("=" * 60)
    
    from seed_banners import main as seed_banners_main
    try:
        await seed_banners_main()
        print("✓ Banners seed completed successfully!")
    except Exception as e:
        print(f"✗ Banners seed failed: {e}")
        raise


async def run_wallets_seed():
    """Run wallets seed script"""
    print("\n" + "=" * 60)
    print("STEP 3: Seeding Test Wallets")
    print("=" * 60)
    
    from seed_test_wallets import main as seed_wallets_main
    try:
        await seed_wallets_main()
        print("✓ Wallets seed completed successfully!")
    except Exception as e:
        print(f"✗ Wallets seed failed: {e}")
        raise


async def main():
    """Main seed orchestrator"""
    print("\n" + "=" * 80)
    print(" " * 20 + "🌱 BIGGIFT DATABASE SEED SCRIPT 🌱")
    print("=" * 80)
    print("\nThis script will populate your database with initial data.")
    print("Make sure your database is running and migrations are up to date.")
    print()
    
    try:
        # Run seeds in order
        # Phase 1: RBAC
        await run_rbac_seed()
        await run_cms_rbac_seed()
        await run_theme_rbac_seed()
        await run_customization_rbac_seed()
        
        # Phase 2: Users & Financials
        await run_profiles_seed()
        await run_wallets_seed()
        
        # Phase 3: Catalog, CMS & Banners
        await run_products_seed()
        await run_themes_content_seed()
        await run_cms_content_seed()
        await run_banners_seed()
        await run_settings_seed()
        
        # Success summary
        print("\n" + "=" * 80)
        print(" " * 25 + "✅ ALL SEEDS COMPLETED ✅")
        print("=" * 80)
        print("\n📝 Default User Credentials:")
        print("-" * 80)
        print("  SUPER_ADMIN:      superadmin@biggift.com   / admin123")
        print("  ADMIN:            admin@biggift.com         / admin123")
        print("  VENDOR_ADMIN:     vendor@acmegifts.com      / vendor123")
        print("  VENDOR_EMPLOYEE:  john.doe@acmegifts.com    / employee123")
        print("  NORMAL_USER:      customer@example.com      / user123")
        print("-" * 80)
        print("\n🎯 Your database is now ready for development and testing!")
        print("=" * 80 + "\n")
        
    except Exception as e:
        print("\n" + "=" * 80)
        print(" " * 30 + "❌ SEED FAILED ❌")
        print("=" * 80)
        print(f"\nError: {str(e)}")
        print("\nPlease fix the error and try again.")
        print("=" * 80 + "\n")
        sys.exit(1)


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    
    asyncio.run(main())
