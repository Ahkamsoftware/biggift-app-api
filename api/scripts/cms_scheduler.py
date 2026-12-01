"""
CMS Scheduler CLI
Command-line interface for running CMS scheduled jobs
"""

import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core.db import SessionLocal
from app.cms.scheduler import CMSScheduler


def run_auto_publish():
    """Run auto-publish job"""
    print("=" * 60)
    print("Running Auto-Publish Job")
    print("=" * 60)

    db = SessionLocal()
    try:
        published_ids = CMSScheduler.auto_publish_scheduled_content(db)
        print(f"\n✓ Published {len(published_ids)} content items")
        if published_ids:
            print(f"  Content IDs: {published_ids}")
    except Exception as e:
        print(f"\n✗ Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


def run_auto_unpublish():
    """Run auto-unpublish job"""
    print("=" * 60)
    print("Running Auto-Unpublish Job")
    print("=" * 60)

    db = SessionLocal()
    try:
        unpublished_ids = CMSScheduler.auto_unpublish_expired_content(db)
        print(f"\n✓ Unpublished {len(unpublished_ids)} content items")
        if unpublished_ids:
            print(f"  Content IDs: {unpublished_ids}")
    except Exception as e:
        print(f"\n✗ Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


def run_media_cleanup():
    """Run media cleanup job"""
    print("=" * 60)
    print("Running Media Cleanup Job")
    print("=" * 60)

    db = SessionLocal()
    try:
        deprecated_ids = CMSScheduler.cleanup_unused_media(db, days_unused=90)
        print(f"\n✓ Deprecated {len(deprecated_ids)} unused media items")
        if deprecated_ids:
            print(f"  Media IDs: {deprecated_ids}")
    except Exception as e:
        print(f"\n✗ Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


def run_lead_cleanup():
    """Run lead retention cleanup job"""
    print("=" * 60)
    print("Running Lead Retention Cleanup Job")
    print("=" * 60)

    db = SessionLocal()
    try:
        deleted_ids = CMSScheduler.cleanup_old_leads(db, retention_days=730)
        print(f"\n✓ Cleaned up {len(deleted_ids)} old leads")
        if deleted_ids:
            print(f"  Lead IDs: {deleted_ids}")
    except Exception as e:
        print(f"\n✗ Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


def show_stats():
    """Show scheduler statistics"""
    print("=" * 60)
    print("CMS Scheduler Statistics")
    print("=" * 60)

    db = SessionLocal()
    try:
        stats = CMSScheduler.get_scheduler_stats(db)
        print("\nScheduled Content:")
        print(f"  Pending publish: {stats['scheduled_publish_count']}")
        print(f"  Pending unpublish: {stats['scheduled_unpublish_count']}")
        print(f"  Overdue publish: {stats['overdue_publish_count']}")
        print(f"  Overdue unpublish: {stats['overdue_unpublish_count']}")
        print("\nCleanup Candidates:")
        print(f"  Unused media (>90 days): {stats['unused_media_count']}")
        print(f"  Old leads (>2 years): {stats['old_leads_count']}")
    except Exception as e:
        print(f"\n✗ Error: {e}")
        raise
    finally:
        db.close()


def main():
    """Main CLI entry point"""
    if len(sys.argv) < 2:
        print("Usage: python scripts/cms_scheduler.py [command]")
        print("\nCommands:")
        print("  auto-publish    - Publish scheduled content")
        print("  auto-unpublish  - Unpublish expired content")
        print("  media-cleanup   - Deprecate unused media")
        print("  lead-cleanup    - Clean up old leads (GDPR)")
        print("  stats           - Show scheduler statistics")
        print("  all             - Run all jobs")
        sys.exit(1)

    command = sys.argv[1]

    if command == "auto-publish":
        run_auto_publish()
    elif command == "auto-unpublish":
        run_auto_unpublish()
    elif command == "media-cleanup":
        run_media_cleanup()
    elif command == "lead-cleanup":
        run_lead_cleanup()
    elif command == "stats":
        show_stats()
    elif command == "all":
        run_auto_publish()
        print()
        run_auto_unpublish()
        print()
        run_media_cleanup()
        print()
        run_lead_cleanup()
    else:
        print(f"Unknown command: {command}")
        sys.exit(1)


if __name__ == "__main__":
    main()
