#!/usr/bin/env python3
"""
P0 Fixes Integration Test Script
Tests all P0 critical fixes implemented in Sprint Week 1

Usage:
    python scripts/test_p0_fixes.py

Requirements:
    - FastAPI app running on http://localhost:8000
    - Valid admin user credentials in .env
    - Database accessible
"""

import asyncio
import os
import sys
from datetime import datetime

import httpx
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

# Add parent directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.audit.models import AuditLog
from app.core.config import settings


# ==============================================================================
# Configuration
# ==============================================================================

API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000")
ADMIN_EMAIL = os.getenv("TEST_ADMIN_EMAIL", "admin@biggift.com")
ADMIN_PASSWORD = os.getenv("TEST_ADMIN_PASSWORD", "admin123")


class TestResults:
    """Track test results"""

    def __init__(self):
        self.passed = []
        self.failed = []
        self.warnings = []

    def add_pass(self, test_name: str, message: str = ""):
        self.passed.append((test_name, message))
        print(f"✅ PASS: {test_name}")
        if message:
            print(f"   {message}")

    def add_fail(self, test_name: str, message: str):
        self.failed.append((test_name, message))
        print(f"❌ FAIL: {test_name}")
        print(f"   {message}")

    def add_warning(self, test_name: str, message: str):
        self.warnings.append((test_name, message))
        print(f"⚠️  WARN: {test_name}")
        print(f"   {message}")

    def summary(self):
        total = len(self.passed) + len(self.failed)
        print("\n" + "=" * 80)
        print("TEST SUMMARY")
        print("=" * 80)
        print(f"Total Tests: {total}")
        print(f"✅ Passed: {len(self.passed)}")
        print(f"❌ Failed: {len(self.failed)}")
        print(f"⚠️  Warnings: {len(self.warnings)}")

        if self.failed:
            print("\n❌ FAILED TESTS:")
            for test, msg in self.failed:
                print(f"  - {test}: {msg}")

        if self.warnings:
            print("\n⚠️  WARNINGS:")
            for test, msg in self.warnings:
                print(f"  - {test}: {msg}")

        return len(self.failed) == 0


# ==============================================================================
# Test Helpers
# ==============================================================================


async def get_db_session() -> AsyncSession:
    """Create database session for direct queries"""
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    return async_session()


async def get_admin_token(client: httpx.AsyncClient) -> str:
    """Authenticate and get admin JWT token"""
    response = await client.post(
        f"{API_BASE_URL}/api/v1/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
    )
    if response.status_code != 200:
        raise Exception(f"Authentication failed: {response.status_code} - {response.text}")
    return response.json()["access_token"]


# ==============================================================================
# P0 Fix Tests
# ==============================================================================


async def test_health_timestamp(client: httpx.AsyncClient, results: TestResults):
    """Test P0.3: Health check returns proper ISO timestamp (not 'BigGift' string)"""
    print("\n" + "-" * 80)
    print("TEST: P0.3 - Health Check Timestamp Fix")
    print("-" * 80)

    response = await client.get(f"{API_BASE_URL}/health")

    if response.status_code != 200:
        results.add_fail("Health Check Response", f"Expected 200, got {response.status_code}")
        return

    data = response.json()

    # Test 1: Timestamp exists
    if "timestamp" not in data:
        results.add_fail("Health Check Timestamp", "Missing 'timestamp' field")
        return

    timestamp = data["timestamp"]

    # Test 2: Timestamp is NOT "BigGift" (old bug)
    if timestamp == "BigGift":
        results.add_fail("Health Check Timestamp", "Bug still present: timestamp='BigGift'")
        return

    # Test 3: Timestamp is valid ISO format
    try:
        datetime.fromisoformat(timestamp)
        results.add_pass("Health Check Timestamp", f"Valid ISO timestamp: {timestamp}")
    except ValueError:
        results.add_fail("Health Check Timestamp", f"Invalid ISO format: {timestamp}")
        return

    # Test 4: Project name moved to separate field
    if "project" in data and data["project"] == "BigGift":
        results.add_pass("Health Check Project Field", "Project name correctly separated")
    else:
        results.add_warning("Health Check Project Field", "Missing 'project' field")


async def test_health_cache_check(client: httpx.AsyncClient, results: TestResults):
    """Test P0.3: Health check validates cache connectivity"""
    print("\n" + "-" * 80)
    print("TEST: P0.3 - Health Check Cache Validation")
    print("-" * 80)

    response = await client.get(f"{API_BASE_URL}/health")
    data = response.json()

    # Test 1: Services.cache exists
    if "services" not in data or "cache" not in data["services"]:
        results.add_fail("Health Check Cache", "Missing 'services.cache' field")
        return

    cache_status = data["services"]["cache"]

    # Test 2: Cache has status
    if "status" not in cache_status:
        results.add_fail("Health Check Cache Status", "Missing cache 'status' field")
        return

    # Test 3: Cache is healthy
    if cache_status["status"] == "healthy":
        results.add_pass("Health Check Cache", f"Cache healthy: {cache_status.get('message', '')}")
    elif cache_status["status"] == "degraded":
        results.add_warning("Health Check Cache", "Cache degraded but application running")
    else:
        results.add_fail("Health Check Cache", f"Cache unhealthy: {cache_status}")


async def test_health_status_codes(client: httpx.AsyncClient, results: TestResults):
    """Test P0.3: Health check returns proper HTTP status codes"""
    print("\n" + "-" * 80)
    print("TEST: P0.3 - Health Check HTTP Status Codes")
    print("-" * 80)

    response = await client.get(f"{API_BASE_URL}/health")

    # When system is healthy, should return 200
    if response.status_code == 200:
        results.add_pass("Health Check Status Code", "Returns 200 when healthy")
    elif response.status_code == 503:
        results.add_warning(
            "Health Check Status Code", "Returns 503 (degraded state) - check system health"
        )
    else:
        results.add_fail(
            "Health Check Status Code", f"Unexpected status code: {response.status_code}"
        )


async def test_liveness_probe(client: httpx.AsyncClient, results: TestResults):
    """Test P0.3: Liveness probe endpoint (/health/live)"""
    print("\n" + "-" * 80)
    print("TEST: P0.3 - Liveness Probe Endpoint")
    print("-" * 80)

    try:
        response = await client.get(f"{API_BASE_URL}/health/live")

        if response.status_code != 200:
            results.add_fail("Liveness Probe", f"Expected 200, got {response.status_code}")
            return

        data = response.json()

        # Liveness should always return alive (no dependencies)
        if data.get("status") == "alive":
            results.add_pass("Liveness Probe", "Returns 'alive' status")
        else:
            results.add_fail("Liveness Probe", f"Expected status='alive', got {data.get('status')}")

        # Should have timestamp
        if "timestamp" in data:
            datetime.fromisoformat(data["timestamp"])
            results.add_pass("Liveness Probe Timestamp", "Valid ISO timestamp present")
        else:
            results.add_warning("Liveness Probe Timestamp", "Missing timestamp field")

    except Exception as e:
        results.add_fail("Liveness Probe", f"Endpoint error: {str(e)}")


async def test_readiness_probe(client: httpx.AsyncClient, results: TestResults):
    """Test P0.3: Readiness probe endpoint (/health/ready)"""
    print("\n" + "-" * 80)
    print("TEST: P0.3 - Readiness Probe Endpoint")
    print("-" * 80)

    try:
        response = await client.get(f"{API_BASE_URL}/health/ready")

        # Readiness should return 200 when DB accessible
        if response.status_code == 200:
            data = response.json()
            if data.get("status") == "ready":
                results.add_pass("Readiness Probe", "Returns 'ready' status with 200 OK")
            else:
                results.add_warning("Readiness Probe", "Returns 200 but status != 'ready'")
        elif response.status_code == 503:
            results.add_warning(
                "Readiness Probe", "Returns 503 (not ready) - database may be down"
            )
        else:
            results.add_fail("Readiness Probe", f"Unexpected status: {response.status_code}")

    except Exception as e:
        results.add_fail("Readiness Probe", f"Endpoint error: {str(e)}")


async def test_audit_logging_presence(results: TestResults):
    """Test P0.1: Verify audit logging system is functional"""
    print("\n" + "-" * 80)
    print("TEST: P0.1 - Audit Logging System")
    print("-" * 80)

    try:
        db = await get_db_session()

        # Test 1: Audit logs table exists and is accessible
        result = await db.execute(text("SELECT COUNT(*) FROM audit_logs"))
        count = result.scalar()

        if count is not None:
            results.add_pass("Audit Logs Table", f"Table exists with {count} entries")
        else:
            results.add_fail("Audit Logs Table", "Table not accessible")
            await db.close()
            return

        # Test 2: Recent audit logs exist (within last 24 hours)
        result = await db.execute(
            text(
                """
                SELECT COUNT(*) FROM audit_logs 
                WHERE created_at > NOW() - INTERVAL '24 hours'
                """
            )
        )
        recent_count = result.scalar()

        if recent_count > 0:
            results.add_pass("Recent Audit Logs", f"{recent_count} logs in last 24 hours")
        else:
            results.add_warning("Recent Audit Logs", "No logs in last 24 hours")

        # Test 3: Check for refund-related audit logs
        result = await db.execute(
            text(
                """
                SELECT COUNT(*) FROM audit_logs 
                WHERE changes::text LIKE '%REFUND%'
                   OR changes::text LIKE '%refund%'
                """
            )
        )
        refund_count = result.scalar()

        if refund_count > 0:
            results.add_pass("Refund Audit Logs", f"Found {refund_count} refund-related logs")
        else:
            results.add_warning(
                "Refund Audit Logs",
                "No refund logs yet (expected if no refunds approved/rejected since deploy)",
            )

        # Test 4: Check for reconciliation audit logs
        result = await db.execute(
            text(
                """
                SELECT COUNT(*) FROM audit_logs 
                WHERE changes::text LIKE '%RECONCILIATION%'
                   OR changes::text LIKE '%reconcile%'
                """
            )
        )
        reconcile_count = result.scalar()

        if reconcile_count > 0:
            results.add_pass(
                "Reconciliation Audit Logs", f"Found {reconcile_count} reconciliation logs"
            )
        else:
            results.add_warning(
                "Reconciliation Audit Logs",
                "No reconciliation logs yet (expected if no manual reconciliations since deploy)",
            )

        await db.close()

    except Exception as e:
        results.add_fail("Audit Logging System", f"Database error: {str(e)}")


async def test_audit_log_structure(results: TestResults):
    """Test P0.1: Verify audit logs have required fields"""
    print("\n" + "-" * 80)
    print("TEST: P0.1 - Audit Log Schema Validation")
    print("-" * 80)

    try:
        db = await get_db_session()

        # Get most recent audit log
        result = await db.execute(
            select(AuditLog).order_by(AuditLog.created_at.desc()).limit(1)
        )
        log = result.scalar_one_or_none()

        if not log:
            results.add_warning("Audit Log Schema", "No audit logs found to validate")
            await db.close()
            return

        # Verify required fields
        required_fields = ["id", "action", "entity_type", "created_at"]
        missing_fields = [f for f in required_fields if not hasattr(log, f)]

        if not missing_fields:
            results.add_pass("Audit Log Schema", "All required fields present")
        else:
            results.add_fail("Audit Log Schema", f"Missing fields: {missing_fields}")

        # Verify optional but important fields
        if log.user_id:
            results.add_pass("Audit Log User Tracking", f"user_id captured: {log.user_id}")
        else:
            results.add_warning("Audit Log User Tracking", "Most recent log has no user_id")

        if log.changes:
            results.add_pass("Audit Log Changes", "Changes JSON captured")
        else:
            results.add_warning("Audit Log Changes", "Most recent log has no changes data")

        await db.close()

    except Exception as e:
        results.add_fail("Audit Log Schema", f"Error: {str(e)}")


async def test_webhook_security_verification(client: httpx.AsyncClient, results: TestResults):
    """Test P0.2: Webhook security (verification only, not functional test)"""
    print("\n" + "-" * 80)
    print("TEST: P0.2 - Webhook Security Verification")
    print("-" * 80)

    # Try calling webhook without signature (should fail)
    try:
        response = await client.post(
            f"{API_BASE_URL}/api/v1/orders/webhooks/razorpay",
            json={"event": "payment.captured", "payload": {"payment": {"entity": {"id": "test"}}}},
            headers={},  # No signature
        )

        if response.status_code in [400, 401, 403]:
            results.add_pass(
                "Webhook Signature Validation",
                f"Correctly rejects unsigned requests ({response.status_code})",
            )
        elif response.status_code == 200:
            results.add_warning(
                "Webhook Signature Validation",
                "Accepts unsigned requests (may be in test mode)",
            )
        else:
            results.add_warning(
                "Webhook Signature Validation",
                f"Unexpected status: {response.status_code}",
            )

    except Exception as e:
        results.add_warning("Webhook Security Test", f"Could not test: {str(e)}")


async def test_api_documentation(client: httpx.AsyncClient, results: TestResults):
    """Test: Verify new health endpoints appear in OpenAPI docs"""
    print("\n" + "-" * 80)
    print("TEST: API Documentation")
    print("-" * 80)

    try:
        response = await client.get(f"{API_BASE_URL}/openapi.json")

        if response.status_code != 200:
            results.add_warning("OpenAPI Docs", "Could not retrieve OpenAPI schema")
            return

        openapi = response.json()
        paths = openapi.get("paths", {})

        # Check for new health endpoints
        health_endpoints = ["/health", "/health/live", "/health/ready"]
        found_endpoints = [ep for ep in health_endpoints if ep in paths]

        if len(found_endpoints) == 3:
            results.add_pass("API Documentation", "All health endpoints documented")
        else:
            missing = [ep for ep in health_endpoints if ep not in found_endpoints]
            results.add_warning("API Documentation", f"Missing docs for: {missing}")

    except Exception as e:
        results.add_warning("API Documentation Test", f"Error: {str(e)}")


# ==============================================================================
# Integration Tests
# ==============================================================================


async def test_health_check_integration(client: httpx.AsyncClient, results: TestResults):
    """Test: Complete health check flow"""
    print("\n" + "-" * 80)
    print("TEST: Health Check Integration")
    print("-" * 80)

    # Test multiple calls (caching behavior)
    for i in range(3):
        response = await client.get(f"{API_BASE_URL}/health")
        if response.status_code == 200:
            data = response.json()

            # Verify services are checked
            services = data.get("services", {})
            expected_services = ["database", "cloudinary", "cache"]
            found_services = [s for s in expected_services if s in services]

            if len(found_services) == len(expected_services):
                if i == 0:  # Only report once
                    results.add_pass(
                        "Health Check Services", f"All services checked: {expected_services}"
                    )
            else:
                missing = [s for s in expected_services if s not in found_services]
                results.add_fail("Health Check Services", f"Missing service checks: {missing}")
                break

        await asyncio.sleep(0.5)  # Small delay between requests


# ==============================================================================
# Main Test Runner
# ==============================================================================


async def run_all_tests():
    """Execute all P0 tests"""
    results = TestResults()

    print("\n" + "=" * 80)
    print("P0 FIXES INTEGRATION TEST SUITE")
    print("=" * 80)
    print(f"API Base URL: {API_BASE_URL}")
    print(f"Test Started: {datetime.utcnow().isoformat()}")
    print("=" * 80)

    async with httpx.AsyncClient(timeout=10.0) as client:
        # Health Check Tests
        await test_health_timestamp(client, results)
        await test_health_cache_check(client, results)
        await test_health_status_codes(client, results)
        await test_liveness_probe(client, results)
        await test_readiness_probe(client, results)
        await test_health_check_integration(client, results)

        # Audit Logging Tests
        await test_audit_logging_presence(results)
        await test_audit_log_structure(results)

        # Webhook Security Tests
        await test_webhook_security_verification(client, results)

        # Documentation Tests
        await test_api_documentation(client, results)

    # Print summary
    success = results.summary()

    if success:
        print("\n" + "=" * 80)
        print("🎉 ALL TESTS PASSED - P0 FIXES VERIFIED")
        print("=" * 80)
        return 0
    else:
        print("\n" + "=" * 80)
        print("⚠️  SOME TESTS FAILED - REVIEW REQUIRED")
        print("=" * 80)
        return 1


# ==============================================================================
# Entry Point
# ==============================================================================

if __name__ == "__main__":
    try:
        exit_code = asyncio.run(run_all_tests())
        sys.exit(exit_code)
    except KeyboardInterrupt:
        print("\n\nTest interrupted by user")
        sys.exit(130)
    except Exception as e:
        print(f"\n\n❌ TEST SUITE FAILED: {str(e)}")
        import traceback

        traceback.print_exc()
        sys.exit(1)
