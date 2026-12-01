import sqlite3


def check_tables():
    try:
        conn = sqlite3.connect("biggift.db")
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [row[0] for row in cursor.fetchall()]
        print("Tables found:", tables)
        conn.close()
    except Exception as e:
        print(f"Error: {e}")


if __name__ == "__main__":
    check_tables()
