import sqlite3


def finalize():
    conn = sqlite3.connect("biggift.db")
    cursor = conn.cursor()

    # 1. Ensure notification tables exist
    tables = [
        """
        CREATE TABLE IF NOT EXISTS events (
            id VARCHAR(26) NOT NULL PRIMARY KEY,
            event_type VARCHAR(100) NOT NULL,
            source_module VARCHAR(50) NOT NULL,
            vendor_id INTEGER,
            actor_id INTEGER,
            actor_type VARCHAR(20) NOT NULL,
            payload JSON NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
            processing_attempts INTEGER NOT NULL DEFAULT 0,
            last_error TEXT,
            next_retry_at DATETIME,
            occurred_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            processed_at DATETIME
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS security_audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type VARCHAR(50) NOT NULL,
            severity VARCHAR(20) NOT NULL,
            user_id INTEGER,
            user_email TEXT,
            user_type VARCHAR(50),
            user_vendor_id INTEGER,
            resource_vendor_id INTEGER,
            resource_type VARCHAR(50),
            resource_id VARCHAR(100),
            endpoint VARCHAR(255),
            http_method VARCHAR(10),
            ip_address VARCHAR(45),
            user_agent TEXT,
            request_id VARCHAR(100),
            message TEXT,
            extra_data JSON,
            timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS notification_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_id VARCHAR(26) NOT NULL,
            recipient_user_id INTEGER,
            recipient_email VARCHAR(255),
            channel VARCHAR(20) NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
            priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
            provider_message_id VARCHAR(255),
            db_content_snapshot JSON,
            error_message TEXT,
            retry_count INTEGER NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            sent_at DATETIME,
            FOREIGN KEY (event_id) REFERENCES events (id)
        )
        """,
    ]

    for sql in tables:
        cursor.execute(sql)

    # 2. Add columns to users if missing
    cursor.execute("PRAGMA table_info(users)")
    user_cols = [c[1] for c in cursor.fetchall()]
    if "permissions_version" not in user_cols:
        print("Adding permissions_version to users")
        cursor.execute(
            "ALTER TABLE users ADD COLUMN permissions_version INTEGER NOT NULL DEFAULT 1"
        )

    # 3. Add columns to vendors if missing
    cursor.execute("PRAGMA table_info(vendors)")
    vendor_cols = [c[1] for c in cursor.fetchall()]

    new_vendor_cols = [
        ("slug", "VARCHAR(100)"),
        ("status", "VARCHAR(20) NOT NULL DEFAULT 'active'"),
        ("subscription_tier", "VARCHAR(20) NOT NULL DEFAULT 'bronze'"),
        ("extra_data", "JSON"),
        ("created_by_id", "INTEGER"),
        ("suspended_at", "DATETIME"),
        ("suspended_by_id", "INTEGER"),
        ("suspension_reason", "TEXT"),
    ]

    for col_name, col_def in new_vendor_cols:
        if col_name not in vendor_cols:
            print(f"Adding {col_name} to vendors")
            cursor.execute(f"ALTER TABLE vendors ADD COLUMN {col_name} {col_def}")

    # 4. Indices
    indices = [
        ("ix_events_event_type", "events", "event_type"),
        ("ix_events_id", "events", "id"),
        ("ix_events_status", "events", "status"),
        ("ix_vendors_slug", "vendors", "slug"),
        ("ix_vendors_status", "vendors", "status"),
    ]

    for idx_name, table, col in indices:
        try:
            cursor.execute(f"CREATE INDEX IF NOT EXISTS {idx_name} ON {table} ({col})")
        except Exception as e:
            print(f"Index {idx_name} creation skipped: {e}")

    conn.commit()
    conn.close()
    print("Database schema finalized successfully.")


if __name__ == "__main__":
    finalize()
