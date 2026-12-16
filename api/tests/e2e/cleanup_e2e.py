"""
Remove the records the E2E suite creates (names/emails starting with "E2E").

    docker exec -w /app biggift_app python -m tests.e2e.cleanup_e2e           # dry run: counts only
    docker exec -w /app biggift_app python -m tests.e2e.cleanup_e2e --apply   # delete

Rows are found by prefix in the tables below, then removed together with whatever
depends on them, following the database's own foreign keys:
  * a NOT NULL reference to a removed row  -> the referencing row is removed too
  * a nullable reference                   -> it is set to NULL (the row is kept)
Everything runs in one transaction; a dry run rolls it back.

Left alone on purpose: bulk-import history rows, ledger entries and vouchers on the demo client's wallet
(financial audit trail; balances are denormalised). Uploaded files under media/
are not touched; with --apply --orphans, files no database row refers to are removed too.
"""
import asyncio
import os
import sys

import asyncpg

ROOTS = [  # (table, column, pattern)
    ("products", "name", "E2E%"),
    ("product_options", "name", "E2E%"),
    ("subcategories", "name", "E2E%"),
    ("categories", "name", "E2E%"),
    ("blogs", "title", "E2E%"),
    ("banners", "title", "E2E%"),
    ("case_studies", "title", "E2E%"),
    ("catalogues", "title", "E2E%"),
    ("themes", "title", "E2E%"),
    ("cms_content", "title", "E2E%"),
    ("cms_leads", "name", "E2E%"),
    ("enquiries", "full_name", "E2E%"),
    ("product_requests", "product_name", "E2E%"),
    ("roles", "name", "E2E%"),
    ("roles", "code", "E2E%"),
    ("vendors", "company_name", "E2E%"),
    ("cms_media", "original_filename", "e2e%"),
    ("users", "email", "e2e%"),
    ("users", "email", "lead-%@example.com"),  # customers converted from leads by older runs
    ("users", "email", "x-e2e@example.com"),
    ("users", "email", "weak-e2e@example.com"),  # names used by older runs
    ("users", "email", "ok-e2e@example.com"),
]


def dsn() -> str:
    url = os.getenv("DB_DATABASE_URL") or os.getenv("DATABASE_URL")
    if not url:
        from app.core.config import settings
        url = str(settings.DATABASE_URL)
    return url.replace("postgresql+asyncpg://", "postgresql://")


async def columns(con, table):
    rows = await con.fetch(
        "select column_name from information_schema.columns where table_schema='public' and table_name=$1", table)
    return {r["column_name"] for r in rows}


async def referencing(con, table):
    """Single-column FKs pointing at table.id: (child_table, child_col, nullable)."""
    return await con.fetch(
        """
        select c.conrelid::regclass::text as child, a.attname as col, not a.attnotnull as nullable
        from pg_constraint c
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
        join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
        where c.contype = 'f' and c.confrelid = $1::regclass and array_length(c.conkey, 1) = 1
          and pa.attname = 'id'
        """, table)


async def remove(con, table, ids, stats, depth=0):
    if not ids:
        return
    if depth > 12:
        raise RuntimeError(f"FK chain too deep at {table}")
    for ref in await referencing(con, table):
        child, col, nullable = ref["child"].strip('"'), ref["col"], ref["nullable"]
        if child == table and nullable:
            await con.execute(f'update "{child}" set "{col}" = null where "{col}" = any($1::int[])', ids)
            continue
        if nullable:
            res = await con.execute(f'update "{child}" set "{col}" = null where "{col}" = any($1::int[])', ids)
            n = int(res.split()[-1])
            if n:
                stats[f"{child}.{col} set null"] = stats.get(f"{child}.{col} set null", 0) + n
        else:
            child_cols = await columns(con, child)
            if "id" in child_cols:
                rows = await con.fetch(f'select id from "{child}" where "{col}" = any($1::int[])', ids)
                await remove(con, child, [r["id"] for r in rows], stats, depth + 1)
            else:  # association table without its own id
                res = await con.execute(f'delete from "{child}" where "{col}" = any($1::int[])', ids)
                n = int(res.split()[-1])
                if n:
                    stats[child] = stats.get(child, 0) + n
    res = await con.execute(f'delete from "{table}" where id = any($1::int[])', ids)
    stats[table] = stats.get(table, 0) + int(res.split()[-1])


async def remove_orphan_files(con) -> int:
    """Delete files under media/ whose relative path appears in no text column."""
    root = os.path.join(os.getcwd(), "media")
    cols = await con.fetch(
        "select table_name, column_name from information_schema.columns where table_schema='public' "
        "and data_type in ('character varying','text','json','jsonb')")
    referenced = set()
    for c in cols:
        rows = await con.fetch(
            f'select "{c["column_name"]}"::text as v from "{c["table_name"]}" where "{c["column_name"]}"::text like $1',
            "%/media/%")
        referenced.update(r["v"] for r in rows)
    # Case-insensitive: on a macOS bind mount "images/" and "IMAGEs/" are the same folder.
    blob = "\n".join(referenced).lower()
    removed = 0
    for dirpath, _, files in os.walk(root):
        for f in files:
            rel = os.path.relpath(os.path.join(dirpath, f), root).lower()
            if rel.split(".")[0] not in blob and rel not in blob:
                os.remove(os.path.join(dirpath, f))
                removed += 1
    return removed


async def main(apply: bool):
    con = await asyncpg.connect(dsn())
    stats: dict[str, int] = {}
    tx = con.transaction()
    await tx.start()
    try:
        for table, col, pattern in ROOTS:
            if col not in await columns(con, table):
                continue
            rows = await con.fetch(f'select id from "{table}" where "{col}" ilike $1', pattern)
            await remove(con, table, [r["id"] for r in rows], stats)
        if apply:
            await tx.commit()
            if "--orphans" in sys.argv:
                stats["media files removed"] = await remove_orphan_files(con)
        else:
            await tx.rollback()
    except Exception:
        await tx.rollback()
        raise
    finally:
        await con.close()
    print(("Deleted" if apply else "Would delete") + ":")
    for k, v in sorted(stats.items()):
        if v:
            print(f"  {k:45} {v}")
    if not apply:
        print("\nDry run. Re-run with --apply to delete.")


if __name__ == "__main__":
    asyncio.run(main("--apply" in sys.argv))
