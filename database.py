import sqlite3
import os

DB_NAME = "cards.db"

def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    if not os.path.exists(DB_NAME):
        conn = get_db_connection()
        c = conn.cursor()
        c.execute('''
            CREATE TABLE IF NOT EXISTS cards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT,
                title TEXT,
                company TEXT,
                phone TEXT,
                email TEXT,
                website TEXT,
                address TEXT,
                image_data TEXT, -- Base64 encoded image or path
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        conn.commit()
        conn.close()
        print("Database initialized.")

if __name__ == "__main__":
    init_db()
