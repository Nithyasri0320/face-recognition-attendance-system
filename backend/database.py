"""
SQLite database layer for the attendance system.
Tables: students (id, name, roll_no, embedding, created_at)
        attendance (id, student_id, timestamp, status)
"""
import sqlite3
import numpy as np
import json
from datetime import datetime, date
from pathlib import Path

DB_PATH = Path(__file__).parent / "attendance.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_no TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            embedding TEXT NOT NULL,  -- JSON-encoded 512-d float array
            created_at TEXT NOT NULL
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            date TEXT NOT NULL,
            time TEXT NOT NULL,
            status TEXT DEFAULT 'present',
            FOREIGN KEY (student_id) REFERENCES students (id),
            UNIQUE(student_id, date)  -- one attendance entry per student per day
        )
    """)
    conn.commit()
    conn.close()


# ---------- Student operations ----------

def add_student(roll_no: str, name: str, embedding: np.ndarray):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO students (roll_no, name, embedding, created_at) VALUES (?, ?, ?, ?)",
        (roll_no, name, json.dumps(embedding.tolist()), datetime.now().isoformat()),
    )
    conn.commit()
    student_id = cur.lastrowid
    conn.close()
    return student_id


def get_all_students():
    conn = get_connection()
    rows = conn.execute("SELECT id, roll_no, name, embedding FROM students").fetchall()
    conn.close()
    return rows


def get_known_embeddings() -> dict:
    """Returns {student_id: np.ndarray} for face matching."""
    rows = get_all_students()
    return {row["id"]: np.array(json.loads(row["embedding"])) for row in rows}


def delete_student(student_id: int):
    conn = get_connection()
    conn.execute("DELETE FROM students WHERE id = ?", (student_id,))
    conn.execute("DELETE FROM attendance WHERE student_id = ?", (student_id,))
    conn.commit()
    conn.close()


# ---------- Attendance operations ----------

def mark_attendance(student_id: int) -> bool:
    """
    Marks attendance for today. Returns True if newly marked,
    False if already marked today (prevents duplicate marks).
    """
    conn = get_connection()
    today = date.today().isoformat()
    now = datetime.now().strftime("%H:%M:%S")
    try:
        conn.execute(
            "INSERT INTO attendance (student_id, date, time, status) VALUES (?, ?, ?, 'present')",
            (student_id, today, now),
        )
        conn.commit()
        return True
    except sqlite3.IntegrityError:
        return False  # already marked today
    finally:
        conn.close()


def get_attendance_by_date(target_date: str = None):
    target_date = target_date or date.today().isoformat()
    conn = get_connection()
    rows = conn.execute("""
        SELECT a.id, s.roll_no, s.name, a.date, a.time, a.status
        FROM attendance a JOIN students s ON a.student_id = s.id
        WHERE a.date = ?
        ORDER BY a.time
    """, (target_date,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_attendance_history(student_id: int = None, start_date: str = None, end_date: str = None):
    conn = get_connection()
    query = """
        SELECT a.id, s.roll_no, s.name, a.date, a.time, a.status
        FROM attendance a JOIN students s ON a.student_id = s.id
        WHERE 1=1
    """
    params = []
    if student_id:
        query += " AND a.student_id = ?"
        params.append(student_id)
    if start_date:
        query += " AND a.date >= ?"
        params.append(start_date)
    if end_date:
        query += " AND a.date <= ?"
        params.append(end_date)
    query += " ORDER BY a.date DESC, a.time DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]


if __name__ == "__main__":
    init_db()
    print(f"✅ Database initialized at {DB_PATH}")
