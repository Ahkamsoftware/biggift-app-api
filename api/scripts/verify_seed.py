import sqlite3

conn = sqlite3.connect("biggift.db")
cursor = conn.cursor()

# Count permissions
cursor.execute("SELECT COUNT(*) FROM permissions")
perm_count = cursor.fetchone()[0]

# Count roles
cursor.execute("SELECT COUNT(*) FROM roles")
role_count = cursor.fetchone()[0]

# Count role_permissions
cursor.execute("SELECT COUNT(*) FROM role_permissions")
rp_count = cursor.fetchone()[0]

# Get role names
cursor.execute("SELECT code, name, scope FROM roles")
roles = cursor.fetchall()

print("=" * 60)
print("RBAC Database Status")
print("=" * 60)
print(f"\n📊 Counts:")
print(f"  - Permissions: {perm_count}")
print(f"  - Roles: {role_count}")
print(f"  - Role-Permission Mappings: {rp_count}")

print(f"\n👥 Roles:")
for code, name, scope in roles:
    cursor.execute(
        """
        SELECT COUNT(*) FROM role_permissions 
        WHERE role_id = (SELECT id FROM roles WHERE code = ?)
    """,
        (code,),
    )
    perm_count_for_role = cursor.fetchone()[0]
    print(f"  - {name} ({code}) [{scope}] - {perm_count_for_role} permissions")

conn.close()
